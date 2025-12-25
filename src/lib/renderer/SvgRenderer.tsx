/**
 * SVG Renderer - Renders the annotation canvas with base image and shape overlay
 * PRD section 12.1: SVG overlay on top of base image
 */

import { useMemo, useRef, useEffect } from 'react'
import { BanannotateStore } from '../store/Store'
import { useStore } from '../store/useStore'
import { getShapeBounds, getShapeHandles } from '../shapes/ShapeUtilRegistry'
import { combineBounds } from '../shapes/SelectionVisuals'
import { AnnotationOverlayContent } from './AnnotationOverlayContent'
import type { Editor } from '../editor/Editor'
import type { ImageAsset, Camera } from '../store/types'

interface AnnotationCanvasProps {
  store: BanannotateStore
  editor: Editor
}

/**
 * StaticImage - Renders the base image with static positioning
 * Simplified - no memo to ensure it always renders
 */
function StaticImage({ 
  image, 
  camera, 
  displayWidth, 
  displayHeight, 
  imageX, 
  imageY 
}: { 
  image: ImageAsset
  camera: Camera
  displayWidth: number
  displayHeight: number
  imageX: number
  imageY: number
}) {
  const imageTransform = `translate(${imageX + camera.x}px, ${imageY + camera.y}px) scale(${camera.z})`
  
  // Debug logging - log immediately, not in useEffect
  console.log('StaticImage rendering', {
    src: image.src?.substring(0, 50) + '...',
    width: image.width,
    height: image.height,
    displayWidth,
    displayHeight,
    imageX,
    imageY,
    camera: camera
  })
  
  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        width: displayWidth,
        height: displayHeight,
        transform: imageTransform,
        transformOrigin: '0 0',
        willChange: 'transform',
        backfaceVisibility: 'hidden',
        contain: 'layout style paint',
        zIndex: 0, // Ensure image is behind annotations
        backgroundColor: '#f0f0f0', // Temporary background to see if div renders
      }}
    >
      <img
        src={image.src}
        alt="Annotation base"
        style={{
          width: '100%',
          height: '100%',
          display: 'block',
          pointerEvents: 'none',
          userSelect: 'none',
          imageRendering: 'auto'
        }}
        onLoad={() => console.log('Image loaded successfully', image.src)}
        onError={(e) => console.error('Image failed to load', image.src, e)}
      />
    </div>
  )
}

/**
 * AnnotationCanvas component
 * Renders base image with SVG annotation overlay
 * Applies camera transforms for zoom/pan
 * Handles pointer events for tool interaction
 */
export function AnnotationCanvas({ store, editor }: AnnotationCanvasProps) {
  // Subscribe to document changes to detect page/image changes
  const doc = useStore(store)
  const selectedShapeIds = doc.selection
  
  // Get active page from doc to ensure we re-render when pages change
  // This is critical - reading from doc ensures reactive updates
  const activePage = doc.pages.find(p => p.id === doc.activePageId) || null
  const containerRef = useRef<HTMLDivElement>(null)
  
  // ALWAYS log to console - this will help debug
  console.log('[AnnotationCanvas] Render', {
    activePageId: doc.activePageId,
    pagesCount: doc.pages.length,
    hasActivePage: !!activePage,
    hasImage: !!activePage?.image,
    imageSrc: activePage?.image?.src?.substring(0, 30)
  })
  
  // STATIC image bounds - calculated ONCE when image loads, NEVER recalculated
  const imageBoundsRef = useRef<{
    displayWidth: number
    displayHeight: number
    imageX: number
    imageY: number
    imageSrc: string
  } | null>(null)

  if (!activePage || !activePage.image) {
    console.warn('[AnnotationCanvas] EARLY RETURN - No page or image', {
      hasActivePage: !!activePage,
      hasImage: !!activePage?.image,
      activePageId: doc.activePageId,
      totalPages: doc.pages.length
    })
    return (
      <div style={{ 
        width: '800px', 
        height: '600px', 
        display: 'flex', 
        flexDirection: 'column',
        alignItems: 'center', 
        justifyContent: 'center',
        border: '3px solid #ff0000', // Red border for visibility
        backgroundColor: '#ffeeee'
      }}>
        <p style={{ fontWeight: 'bold', fontSize: '1.5rem', color: '#ff0000' }}>⚠️ No image loaded</p>
        <div style={{ fontSize: '0.9rem', color: '#666', marginTop: '1rem', textAlign: 'left', padding: '1rem', backgroundColor: 'white', borderRadius: '4px' }}>
          <p><strong>Active Page ID:</strong> {doc.activePageId || 'None'}</p>
          <p><strong>Total Pages:</strong> {doc.pages.length}</p>
          <p><strong>Has Active Page:</strong> {activePage ? 'Yes' : 'No'}</p>
          <p><strong>Has Image:</strong> {activePage?.image ? 'Yes' : 'No'}</p>
          {doc.pages.length > 0 && (
            <div style={{ marginTop: '1rem' }}>
              <p><strong>All Pages:</strong></p>
              <ul>
                {doc.pages.map(p => (
                  <li key={p.id}>
                    ID: {p.id.substring(0, 20)}..., Has Image: {p.image ? 'Yes' : 'No'}
                    {p.image && ` (${p.image.width}x${p.image.height})`}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    )
  }
  
  // Destructure FIRST before using image
  const { image, camera, shapes, annotationsVisible } = activePage
  
  // Verify image exists
  if (!image || !image.src) {
    console.error('[AnnotationCanvas] Image object is invalid!', image)
    return <div style={{ padding: '2rem', border: '2px solid red' }}>ERROR: Image object invalid</div>
  }
  
  console.log('[AnnotationCanvas] Image found, rendering...', {
    imageSrc: image.src.substring(0, 30),
    imageSize: `${image.width}x${image.height}`
  })

  // Calculate viewport dimensions (for centering)
  const viewportWidth = 800 // Could be made responsive
  const viewportHeight = 600

  // Calculate image bounds ONCE when image.src changes - store in ref, never recalculate
  // Calculate synchronously (not in useMemo) to ensure it's always available
  if (!imageBoundsRef.current || imageBoundsRef.current.imageSrc !== image.src) {
    const imageAspect = image.width / image.height
    const viewportAspect = viewportWidth / viewportHeight

    let displayWidth: number
    let displayHeight: number

    if (imageAspect > viewportAspect) {
      // Image is wider - fit to width
      displayWidth = viewportWidth * 0.9
      displayHeight = displayWidth / imageAspect
    } else {
      // Image is taller - fit to height
      displayHeight = viewportHeight * 0.9
      displayWidth = displayHeight * imageAspect
    }

    // Center image in viewport
    const imageX = (viewportWidth - displayWidth) / 2
    const imageY = (viewportHeight - displayHeight) / 2

    imageBoundsRef.current = {
      displayWidth,
      displayHeight,
      imageX,
      imageY,
      imageSrc: image.src
    }
  }

  // Use the static bounds from ref - these NEVER change during shape updates
  const imageDisplayBounds = imageBoundsRef.current

  // Use the static bounds - these NEVER change during shape updates
  // Safety check: ensure bounds are always defined
  if (!imageDisplayBounds) {
    return (
      <div style={{ 
        width: '100%', 
        height: '400px', 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center',
        border: '1px solid #ccc',
        backgroundColor: '#f5f5f5'
      }}>
        <p>Calculating image bounds...</p>
      </div>
    )
  }

  const { displayWidth, displayHeight, imageX, imageY } = imageDisplayBounds

  // Update Editor with canvas and image display bounds
  // ONLY when image.src changes (new image loaded), NOT on shape updates
  useEffect(() => {
    if (containerRef.current && imageDisplayBounds) {
      const rect = containerRef.current.getBoundingClientRect()
      editor.setCanvasBounds({
        x: rect.left,
        y: rect.top,
        width: rect.width,
        height: rect.height
      })
      editor.setImageDisplayBounds({
        x: imageDisplayBounds.imageX,
        y: imageDisplayBounds.imageY,
        width: imageDisplayBounds.displayWidth,
        height: imageDisplayBounds.displayHeight
      })
    }
  }, [editor, imageDisplayBounds.imageSrc]) // ONLY depend on image.src, not on shape updates

  // Annotation transform - only changes with camera, NOT with shape updates
  const annotationTransform = `translate(${imageX + camera.x}, ${imageY + camera.y}) scale(${camera.z})`

  // Get selected shapes for rendering selection
  const selectedShapes = useMemo(() => {
    return shapes.filter(s => selectedShapeIds.includes(s.id))
  }, [shapes, selectedShapeIds])

  // Calculate selection bounds
  const selectionBounds = useMemo(() => {
    if (selectedShapes.length === 0) return null
    const bounds = selectedShapes.map(s => getShapeBounds(s))
    return combineBounds(bounds)
  }, [selectedShapes])

  // Get handles for selected shapes
  const handles = useMemo(() => {
    if (selectedShapes.length !== 1) return [] // Only show handles for single selection
    const shape = selectedShapes[0]
    return getShapeHandles(shape)
  }, [selectedShapes])

  console.log('=== AnnotationCanvas RETURNING JSX ===', {
    hasImage: !!image,
    imageSrc: image.src,
    displayWidth,
    displayHeight
  })
  
  return (
    <div 
      ref={containerRef}
      className="canvas-container"
      style={{
        width: viewportWidth,
        height: viewportHeight,
        position: 'relative',
        overflow: 'hidden',
        border: '3px solid #00ff00', // Green border to see if container renders
        backgroundColor: '#fafafa'
      }}
      onPointerDown={(e) => {
        e.preventDefault()
        editor.handlePointerEvent(e)
      }}
      onPointerMove={(e) => {
        editor.handlePointerEvent(e)
      }}
      onPointerUp={(e) => {
        editor.handlePointerEvent(e)
      }}
      onKeyDown={(e) => {
        editor.handleKeyboardEvent(e)
      }}
      onKeyUp={(e) => {
        editor.handleKeyboardEvent(e)
      }}
      onWheel={(e) => {
        editor.handleWheelEvent(e)
      }}
      tabIndex={0}
    >
      {/* Base image - ALWAYS visible, STATIC positioning */}
      {console.log('Rendering StaticImage with:', { src: image.src, displayWidth, displayHeight }) || null}
      <StaticImage
        key={`static-image-${image.src}`}
        image={image}
        camera={camera}
        displayWidth={displayWidth}
        displayHeight={displayHeight}
        imageX={imageX}
        imageY={imageY}
      />

      {/* Annotation overlay */}
      {annotationsVisible && (
        <svg
          className="annotation-overlay"
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: viewportWidth,
            height: viewportHeight,
            pointerEvents: 'auto', // Enable pointer events for tool interaction
            overflow: 'visible',
            willChange: 'contents', // Optimize for frequent updates
            isolation: 'isolate' // Create new stacking context
          }}
        >
          <AnnotationOverlayContent
            shapes={shapes}
            selectedShapes={selectedShapes}
            selectionBounds={selectionBounds}
            handles={handles}
            imageWidth={image.width}
            imageHeight={image.height}
            displayWidth={displayWidth}
            displayHeight={displayHeight}
            annotationTransform={annotationTransform}
          />
        </svg>
      )}
    </div>
  )
}


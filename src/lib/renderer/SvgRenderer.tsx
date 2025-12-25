/**
 * SVG Renderer - Renders the annotation canvas with base image and shape overlay
 * PRD section 12.1: SVG overlay on top of base image
 */

import { useMemo, useRef, useEffect, useLayoutEffect, useState, memo } from 'react'
import { BanannotateStore } from '../store/Store'
import { useStore } from '../store/useStore'
import { getShapeBounds, getShapeHandles } from '../shapes/ShapeUtilRegistry'
import { combineBounds } from '../shapes/SelectionVisuals'
import { AnnotationOverlayContent } from './AnnotationOverlayContent'
import type { Editor } from '../editor/Editor'
import type { ImageAsset, Camera } from '../store/types'
import type { Shape } from '../store/types'

// FIXED viewport height - width will be 100% of container
const VIEWPORT_HEIGHT = 600

// Container styles - width is 100% to fill parent
const CANVAS_CONTAINER_STYLE: React.CSSProperties = {
  width: '100%',
  height: VIEWPORT_HEIGHT,
  position: 'relative',
  overflow: 'hidden',
  border: '1px solid #ccc',
  backgroundColor: '#fafafa'
}

const LOADING_CONTAINER_STYLE: React.CSSProperties = {
  width: '100%',
  height: VIEWPORT_HEIGHT,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  border: '1px solid #ccc',
  backgroundColor: '#f5f5f5'
}

interface AnnotationCanvasProps {
  store: BanannotateStore
  editor: Editor
}

// FIXED img styles - defined outside component to prevent object recreation
const IMG_STYLE: React.CSSProperties = {
  width: '100%',
  height: '100%',
  display: 'block',
  pointerEvents: 'none',
  userSelect: 'none',
  imageRendering: 'auto'
}

/**
 * StaticImage - Renders the base image with static positioning
 * Uses inline transform for camera, but fixed base styles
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
  // Memoize transform to prevent string recreation
  const imageTransform = useMemo(() =>
    `translate(${imageX + camera.x}px, ${imageY + camera.y}px) scale(${camera.z})`,
    [imageX, imageY, camera.x, camera.y, camera.z]
  )

  // Memoize container style with only dynamic transform
  const containerStyle = useMemo<React.CSSProperties>(() => ({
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
    zIndex: 0
  }), [displayWidth, displayHeight, imageTransform])

  return (
    <div style={containerStyle}>
      <img
        src={image.src}
        alt="Annotation base"
        style={IMG_STYLE}
      />
    </div>
  )
}

/**
 * Memoized annotation overlay to prevent unnecessary re-renders
 */
const MemoizedAnnotationOverlay = memo(({
  shapes,
  selectedShapes,
  selectionBounds,
  handles,
  imageWidth,
  imageHeight,
  displayWidth,
  displayHeight,
  annotationTransform,
  viewportWidth,
  viewportHeight,
  editor
}: {
  shapes: Shape[]
  selectedShapes: Shape[]
  selectionBounds: { x: number; y: number; width: number; height: number } | null
  handles: Array<{ id: string; x: number; y: number; type: string }>
  imageWidth: number
  imageHeight: number
  displayWidth: number
  displayHeight: number
  annotationTransform: string
  viewportWidth: number
  viewportHeight: number
  editor: Editor
}) => {
  return (
    <svg
      className="annotation-overlay"
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        width: viewportWidth,
        height: viewportHeight,
        pointerEvents: 'auto',
        overflow: 'visible',
        willChange: 'contents',
        isolation: 'isolate'
      }}
    >
      <AnnotationOverlayContent
        shapes={shapes}
        selectedShapes={selectedShapes}
        selectionBounds={selectionBounds}
        handles={handles}
        imageWidth={imageWidth}
        imageHeight={imageHeight}
        displayWidth={displayWidth}
        displayHeight={displayHeight}
        annotationTransform={annotationTransform}
        editor={editor}
      />
    </svg>
  )
}, (prevProps, nextProps) => {
  // Only re-render if shapes, selection, or transform actually change
  // Use shape IDs as keys instead of array indices to handle new shapes being added
  
  // Create Maps of shapes by ID for efficient lookup
  const prevShapesMap = new Map(prevProps.shapes.map(s => [s.id, s]))
  const nextShapesMap = new Map(nextProps.shapes.map(s => [s.id, s]))
  
  // Check if all previous shapes exist in next with same properties
  let shapesEqual = true
  for (const [id, prevShape] of prevShapesMap) {
    const nextShape = nextShapesMap.get(id)
    if (!nextShape) {
      shapesEqual = false
      break
    }
    // Compare shape properties based on type
    if (prevShape.type === 'circle' && nextShape.type === 'circle') {
      if (prevShape.cx !== nextShape.cx || prevShape.cy !== nextShape.cy || prevShape.r !== nextShape.r) {
        shapesEqual = false
        break
      }
    } else if (prevShape.type === 'arrow' && nextShape.type === 'arrow') {
      if (prevShape.x1 !== nextShape.x1 || prevShape.y1 !== nextShape.y1 || 
          prevShape.x2 !== nextShape.x2 || prevShape.y2 !== nextShape.y2) {
        shapesEqual = false
        break
      }
    } else if (prevShape.type === 'text' && nextShape.type === 'text') {
      if (prevShape.x !== nextShape.x || prevShape.y !== nextShape.y || prevShape.content !== nextShape.content) {
        shapesEqual = false
        break
      }
    } else {
      shapesEqual = false
      break
    }
  }
  
  // Check if any new shapes were added
  if (shapesEqual && nextShapesMap.size !== prevShapesMap.size) {
    shapesEqual = false
  }
  
  // Compare selection by ID
  const prevSelectionIds = new Set(prevProps.selectedShapes.map(s => s.id))
  const nextSelectionIds = new Set(nextProps.selectedShapes.map(s => s.id))
  const selectionEqual = 
    prevSelectionIds.size === nextSelectionIds.size &&
    Array.from(prevSelectionIds).every(id => nextSelectionIds.has(id))
  
  const transformEqual = prevProps.annotationTransform === nextProps.annotationTransform
  const editorEqual = prevProps.editor === nextProps.editor

  // Re-render if shapes, selection, transform, or editor changed
  return shapesEqual && selectionEqual && transformEqual && editorEqual
})

MemoizedAnnotationOverlay.displayName = 'MemoizedAnnotationOverlay'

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

  // Calculate viewport width from container
  const [viewportWidth, setViewportWidth] = useState(800)

  // Use layout effect to measure width before paint
  useLayoutEffect(() => {
    const updateWidth = () => {
      if (containerRef.current) {
        const width = containerRef.current.clientWidth
        if (width > 0) {
          setViewportWidth(width)
        }
      }
    }

    // Update on mount and image changes
    updateWidth()

    // Update on window resize
    window.addEventListener('resize', updateWidth)
    return () => window.removeEventListener('resize', updateWidth)
  }, [image.src]) // Re-run when image changes

  // Calculate image display bounds using useMemo (proper React pattern)
  // Only recalculates when image dimensions or src actually change
  const imageDisplayBounds = useMemo(() => {
    // Validate image dimensions to prevent NaN
    if (!image.width || !image.height || image.width <= 0 || image.height <= 0) {
      console.warn('[AnnotationCanvas] Invalid image dimensions:', { width: image.width, height: image.height })
      return null
    }

    const imageAspect = image.width / image.height
    const viewportAspect = viewportWidth / VIEWPORT_HEIGHT

    let displayWidth: number
    let displayHeight: number

    if (imageAspect > viewportAspect) {
      // Image is wider - fit to width
      displayWidth = viewportWidth * 0.9
      displayHeight = displayWidth / imageAspect
    } else {
      // Image is taller - fit to height
      displayHeight = VIEWPORT_HEIGHT * 0.9
      displayWidth = displayHeight * imageAspect
    }

    // Center image in viewport
    const imageX = (viewportWidth - displayWidth) / 2
    const imageY = (VIEWPORT_HEIGHT - displayHeight) / 2

    return {
      displayWidth,
      displayHeight,
      imageX,
      imageY
    }
  }, [image.src, image.width, image.height, viewportWidth])

  // Return loading state if bounds not calculated yet
  if (!imageDisplayBounds) {
    return (
      <div style={LOADING_CONTAINER_STYLE}>
        <p>Loading image...</p>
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
  }, [editor, image.src, imageDisplayBounds]) // Depend on image.src and bounds

  // Annotation transform - memoized to prevent recalculation on shape updates
  // Only changes when camera or image position changes
  const annotationTransform = useMemo(() => {
    return `translate(${imageX + camera.x}, ${imageY + camera.y}) scale(${camera.z})`
  }, [imageX, imageY, camera.x, camera.y, camera.z])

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

  return (
    <div
      ref={containerRef}
      className="canvas-container"
      style={CANVAS_CONTAINER_STYLE}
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
      <StaticImage
        key={`static-image-${image.src}`}
        image={image}
        camera={camera}
        displayWidth={displayWidth}
        displayHeight={displayHeight}
        imageX={imageX}
        imageY={imageY}
      />

      {/* Annotation overlay - memoized to prevent unnecessary re-renders */}
      {annotationsVisible && (
        <MemoizedAnnotationOverlay
          shapes={shapes}
          selectedShapes={selectedShapes}
          selectionBounds={selectionBounds}
          handles={handles}
          imageWidth={image.width}
          imageHeight={image.height}
          displayWidth={displayWidth}
          displayHeight={displayHeight}
          annotationTransform={annotationTransform}
          viewportWidth={viewportWidth}
          viewportHeight={VIEWPORT_HEIGHT}
          editor={editor}
        />
      )}
    </div>
  )
}


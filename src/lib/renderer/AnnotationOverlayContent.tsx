/**
 * AnnotationOverlayContent - Renders shapes, selection, and handles
 * Uses refs to append SVG elements to the DOM
 */

import { useEffect, useRef, useMemo, useState } from 'react'
import { renderShapeToSvg, getShapeBounds } from '../shapes/ShapeUtilRegistry'
import { renderSelectionBox, renderHandle, combineBounds } from '../shapes/SelectionVisuals'
import type { Shape } from '../store/types'
import type { Editor } from '../editor/Editor'

interface AnnotationOverlayContentProps {
  shapes: Shape[]
  selectedShapes: Shape[]
  selectionBounds: { x: number; y: number; width: number; height: number } | null
  handles: Array<{ id: string; x: number; y: number; type: string }> // Handle type from shapes/types
  imageWidth: number
  imageHeight: number
  displayWidth: number
  displayHeight: number
  annotationTransform: string
  editor: Editor
}

export function AnnotationOverlayContent({
  shapes,
  selectedShapes,
  selectionBounds,
  handles,
  imageWidth,
  imageHeight,
  displayWidth,
  displayHeight,
  annotationTransform,
  editor
}: AnnotationOverlayContentProps) {
  const containerRef = useRef<SVGGElement>(null)
  const scaleGroupRef = useRef<SVGGElement | null>(null)

  // Subscribe to editor transform changes for smooth dragging
  const [activeTransforms, setActiveTransforms] = useState<Map<string, {
    dx?: number
    dy?: number
    scale?: number
    arrowEndpoint?: { x2: number; y2: number }
  }>>(new Map())

  useEffect(() => {
    // Subscribe to transform changes from editor
    const unsubscribe = editor.subscribeToTransforms(() => {
      setActiveTransforms(editor.getAllTransforms())
    })

    // Initialize with current transforms
    setActiveTransforms(editor.getAllTransforms())

    return unsubscribe
  }, [editor])

  // Create stable keys for dependency tracking to prevent unnecessary useEffect triggers
  // Instead of depending on array/object references, depend on serialized representations
  const shapesKey = useMemo(() =>
    shapes.map(s => `${s.id}:${s.type}:${JSON.stringify(s)}`).join('|'),
    [shapes]
  )
  const selectionKey = useMemo(() =>
    selectedShapes.map(s => s.id).sort().join(','),
    [selectedShapes]
  )
  const selectionBoundsKey = useMemo(() =>
    selectionBounds ? `${selectionBounds.x},${selectionBounds.y},${selectionBounds.width},${selectionBounds.height}` : '',
    [selectionBounds]
  )
  const handlesKey = useMemo(() =>
    handles.map(h => `${h.id}:${h.x}:${h.y}`).join('|'),
    [handles]
  )

  useEffect(() => {
    if (!containerRef.current) return

    const container = containerRef.current
    
    // Create scale group synchronously if it doesn't exist (prevents layout shift on first shape)
    // This must happen before batching updates to ensure the group exists when first shape is added
    if (!scaleGroupRef.current) {
      const scaleX = displayWidth / imageWidth
      const scaleY = displayHeight / imageHeight
      
      const scaleGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g')
      scaleGroup.setAttribute('transform', `scale(${scaleX}, ${scaleY})`)
      scaleGroup.setAttribute('data-type', 'scale-group')
      container.appendChild(scaleGroup)
      scaleGroupRef.current = scaleGroup
    }

    const scaleGroup = scaleGroupRef.current
    if (!scaleGroup) return

    // Update SVG elements to match current shapes
    const performUpdate = () => {
      // Calculate scale factors
      const scaleX = displayWidth / imageWidth
      const scaleY = displayHeight / imageHeight
      
      // Update scale transform if dimensions changed
      scaleGroup.setAttribute('transform', `scale(${scaleX}, ${scaleY})`)
      
      // Track existing elements by ID for efficient updates
      const existingShapeElements = new Map<string, SVGElement>()
      const existingHandleElements = new Map<string, SVGElement>()
      let existingSelectionBox: SVGElement | null = null
      
      // Categorize existing elements
      Array.from(scaleGroup.children).forEach(el => {
        const shapeId = el.getAttribute('data-shape-id')
        const handleId = el.getAttribute('data-handle-id')
        const type = el.getAttribute('data-type')
        
        if (shapeId) {
          existingShapeElements.set(shapeId, el as SVGElement)
        } else if (handleId) {
          existingHandleElements.set(handleId, el as SVGElement)
        } else if (type === 'selection-box') {
          existingSelectionBox = el as SVGElement
        }
      })
      
      // Track which shapes actually changed
      const currentShapeIds = new Set(shapes.map(s => s.id))
      const shapesToUpdate = new Set<string>()

      // Find shapes that need updating (new or changed)
      shapes.forEach(shape => {
        const existing = existingShapeElements.get(shape.id)
        if (!existing) {
          // New shape - needs to be added
          shapesToUpdate.add(shape.id)
        } else {
          // Check if shape properties actually changed
          let hasChanged = false

          if (shape.type === 'circle') {
            const currentCx = existing.getAttribute('cx')
            const currentCy = existing.getAttribute('cy')
            const currentR = existing.getAttribute('r')
            const currentColor = existing.getAttribute('stroke')
            const currentStrokeWidth = existing.getAttribute('stroke-width')

            if (currentCx !== String(shape.cx) ||
                currentCy !== String(shape.cy) ||
                currentR !== String(shape.r) ||
                currentColor !== shape.color ||
                currentStrokeWidth !== String(shape.strokeWidth)) {
              hasChanged = true
            }
          } else if (shape.type === 'arrow') {
            // Arrow is a group with a line and marker
            const line = existing.querySelector('line')
            if (line) {
              const currentX1 = line.getAttribute('x1')
              const currentY1 = line.getAttribute('y1')
              const currentX2 = line.getAttribute('x2')
              const currentY2 = line.getAttribute('y2')
              const currentColor = line.getAttribute('stroke')
              const currentStrokeWidth = line.getAttribute('stroke-width')

              if (currentX1 !== String(shape.x1) ||
                  currentY1 !== String(shape.y1) ||
                  currentX2 !== String(shape.x2) ||
                  currentY2 !== String(shape.y2) ||
                  currentColor !== shape.color ||
                  currentStrokeWidth !== String(shape.strokeWidth)) {
                hasChanged = true
              }
            } else {
              // No line found - shape needs re-render
              hasChanged = true
            }
          } else if (shape.type === 'text') {
            const currentX = existing.getAttribute('x')
            const currentY = existing.getAttribute('y')
            const currentColor = existing.getAttribute('fill')
            const currentFontSize = existing.getAttribute('font-size')
            const currentContent = existing.textContent

            if (currentX !== String(shape.x) ||
                currentY !== String(shape.y) ||
                currentColor !== shape.color ||
                currentFontSize !== String(shape.fontSize) ||
                currentContent !== shape.content) {
              hasChanged = true
            }
          }

          if (hasChanged) {
            shapesToUpdate.add(shape.id)
          }
        }
      })
      
      // Remove shapes that no longer exist
      existingShapeElements.forEach((el, shapeId) => {
        if (!currentShapeIds.has(shapeId)) {
          scaleGroup.removeChild(el)
        } else if (shapesToUpdate.has(shapeId)) {
          // Remove existing shape to re-render with updated properties
          scaleGroup.removeChild(el)
        }
      })
      
      // Add or update shapes
      shapes.forEach(shape => {
        if (shapesToUpdate.has(shape.id)) {
          const svgElement = renderShapeToSvg(shape)
          svgElement.setAttribute('data-shape-id', shape.id)
          scaleGroup.appendChild(svgElement)
        }
      })

      // Apply CSS transforms to shapes (GPU-accelerated, smooth dragging)
      // This happens AFTER shapes are rendered, applies visual offset without updating store
      shapes.forEach(shape => {
        const element = scaleGroup.querySelector(`[data-shape-id="${shape.id}"]`) as SVGElement
        if (element) {
          const transform = activeTransforms.get(shape.id)
          if (transform) {
            // Handle arrow endpoint transform (for smooth arrow creation/editing)
            if (transform.arrowEndpoint && shape.type === 'arrow') {
              // For arrows, directly update the line's x2, y2 attributes
              const line = element.querySelector('line')
              if (line) {
                line.setAttribute('x2', String(transform.arrowEndpoint.x2))
                line.setAttribute('y2', String(transform.arrowEndpoint.y2))

                // Also update arrowhead marker position
                const marker = element.querySelector('marker')
                if (marker) {
                  // Recalculate arrowhead angle based on new endpoint
                  const dx = transform.arrowEndpoint.x2 - (shape.x1 || 0)
                  const dy = transform.arrowEndpoint.y2 - (shape.y1 || 0)
                  const angle = Math.atan2(dy, dx) * (180 / Math.PI)
                  const arrowhead = element.querySelector('[data-arrowhead]')
                  if (arrowhead) {
                    arrowhead.setAttribute('transform', `rotate(${angle} ${transform.arrowEndpoint.x2} ${transform.arrowEndpoint.y2})`)
                  }
                }
              }
            } else {
              // Handle regular transforms (translate/scale)
              const transforms = []

              // Apply translate if present
              if (transform.dx !== undefined || transform.dy !== undefined) {
                const dx = transform.dx || 0
                const dy = transform.dy || 0
                transforms.push(`translate(${dx}px, ${dy}px)`)
              }

              // Apply scale if present (used for circle/shape creation)
              if (transform.scale !== undefined && transform.scale !== 1) {
                transforms.push(`scale(${transform.scale})`)
              }

              // Combine transforms
              element.style.transform = transforms.join(' ')
              element.style.willChange = 'transform'

              // For circles, set transform origin to center for proper scaling
              if (shape.type === 'circle') {
                element.style.transformOrigin = `${shape.cx}px ${shape.cy}px`
              }
            }
          } else {
            // Clear transform if no longer active
            element.style.transform = ''
            element.style.willChange = ''
            element.style.transformOrigin = ''

            // Reset arrow endpoint if it was transformed
            if (shape.type === 'arrow') {
              const line = element.querySelector('line')
              if (line) {
                line.setAttribute('x2', String(shape.x2))
                line.setAttribute('y2', String(shape.y2))
              }
            }
          }
        }
      })

      // Update selection box (defer if happening during rapid shape updates)
      if (existingSelectionBox) {
        scaleGroup.removeChild(existingSelectionBox)
      }
      if (selectionBounds) {
        const selectionBox = renderSelectionBox(selectionBounds)
        selectionBox.setAttribute('data-type', 'selection-box')
        scaleGroup.appendChild(selectionBox)
      }
      
      // Update handles
      const currentHandleIds = new Set(handles.map(h => h.id))
      existingHandleElements.forEach((el, handleId) => {
        if (!currentHandleIds.has(handleId)) {
          scaleGroup.removeChild(el)
        }
      })
      handles.forEach(handle => {
        const existing = existingHandleElements.get(handle.id)
        if (existing) {
          scaleGroup.removeChild(existing)
        }
        const handleElement = renderHandle(handle)
        handleElement.setAttribute('data-type', 'handle')
        handleElement.setAttribute('data-handle-id', handle.id)
        scaleGroup.appendChild(handleElement)
      })
    }

    // Always update synchronously - Store already batches with RAF
    // No need for double batching which causes visual lag and shaking
    performUpdate()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shapesKey, selectionKey, selectionBoundsKey, handlesKey, imageWidth, imageHeight, displayWidth, displayHeight, activeTransforms])

  // Apply transform via ref to avoid React re-renders
  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.setAttribute('transform', annotationTransform)
    }
  }, [annotationTransform])

  return (
    <g
      ref={containerRef}
      className="annotation-transform-group"
    />
  )
}


/**
 * AnnotationOverlayContent - Renders shapes, selection, and handles
 * Uses refs to append SVG elements to the DOM
 */

import { useEffect, useRef } from 'react'
import { renderShapeToSvg, getShapeBounds } from '../shapes/ShapeUtilRegistry'
import { renderSelectionBox, renderHandle, combineBounds } from '../shapes/SelectionVisuals'
import type { Shape } from '../store/types'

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
  annotationTransform
}: AnnotationOverlayContentProps) {
  const containerRef = useRef<SVGGElement>(null)

  useEffect(() => {
    if (!containerRef.current) return

    const container = containerRef.current
    container.innerHTML = ''

    // Scale factor: display size / image size (to convert image-space to display-space)
    const scaleX = displayWidth / imageWidth
    const scaleY = displayHeight / imageHeight

    // Create scale group (transforms from image-space to display-space)
    const scaleGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g')
    scaleGroup.setAttribute('transform', `scale(${scaleX}, ${scaleY})`)
    container.appendChild(scaleGroup)

    // Render shapes in image-space coordinates
    shapes.forEach(shape => {
      const svgElement = renderShapeToSvg(shape)
      // Clone to avoid issues with re-rendering
      const cloned = svgElement.cloneNode(true) as SVGElement
      scaleGroup.appendChild(cloned)
    })

    // Render selection box (in image-space)
    if (selectionBounds) {
      const selectionBox = renderSelectionBox(selectionBounds)
      const cloned = selectionBox.cloneNode(true) as SVGElement
      scaleGroup.appendChild(cloned)
    }

    // Render handles (in image-space)
    handles.forEach(handle => {
      const handleElement = renderHandle(handle)
      const cloned = handleElement.cloneNode(true) as SVGElement
      scaleGroup.appendChild(cloned)
    })
  }, [shapes, selectedShapes, selectionBounds, handles, imageWidth, imageHeight, displayWidth, displayHeight])

  return (
    <g
      ref={containerRef}
      className="annotation-transform-group"
      transform={annotationTransform}
    />
  )
}


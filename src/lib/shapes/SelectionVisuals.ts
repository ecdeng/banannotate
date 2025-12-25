/**
 * Selection and handle visual rendering
 * Defines the visual style for selection boxes and handles
 */

import type { Shape } from '../store/types'
import type { Box, Handle } from './types'

export interface SelectionStyle {
  boundingBox: {
    stroke: string
    strokeWidth: number
    strokeDasharray: string
  }
  handle: {
    fill: string
    stroke: string
    radius: number
    strokeWidth: number
  }
  hoverHighlight: {
    stroke: string
    strokeWidth: number
  }
}

export const DEFAULT_SELECTION_STYLE: SelectionStyle = {
  boundingBox: {
    stroke: '#1e90ff',
    strokeWidth: 2,
    strokeDasharray: '4 4'
  },
  handle: {
    fill: 'white',
    stroke: '#1e90ff',
    radius: 6,
    strokeWidth: 2
  },
  hoverHighlight: {
    stroke: '#1e90ff',
    strokeWidth: 1
  }
}

/**
 * Combine multiple bounding boxes into a single bounding box
 */
export function combineBounds(boxes: Box[]): Box {
  if (boxes.length === 0) {
    return { x: 0, y: 0, width: 0, height: 0 }
  }

  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity

  for (const box of boxes) {
    minX = Math.min(minX, box.x)
    minY = Math.min(minY, box.y)
    maxX = Math.max(maxX, box.x + box.width)
    maxY = Math.max(maxY, box.y + box.height)
  }

  return {
    x: minX,
    y: minY,
    width: maxX - minX,
    height: maxY - minY
  }
}

/**
 * Render selection box around shape(s) as SVG element
 */
export function renderSelectionBox(bounds: Box): SVGElement {
  const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect')
  rect.setAttribute('x', bounds.x.toString())
  rect.setAttribute('y', bounds.y.toString())
  rect.setAttribute('width', bounds.width.toString())
  rect.setAttribute('height', bounds.height.toString())
  rect.setAttribute('fill', 'none')
  rect.setAttribute('stroke', DEFAULT_SELECTION_STYLE.boundingBox.stroke)
  rect.setAttribute('stroke-width', DEFAULT_SELECTION_STYLE.boundingBox.strokeWidth.toString())
  rect.setAttribute('stroke-dasharray', DEFAULT_SELECTION_STYLE.boundingBox.strokeDasharray)
  rect.setAttribute('pointer-events', 'none')

  return rect
}

/**
 * Render resize/endpoint handle as SVG element
 */
export function renderHandle(handle: Handle): SVGElement {
  const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle')
  circle.setAttribute('cx', handle.x.toString())
  circle.setAttribute('cy', handle.y.toString())
  circle.setAttribute('r', DEFAULT_SELECTION_STYLE.handle.radius.toString())
  circle.setAttribute('fill', DEFAULT_SELECTION_STYLE.handle.fill)
  circle.setAttribute('stroke', DEFAULT_SELECTION_STYLE.handle.stroke)
  circle.setAttribute('stroke-width', DEFAULT_SELECTION_STYLE.handle.strokeWidth.toString())
  circle.setAttribute('data-handle-id', handle.id)
  circle.style.cursor = 'pointer'

  return circle
}


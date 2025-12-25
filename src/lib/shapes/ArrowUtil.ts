/**
 * ArrowUtil - Shape utility for arrow shapes
 * Provides bounds, hit testing, handles, and SVG rendering
 */

import type { ArrowShape } from '../store/types'
import type { Box, Point, Handle } from './types'

const ARROW_HIT_THRESHOLD = 5 // pixels

export class ArrowUtil {
  /**
   * Get bounding box for the arrow
   */
  bounds(shape: ArrowShape): Box {
    const minX = Math.min(shape.x1, shape.x2)
    const minY = Math.min(shape.y1, shape.y2)
    const maxX = Math.max(shape.x1, shape.x2)
    const maxY = Math.max(shape.y1, shape.y2)

    return {
      x: minX,
      y: minY,
      width: maxX - minX,
      height: maxY - minY
    }
  }

  /**
   * Test if a point is near the arrow line (within threshold)
   */
  hitTest(shape: ArrowShape, point: Point, threshold: number = ARROW_HIT_THRESHOLD): boolean {
    // Calculate distance from point to line segment
    const dx = shape.x2 - shape.x1
    const dy = shape.y2 - shape.y1
    const lengthSquared = dx * dx + dy * dy

    if (lengthSquared === 0) {
      // Arrow is a point
      const dist = Math.sqrt(
        (point.x - shape.x1) ** 2 + (point.y - shape.y1) ** 2
      )
      return dist <= threshold
    }

    // Project point onto line segment
    const t = Math.max(0, Math.min(1, 
      ((point.x - shape.x1) * dx + (point.y - shape.y1) * dy) / lengthSquared
    ))

    // Find closest point on line segment
    const closestX = shape.x1 + t * dx
    const closestY = shape.y1 + t * dy

    // Calculate distance from point to closest point on line
    const dist = Math.sqrt(
      (point.x - closestX) ** 2 + (point.y - closestY) ** 2
    )

    return dist <= threshold
  }

  /**
   * Get handles for the arrow (start and end points)
   */
  handles(shape: ArrowShape): Handle[] {
    return [
      {
        id: 'start',
        x: shape.x1,
        y: shape.y1,
        type: 'endpoint'
      },
      {
        id: 'end',
        x: shape.x2,
        y: shape.y2,
        type: 'endpoint'
      }
    ]
  }

  /**
   * Apply handle drag to update arrow endpoints
   */
  applyHandleDrag(shape: ArrowShape, handleId: 'start' | 'end', point: Point): ArrowShape {
    if (handleId === 'start') {
      return {
        ...shape,
        x1: point.x,
        y1: point.y
      }
    } else if (handleId === 'end') {
      return {
        ...shape,
        x2: point.x,
        y2: point.y
      }
    }
    return shape
  }

  /**
   * Render arrow as SVG element with arrowhead
   */
  toSvg(shape: ArrowShape): SVGElement {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'g')
    svg.setAttribute('data-shape-id', shape.id)

    // Create arrowhead marker definition (if not already in document)
    const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs')
    const marker = document.createElementNS('http://www.w3.org/2000/svg', 'marker')
    marker.setAttribute('id', `arrowhead-${shape.id}`)
    marker.setAttribute('markerWidth', '10')
    marker.setAttribute('markerHeight', '10')
    marker.setAttribute('refX', '9')
    marker.setAttribute('refY', '3')
    marker.setAttribute('orient', 'auto')
    marker.setAttribute('markerUnits', 'strokeWidth')

    const polygon = document.createElementNS('http://www.w3.org/2000/svg', 'polygon')
    polygon.setAttribute('points', '0 0, 10 3, 0 6')
    polygon.setAttribute('fill', shape.color)
    marker.appendChild(polygon)
    defs.appendChild(marker)
    svg.appendChild(defs)

    // Create line
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line')
    line.setAttribute('x1', shape.x1.toString())
    line.setAttribute('y1', shape.y1.toString())
    line.setAttribute('x2', shape.x2.toString())
    line.setAttribute('y2', shape.y2.toString())
    line.setAttribute('stroke', shape.color)
    line.setAttribute('stroke-width', shape.strokeWidth.toString())
    line.setAttribute('marker-end', `url(#arrowhead-${shape.id})`)
    svg.appendChild(line)

    return svg
  }
}


/**
 * CircleUtil - Shape utility for circle shapes
 * Provides bounds, hit testing, handles, and SVG rendering
 */

import type { CircleShape } from '../store/types'
import type { Box, Point, Handle } from './types'

export class CircleUtil {
  /**
   * Get bounding box for the circle
   */
  bounds(shape: CircleShape): Box {
    return {
      x: shape.cx - shape.r,
      y: shape.cy - shape.r,
      width: shape.r * 2,
      height: shape.r * 2
    }
  }

  /**
   * Test if a point is inside the circle
   */
  hitTest(shape: CircleShape, point: Point): boolean {
    const dx = point.x - shape.cx
    const dy = point.y - shape.cy
    const distance = Math.sqrt(dx * dx + dy * dy)
    return distance <= shape.r
  }

  /**
   * Get handles for the circle (resize handle at radius)
   */
  handles(shape: CircleShape): Handle[] {
    // Handle is positioned at the rightmost point of the circle
    return [
      {
        id: 'radius',
        x: shape.cx + shape.r,
        y: shape.cy,
        type: 'resize'
      }
    ]
  }

  /**
   * Apply handle drag to update circle radius
   */
  applyHandleDrag(shape: CircleShape, handleId: string, point: Point): CircleShape {
    if (handleId !== 'radius') {
      return shape
    }

    // Calculate new radius from center to drag point
    const dx = point.x - shape.cx
    const dy = point.y - shape.cy
    const newRadius = Math.sqrt(dx * dx + dy * dy)

    // Ensure minimum radius
    const minRadius = 5
    const radius = Math.max(minRadius, newRadius)

    return {
      ...shape,
      r: radius
    }
  }

  /**
   * Render circle as SVG element
   */
  toSvg(shape: CircleShape): SVGElement {
    const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle')
    circle.setAttribute('cx', shape.cx.toString())
    circle.setAttribute('cy', shape.cy.toString())
    circle.setAttribute('r', shape.r.toString())
    circle.setAttribute('fill', 'none')
    circle.setAttribute('stroke', shape.color)
    circle.setAttribute('stroke-width', shape.strokeWidth.toString())
    circle.setAttribute('data-shape-id', shape.id)

    return circle
  }
}


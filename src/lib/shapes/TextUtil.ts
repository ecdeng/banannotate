/**
 * TextUtil - Shape utility for text shapes
 * Provides bounds, hit testing, handles, and SVG rendering
 */

import type { TextShape } from '../store/types'
import type { Box, Point, Handle } from './types'

export class TextUtil {
  /**
   * Get bounding box for the text
   * Measures text using a temporary SVG element or estimates if getBBox unavailable
   */
  bounds(shape: TextShape): Box {
    // Try to measure text using SVG getBBox
    try {
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
      svg.style.position = 'absolute'
      svg.style.visibility = 'hidden'
      svg.style.width = '0'
      svg.style.height = '0'
      document.body.appendChild(svg)

      const text = document.createElementNS('http://www.w3.org/2000/svg', 'text')
      text.setAttribute('x', '0')
      text.setAttribute('y', '0')
      text.setAttribute('font-size', shape.fontSize.toString())
      text.setAttribute('font-family', 'Arial, sans-serif')
      text.textContent = shape.content || ' '
      svg.appendChild(text)

      const bbox = text.getBBox()
      document.body.removeChild(svg)

      return {
        x: shape.x,
        y: shape.y - bbox.height, // Text y is baseline, adjust to top
        width: bbox.width,
        height: bbox.height
      }
    } catch {
      // Fallback: estimate bounds if getBBox not available (e.g., in test environment)
      // Rough estimate: ~0.6 * fontSize per character width, fontSize for height
      const estimatedWidth = (shape.content?.length || 1) * shape.fontSize * 0.6
      const estimatedHeight = shape.fontSize

      return {
        x: shape.x,
        y: shape.y - estimatedHeight,
        width: estimatedWidth,
        height: estimatedHeight
      }
    }
  }

  /**
   * Test if a point is inside the text bounding box
   */
  hitTest(shape: TextShape, point: Point): boolean {
    const bounds = this.bounds(shape)
    return (
      point.x >= bounds.x &&
      point.x <= bounds.x + bounds.width &&
      point.y >= bounds.y &&
      point.y <= bounds.y + bounds.height
    )
  }

  /**
   * Get handles for the text (bounding box corners for resizing)
   * For now, return empty array as text resizing is optional in v1
   */
  handles(shape: TextShape): Handle[] {
    // Text handles could be added later for resizing
    // For v1, text is not resizable via handles
    return []
  }

  /**
   * Apply handle drag (not used for text in v1)
   */
  applyHandleDrag(shape: TextShape, handleId: string, point: Point): TextShape {
    // Text resizing not implemented in v1
    return shape
  }

  /**
   * Render text as SVG element
   */
  toSvg(shape: TextShape): SVGElement {
    const text = document.createElementNS('http://www.w3.org/2000/svg', 'text')
    text.setAttribute('x', shape.x.toString())
    text.setAttribute('y', shape.y.toString())
    text.setAttribute('font-size', shape.fontSize.toString())
    text.setAttribute('font-family', 'Arial, sans-serif')
    text.setAttribute('fill', shape.color)
    text.setAttribute('data-shape-id', shape.id)
    text.textContent = shape.content

    return text
  }
}


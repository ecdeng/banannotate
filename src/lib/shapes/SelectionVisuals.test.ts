import { describe, it, expect } from 'vitest'
import { combineBounds, renderSelectionBox, renderHandle, DEFAULT_SELECTION_STYLE } from './SelectionVisuals'
import type { Box, Handle } from './types'

describe('SelectionVisuals', () => {
  describe('combineBounds', () => {
    it('should combine multiple bounding boxes', () => {
      const box1: Box = { x: 10, y: 10, width: 20, height: 20 }
      const box2: Box = { x: 50, y: 50, width: 30, height: 30 }
      const combined = combineBounds([box1, box2])

      expect(combined.x).toBe(10)
      expect(combined.y).toBe(10)
      expect(combined.width).toBe(70) // 50 + 30 - 10
      expect(combined.height).toBe(70) // 50 + 30 - 10
    })

    it('should handle empty array', () => {
      const combined = combineBounds([])
      expect(combined).toEqual({ x: 0, y: 0, width: 0, height: 0 })
    })

    it('should handle single box', () => {
      const box: Box = { x: 10, y: 10, width: 20, height: 20 }
      const combined = combineBounds([box])
      expect(combined).toEqual(box)
    })
  })

  describe('renderSelectionBox', () => {
    it('should create SVG rect with correct attributes', () => {
      const bounds: Box = { x: 10, y: 20, width: 100, height: 50 }
      const rect = renderSelectionBox(bounds)

      expect(rect.tagName).toBe('rect')
      expect(rect.getAttribute('x')).toBe('10')
      expect(rect.getAttribute('y')).toBe('20')
      expect(rect.getAttribute('width')).toBe('100')
      expect(rect.getAttribute('height')).toBe('50')
      expect(rect.getAttribute('fill')).toBe('none')
      expect(rect.getAttribute('stroke')).toBe(DEFAULT_SELECTION_STYLE.boundingBox.stroke)
      expect(rect.getAttribute('stroke-width')).toBe(DEFAULT_SELECTION_STYLE.boundingBox.strokeWidth.toString())
      expect(rect.getAttribute('stroke-dasharray')).toBe(DEFAULT_SELECTION_STYLE.boundingBox.strokeDasharray)
    })
  })

  describe('renderHandle', () => {
    it('should create SVG circle with correct attributes', () => {
      const handle: Handle = {
        id: 'handle-1',
        x: 50,
        y: 60,
        type: 'resize'
      }
      const circle = renderHandle(handle)

      expect(circle.tagName).toBe('circle')
      expect(circle.getAttribute('cx')).toBe('50')
      expect(circle.getAttribute('cy')).toBe('60')
      expect(circle.getAttribute('r')).toBe(DEFAULT_SELECTION_STYLE.handle.radius.toString())
      expect(circle.getAttribute('fill')).toBe(DEFAULT_SELECTION_STYLE.handle.fill)
      expect(circle.getAttribute('stroke')).toBe(DEFAULT_SELECTION_STYLE.handle.stroke)
      expect(circle.getAttribute('data-handle-id')).toBe('handle-1')
      expect(circle.style.cursor).toBe('pointer')
    })
  })
})


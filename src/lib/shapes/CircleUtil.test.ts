import { describe, it, expect } from 'vitest'
import { CircleUtil } from './CircleUtil'
import type { CircleShape } from '../store/types'

describe('CircleUtil', () => {
  const util = new CircleUtil()
  const circle: CircleShape = {
    id: 'circle-1',
    type: 'circle',
    cx: 100,
    cy: 100,
    r: 50,
    color: '#ff0000',
    strokeWidth: 4
  }

  describe('bounds', () => {
    it('should calculate correct bounding box', () => {
      const bounds = util.bounds(circle)
      expect(bounds.x).toBe(50) // cx - r
      expect(bounds.y).toBe(50) // cy - r
      expect(bounds.width).toBe(100) // r * 2
      expect(bounds.height).toBe(100) // r * 2
    })
  })

  describe('hitTest', () => {
    it('should return true for point inside circle', () => {
      expect(util.hitTest(circle, { x: 100, y: 100 })).toBe(true) // center
      expect(util.hitTest(circle, { x: 120, y: 100 })).toBe(true) // right edge
      expect(util.hitTest(circle, { x: 100, y: 80 })).toBe(true) // top edge
    })

    it('should return false for point outside circle', () => {
      expect(util.hitTest(circle, { x: 200, y: 100 })).toBe(false) // far right
      expect(util.hitTest(circle, { x: 100, y: 200 })).toBe(false) // far bottom
      expect(util.hitTest(circle, { x: 0, y: 0 })).toBe(false) // far top-left
    })

    it('should return true for point exactly on circle edge', () => {
      expect(util.hitTest(circle, { x: 150, y: 100 })).toBe(true) // right edge
    })
  })

  describe('handles', () => {
    it('should return radius handle at correct position', () => {
      const handles = util.handles(circle)
      expect(handles).toHaveLength(1)
      expect(handles[0].id).toBe('radius')
      expect(handles[0].x).toBe(150) // cx + r
      expect(handles[0].y).toBe(100) // cy
      expect(handles[0].type).toBe('resize')
    })
  })

  describe('applyHandleDrag', () => {
    it('should update radius when dragging radius handle', () => {
      const newShape = util.applyHandleDrag(circle, 'radius', { x: 200, y: 100 })
      expect(newShape.r).toBe(100) // distance from (100, 100) to (200, 100)
      expect(newShape.cx).toBe(100) // center unchanged
      expect(newShape.cy).toBe(100) // center unchanged
    })

    it('should enforce minimum radius', () => {
      const newShape = util.applyHandleDrag(circle, 'radius', { x: 101, y: 100 })
      expect(newShape.r).toBeGreaterThanOrEqual(5) // minimum radius
    })

    it('should not change shape for unknown handle', () => {
      const newShape = util.applyHandleDrag(circle, 'unknown', { x: 200, y: 200 })
      expect(newShape).toEqual(circle)
    })
  })

  describe('toSvg', () => {
    it('should create SVG circle element with correct attributes', () => {
      const svg = util.toSvg(circle)
      expect(svg.tagName).toBe('circle')
      expect(svg.getAttribute('cx')).toBe('100')
      expect(svg.getAttribute('cy')).toBe('100')
      expect(svg.getAttribute('r')).toBe('50')
      expect(svg.getAttribute('fill')).toBe('none')
      expect(svg.getAttribute('stroke')).toBe('#ff0000')
      expect(svg.getAttribute('stroke-width')).toBe('4')
      expect(svg.getAttribute('data-shape-id')).toBe('circle-1')
    })
  })
})


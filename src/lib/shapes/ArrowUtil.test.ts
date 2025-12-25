import { describe, it, expect } from 'vitest'
import { ArrowUtil } from './ArrowUtil'
import type { ArrowShape } from '../store/types'

describe('ArrowUtil', () => {
  const util = new ArrowUtil()
  const arrow: ArrowShape = {
    id: 'arrow-1',
    type: 'arrow',
    x1: 50,
    y1: 50,
    x2: 150,
    y2: 150,
    color: '#00ff00',
    strokeWidth: 3
  }

  describe('bounds', () => {
    it('should calculate correct bounding box', () => {
      const bounds = util.bounds(arrow)
      expect(bounds.x).toBe(50) // min(x1, x2)
      expect(bounds.y).toBe(50) // min(y1, y2)
      expect(bounds.width).toBe(100) // max(x1, x2) - min(x1, x2)
      expect(bounds.height).toBe(100) // max(y1, y2) - min(y1, y2)
    })
  })

  describe('hitTest', () => {
    it('should return true for point near line', () => {
      // Point on the line
      expect(util.hitTest(arrow, { x: 100, y: 100 })).toBe(true)
      // Point near the line (within threshold)
      expect(util.hitTest(arrow, { x: 105, y: 100 })).toBe(true)
    })

    it('should return false for point far from line', () => {
      expect(util.hitTest(arrow, { x: 200, y: 200 })).toBe(false)
      expect(util.hitTest(arrow, { x: 0, y: 0 })).toBe(false)
    })

    it('should handle point arrow (x1=x2, y1=y2)', () => {
      const pointArrow: ArrowShape = {
        ...arrow,
        x2: 50,
        y2: 50
      }
      expect(util.hitTest(pointArrow, { x: 50, y: 50 })).toBe(true)
      expect(util.hitTest(pointArrow, { x: 60, y: 50 })).toBe(false)
    })
  })

  describe('handles', () => {
    it('should return start and end handles', () => {
      const handles = util.handles(arrow)
      expect(handles).toHaveLength(2)
      expect(handles[0].id).toBe('start')
      expect(handles[0].x).toBe(50)
      expect(handles[0].y).toBe(50)
      expect(handles[0].type).toBe('endpoint')
      expect(handles[1].id).toBe('end')
      expect(handles[1].x).toBe(150)
      expect(handles[1].y).toBe(150)
      expect(handles[1].type).toBe('endpoint')
    })
  })

  describe('applyHandleDrag', () => {
    it('should update start point when dragging start handle', () => {
      const newShape = util.applyHandleDrag(arrow, 'start', { x: 30, y: 30 })
      expect(newShape.x1).toBe(30)
      expect(newShape.y1).toBe(30)
      expect(newShape.x2).toBe(150) // unchanged
      expect(newShape.y2).toBe(150) // unchanged
    })

    it('should update end point when dragging end handle', () => {
      const newShape = util.applyHandleDrag(arrow, 'end', { x: 200, y: 200 })
      expect(newShape.x2).toBe(200)
      expect(newShape.y2).toBe(200)
      expect(newShape.x1).toBe(50) // unchanged
      expect(newShape.y1).toBe(50) // unchanged
    })
  })

  describe('toSvg', () => {
    it('should create SVG group with line and arrowhead', () => {
      const svg = util.toSvg(arrow)
      expect(svg.tagName).toBe('g')
      expect(svg.getAttribute('data-shape-id')).toBe('arrow-1')

      const defs = svg.querySelector('defs')
      expect(defs).not.toBeNull()

      const marker = defs?.querySelector('marker')
      expect(marker).not.toBeNull()
      expect(marker?.getAttribute('id')).toMatch(/^arrowhead-/)

      const line = svg.querySelector('line')
      expect(line).not.toBeNull()
      expect(line?.getAttribute('x1')).toBe('50')
      expect(line?.getAttribute('y1')).toBe('50')
      expect(line?.getAttribute('x2')).toBe('150')
      expect(line?.getAttribute('y2')).toBe('150')
      expect(line?.getAttribute('stroke')).toBe('#00ff00')
      expect(line?.getAttribute('stroke-width')).toBe('3')
    })
  })
})


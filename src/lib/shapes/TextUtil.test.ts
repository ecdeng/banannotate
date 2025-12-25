import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { TextUtil } from './TextUtil'
import type { TextShape } from '../store/types'

describe('TextUtil', () => {
  const util = new TextUtil()
  const text: TextShape = {
    id: 'text-1',
    type: 'text',
    x: 100,
    y: 100,
    content: 'Hello World',
    color: '#0000ff',
    fontSize: 16
  }

  describe('bounds', () => {
    it('should calculate bounding box for text', () => {
      const bounds = util.bounds(text)
      expect(bounds.x).toBe(100) // text x position
      expect(bounds.y).toBeLessThan(100) // adjusted for baseline
      expect(bounds.width).toBeGreaterThan(0)
      expect(bounds.height).toBeGreaterThan(0)
    })

    it('should handle empty text', () => {
      const emptyText: TextShape = {
        ...text,
        content: ''
      }
      const bounds = util.bounds(emptyText)
      expect(bounds.width).toBeGreaterThanOrEqual(0)
    })
  })

  describe('hitTest', () => {
    it('should return true for point inside text bounds', () => {
      const bounds = util.bounds(text)
      const centerPoint = {
        x: bounds.x + bounds.width / 2,
        y: bounds.y + bounds.height / 2
      }
      expect(util.hitTest(text, centerPoint)).toBe(true)
    })

    it('should return false for point outside text bounds', () => {
      expect(util.hitTest(text, { x: 0, y: 0 })).toBe(false)
      expect(util.hitTest(text, { x: 1000, y: 1000 })).toBe(false)
    })
  })

  describe('handles', () => {
    it('should return empty array (text not resizable in v1)', () => {
      const handles = util.handles(text)
      expect(handles).toEqual([])
    })
  })

  describe('applyHandleDrag', () => {
    it('should return unchanged shape (text not resizable in v1)', () => {
      const newShape = util.applyHandleDrag(text, 'any', { x: 200, y: 200 })
      expect(newShape).toEqual(text)
    })
  })

  describe('toSvg', () => {
    it('should create SVG text element with correct attributes', () => {
      const svg = util.toSvg(text)
      expect(svg.tagName).toBe('text')
      expect(svg.getAttribute('x')).toBe('100')
      expect(svg.getAttribute('y')).toBe('100')
      expect(svg.getAttribute('font-size')).toBe('16')
      expect(svg.getAttribute('fill')).toBe('#0000ff')
      expect(svg.getAttribute('data-shape-id')).toBe('text-1')
      expect(svg.textContent).toBe('Hello World')
    })
  })
})


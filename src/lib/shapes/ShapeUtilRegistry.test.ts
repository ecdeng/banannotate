import { describe, it, expect } from 'vitest'
import {
  getShapeUtil,
  getShapeBounds,
  hitTestShape,
  getShapeHandles,
  applyShapeHandleDrag,
  renderShapeToSvg
} from './ShapeUtilRegistry'
import type { CircleShape, ArrowShape, TextShape } from '../store/types'

describe('ShapeUtilRegistry', () => {
  describe('getShapeUtil', () => {
    it('should return CircleUtil for circle shapes', () => {
      const circle: CircleShape = {
        id: 'c1',
        type: 'circle',
        cx: 50,
        cy: 50,
        r: 25,
        color: '#ff0000',
        strokeWidth: 2
      }
      const util = getShapeUtil(circle)
      expect(util).toBeDefined()
    })

    it('should return ArrowUtil for arrow shapes', () => {
      const arrow: ArrowShape = {
        id: 'a1',
        type: 'arrow',
        x1: 0,
        y1: 0,
        x2: 100,
        y2: 100,
        color: '#00ff00',
        strokeWidth: 3
      }
      const util = getShapeUtil(arrow)
      expect(util).toBeDefined()
    })

    it('should return TextUtil for text shapes', () => {
      const text: TextShape = {
        id: 't1',
        type: 'text',
        x: 10,
        y: 10,
        content: 'Test',
        color: '#0000ff',
        fontSize: 14
      }
      const util = getShapeUtil(text)
      expect(util).toBeDefined()
    })
  })

  describe('getShapeBounds', () => {
    it('should get bounds for circle', () => {
      const circle: CircleShape = {
        id: 'c1',
        type: 'circle',
        cx: 100,
        cy: 100,
        r: 50,
        color: '#ff0000',
        strokeWidth: 2
      }
      const bounds = getShapeBounds(circle)
      expect(bounds.x).toBe(50)
      expect(bounds.y).toBe(50)
      expect(bounds.width).toBe(100)
    })

    it('should get bounds for arrow', () => {
      const arrow: ArrowShape = {
        id: 'a1',
        type: 'arrow',
        x1: 10,
        y1: 10,
        x2: 110,
        y2: 110,
        color: '#00ff00',
        strokeWidth: 3
      }
      const bounds = getShapeBounds(arrow)
      expect(bounds.x).toBe(10)
      expect(bounds.y).toBe(10)
      expect(bounds.width).toBe(100)
    })
  })

  describe('hitTestShape', () => {
    it('should hit test circle', () => {
      const circle: CircleShape = {
        id: 'c1',
        type: 'circle',
        cx: 100,
        cy: 100,
        r: 50,
        color: '#ff0000',
        strokeWidth: 2
      }
      expect(hitTestShape(circle, { x: 100, y: 100 })).toBe(true)
      expect(hitTestShape(circle, { x: 200, y: 200 })).toBe(false)
    })

    it('should hit test arrow', () => {
      const arrow: ArrowShape = {
        id: 'a1',
        type: 'arrow',
        x1: 50,
        y1: 50,
        x2: 150,
        y2: 150,
        color: '#00ff00',
        strokeWidth: 3
      }
      expect(hitTestShape(arrow, { x: 100, y: 100 })).toBe(true)
      expect(hitTestShape(arrow, { x: 0, y: 0 })).toBe(false)
    })
  })

  describe('getShapeHandles', () => {
    it('should get handles for circle', () => {
      const circle: CircleShape = {
        id: 'c1',
        type: 'circle',
        cx: 100,
        cy: 100,
        r: 50,
        color: '#ff0000',
        strokeWidth: 2
      }
      const handles = getShapeHandles(circle)
      expect(handles).toHaveLength(1)
      expect(handles[0].id).toBe('radius')
    })

    it('should get handles for arrow', () => {
      const arrow: ArrowShape = {
        id: 'a1',
        type: 'arrow',
        x1: 50,
        y1: 50,
        x2: 150,
        y2: 150,
        color: '#00ff00',
        strokeWidth: 3
      }
      const handles = getShapeHandles(arrow)
      expect(handles).toHaveLength(2)
      expect(handles[0].id).toBe('start')
      expect(handles[1].id).toBe('end')
    })
  })

  describe('applyShapeHandleDrag', () => {
    it('should apply handle drag to circle', () => {
      const circle: CircleShape = {
        id: 'c1',
        type: 'circle',
        cx: 100,
        cy: 100,
        r: 50,
        color: '#ff0000',
        strokeWidth: 2
      }
      const newShape = applyShapeHandleDrag(circle, 'radius', { x: 200, y: 100 })
      expect(newShape.r).toBe(100)
    })

    it('should apply handle drag to arrow', () => {
      const arrow: ArrowShape = {
        id: 'a1',
        type: 'arrow',
        x1: 50,
        y1: 50,
        x2: 150,
        y2: 150,
        color: '#00ff00',
        strokeWidth: 3
      }
      const newShape = applyShapeHandleDrag(arrow, 'start', { x: 30, y: 30 })
      expect(newShape.x1).toBe(30)
      expect(newShape.y1).toBe(30)
    })
  })

  describe('renderShapeToSvg', () => {
    it('should render circle to SVG', () => {
      const circle: CircleShape = {
        id: 'c1',
        type: 'circle',
        cx: 100,
        cy: 100,
        r: 50,
        color: '#ff0000',
        strokeWidth: 2
      }
      const svg = renderShapeToSvg(circle)
      expect(svg.tagName).toBe('circle')
    })

    it('should render arrow to SVG', () => {
      const arrow: ArrowShape = {
        id: 'a1',
        type: 'arrow',
        x1: 50,
        y1: 50,
        x2: 150,
        y2: 150,
        color: '#00ff00',
        strokeWidth: 3
      }
      const svg = renderShapeToSvg(arrow)
      expect(svg.tagName).toBe('g')
    })

    it('should render text to SVG', () => {
      const text: TextShape = {
        id: 't1',
        type: 'text',
        x: 10,
        y: 10,
        content: 'Test',
        color: '#0000ff',
        fontSize: 14
      }
      const svg = renderShapeToSvg(text)
      expect(svg.tagName).toBe('text')
    })
  })
})


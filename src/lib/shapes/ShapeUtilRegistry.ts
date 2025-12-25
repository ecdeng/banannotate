/**
 * ShapeUtilRegistry - Maps shape types to their utility classes
 * Provides a unified interface for working with different shape types
 */

import type { Shape } from '../store/types'
import { CircleUtil } from './CircleUtil'
import { ArrowUtil } from './ArrowUtil'
import { TextUtil } from './TextUtil'
import type { Box, Point, Handle } from './types'

export type ShapeUtil = CircleUtil | ArrowUtil | TextUtil

const circleUtil = new CircleUtil()
const arrowUtil = new ArrowUtil()
const textUtil = new TextUtil()

/**
 * Get the utility instance for a shape type
 */
export function getShapeUtil(shape: Shape): ShapeUtil {
  switch (shape.type) {
    case 'circle':
      return circleUtil
    case 'arrow':
      return arrowUtil
    case 'text':
      return textUtil
    default:
      throw new Error(`Unknown shape type: ${(shape as Shape).type}`)
  }
}

/**
 * Get bounding box for a shape
 */
export function getShapeBounds(shape: Shape): Box {
  const util = getShapeUtil(shape)
  switch (shape.type) {
    case 'circle':
      return (util as CircleUtil).bounds(shape)
    case 'arrow':
      return (util as ArrowUtil).bounds(shape)
    case 'text':
      return (util as TextUtil).bounds(shape)
  }
}

/**
 * Hit test a point against a shape
 */
export function hitTestShape(shape: Shape, point: Point): boolean {
  const util = getShapeUtil(shape)
  switch (shape.type) {
    case 'circle':
      return (util as CircleUtil).hitTest(shape, point)
    case 'arrow':
      return (util as ArrowUtil).hitTest(shape, point)
    case 'text':
      return (util as TextUtil).hitTest(shape, point)
  }
}

/**
 * Get handles for a shape
 */
export function getShapeHandles(shape: Shape): Handle[] {
  const util = getShapeUtil(shape)
  switch (shape.type) {
    case 'circle':
      return (util as CircleUtil).handles(shape)
    case 'arrow':
      return (util as ArrowUtil).handles(shape)
    case 'text':
      return (util as TextUtil).handles(shape)
  }
}

/**
 * Apply handle drag to a shape
 */
export function applyShapeHandleDrag(shape: Shape, handleId: string, point: Point): Shape {
  const util = getShapeUtil(shape)
  switch (shape.type) {
    case 'circle':
      return (util as CircleUtil).applyHandleDrag(shape, handleId, point)
    case 'arrow':
      return (util as ArrowUtil).applyHandleDrag(shape, handleId as 'start' | 'end', point)
    case 'text':
      return (util as TextUtil).applyHandleDrag(shape, handleId, point)
  }
}

/**
 * Render shape as SVG element
 */
export function renderShapeToSvg(shape: Shape): SVGElement {
  const util = getShapeUtil(shape)
  switch (shape.type) {
    case 'circle':
      return (util as CircleUtil).toSvg(shape)
    case 'arrow':
      return (util as ArrowUtil).toSvg(shape)
    case 'text':
      return (util as TextUtil).toSvg(shape)
  }
}


/**
 * Common types for shape utilities
 */

export interface Point {
  x: number
  y: number
}

export interface Box {
  x: number
  y: number
  width: number
  height: number
}

export interface Handle {
  id: string
  x: number
  y: number
  type: 'resize' | 'endpoint' | 'corner'
}


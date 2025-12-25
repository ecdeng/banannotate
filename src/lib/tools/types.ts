/**
 * Tool event types (renamed to avoid conflicts with native browser types)
 */

export interface ToolPointerEvent {
  type: 'pointerdown' | 'pointermove' | 'pointerup'
  point: { x: number; y: number }
  button: number
  shiftKey: boolean
  ctrlKey: boolean
  metaKey: boolean
  altKey: boolean
}

export interface ToolKeyboardEvent {
  type: 'keydown' | 'keyup'
  key: string
  code: string
  shiftKey: boolean
  ctrlKey: boolean
  metaKey: boolean
  altKey: boolean
}

export interface ToolWheelEvent {
  type: 'wheel'
  deltaX: number
  deltaY: number
  deltaZ: number
  ctrlKey: boolean
  metaKey: boolean
}


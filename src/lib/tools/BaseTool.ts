/**
 * BaseTool - Base class for all tools
 * Simplified StateNode pattern for tool state management
 */

import type { Editor } from '../editor/Editor'
import type { ToolPointerEvent, ToolKeyboardEvent, ToolWheelEvent } from './types'

export type ToolState = 'idle' | string

export abstract class BaseTool {
  protected state: ToolState = 'idle'
  protected editor: Editor

  constructor(editor: Editor) {
    this.editor = editor
  }

  /**
   * Get current tool state
   */
  getState(): ToolState {
    return this.state
  }

  /**
   * Set tool state
   */
  protected setState(newState: ToolState): void {
    this.state = newState
  }

  /**
   * Reset tool to idle state
   */
  reset(): void {
    this.setState('idle')
  }

  // Event handlers (to be overridden by subclasses)
  onPointerDown?(e: ToolPointerEvent): void
  onPointerMove?(e: ToolPointerEvent): void
  onPointerUp?(e: ToolPointerEvent): void
  onKeyDown?(e: ToolKeyboardEvent): void
  onKeyUp?(e: ToolKeyboardEvent): void
  onWheel?(e: ToolWheelEvent): void

  /**
   * Called when tool is activated
   */
  onEnter?(): void

  /**
   * Called when tool is deactivated
   */
  onExit?(): void
}

// Re-export types for convenience
export type { ToolPointerEvent, ToolKeyboardEvent, ToolWheelEvent } from './types'


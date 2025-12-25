/**
 * TextTool - Tool for creating and editing text
 * States: idle, placing, editing
 */

import { BaseTool } from './BaseTool'
import type { ToolPointerEvent, ToolKeyboardEvent } from './types'
import { hitTestShape } from '../shapes/ShapeUtilRegistry'
import type { TextShape } from '../store/types'

export class TextTool extends BaseTool {
  private tempShapeId: string | null = null
  private editingShapeId: string | null = null

  override onPointerDown(e: ToolPointerEvent): void {
    const page = this.editor.store.getActivePage()
    if (!page || !page.annotationsVisible) {
      return
    }

    // If already editing, commit on click outside
    if (this.state === 'editing' && this.editingShapeId) {
      // Click outside commits (handled by blur event)
      return
    }

    const imagePoint = this.editor.screenToImage(e.point)

    // Check if clicking on existing text shape to edit
    for (let i = page.shapes.length - 1; i >= 0; i--) {
      const shape = page.shapes[i]
      if (shape.type === 'text') {
        if (hitTestShape(shape, imagePoint)) {
          this.startEditing(shape.id)
          return
        }
      }
    }

    // Create new text shape
    this.setState('placing')
    const text: TextShape = {
      id: `text-${Date.now()}`,
      type: 'text',
      x: imagePoint.x,
      y: imagePoint.y,
      content: '',
      color: this.editor.getCurrentColor(),
      fontSize: 18
    }

    this.tempShapeId = text.id
    this.editor.store.addShape(page.id, text)
    this.editor.beginTransaction()

    // Immediately start editing
    setTimeout(() => {
      this.startEditing(text.id)
    }, 0)
  }

  override onKeyDown(e: ToolKeyboardEvent): void {
    // Disable tool shortcuts while editing text
    if (this.state === 'editing') {
      return
    }

    if (e.key === 'Escape') {
      if (this.state === 'placing' && this.tempShapeId) {
        // Cancel text creation
        const page = this.editor.store.getActivePage()
        if (page) {
          this.editor.store.deleteShape(page.id, this.tempShapeId)
          this.editor.commitTransaction()
        }
        this.tempShapeId = null
        this.setState('idle')
        this.editor.setTool('select')
      }
    }
  }

  /**
   * Start editing a text shape
   */
  startEditing(shapeId: string): void {
    this.editingShapeId = shapeId
    this.setState('editing')
    this.editor.setEditingText(shapeId)
  }

  /**
   * Commit text editing
   */
  commitEditing(content: string): void {
    const page = this.editor.store.getActivePage()
    if (!page || !this.editingShapeId) return

    if (content.trim() === '' && this.tempShapeId === this.editingShapeId) {
      // Remove empty text
      this.editor.store.deleteShape(page.id, this.editingShapeId)
    } else {
      // Update text content
      this.editor.store.updateShape(page.id, this.editingShapeId, {
        content: content.trim() || 'Text'
      })
      this.editor.store.setSelection([this.editingShapeId])
    }

    this.editor.commitTransaction()
    this.editingShapeId = null
    this.tempShapeId = null
    this.setState('idle')
    this.editor.setEditingText(null)
    this.editor.setTool('select')
  }

  /**
   * Cancel text editing
   */
  cancelEditing(): void {
    const page = this.editor.store.getActivePage()
    if (page && this.tempShapeId) {
      this.editor.store.deleteShape(page.id, this.tempShapeId)
      this.editor.commitTransaction()
    }

    this.editingShapeId = null
    this.tempShapeId = null
    this.setState('idle')
    this.editor.setEditingText(null)
    this.editor.setTool('select')
  }
}


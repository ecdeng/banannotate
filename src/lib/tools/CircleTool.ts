/**
 * CircleTool - Tool for creating circles
 * States: idle, creating
 */

import { BaseTool } from './BaseTool'
import type { ToolPointerEvent, ToolKeyboardEvent } from './types'
import type { CircleShape } from '../store/types'
import type { Point } from '../shapes/types'

export class CircleTool extends BaseTool {
  private startPoint: Point | null = null
  private tempShapeId: string | null = null

  override onPointerDown(e: ToolPointerEvent): void {
    const page = this.editor.store.getActivePage()
    if (!page || !page.annotationsVisible) {
      return
    }

    const imagePoint = this.editor.screenToImage(e.point)
    this.startPoint = imagePoint
    this.setState('creating')

    // Create temporary circle (will be updated on drag)
    const circle: CircleShape = {
      id: `circle-${Date.now()}`,
      type: 'circle',
      cx: imagePoint.x,
      cy: imagePoint.y,
      r: 0,
      color: this.editor.getCurrentColor(),
      strokeWidth: 4
    }

    this.tempShapeId = circle.id
    this.editor.store.addShape(page.id, circle)
    this.editor.beginTransaction()
  }

  override onPointerMove(e: ToolPointerEvent): void {
    if (this.state !== 'creating' || !this.startPoint) {
      return
    }

    const imagePoint = this.editor.screenToImage(e.point)
    const page = this.editor.store.getActivePage()
    if (!page || !this.tempShapeId) return

    // Calculate radius from center to current point
    const dx = imagePoint.x - this.startPoint.x
    const dy = imagePoint.y - this.startPoint.y
    const radius = Math.sqrt(dx * dx + dy * dy)

    // Update circle radius
    this.editor.store.updateShape(page.id, this.tempShapeId, {
      r: Math.max(5, radius) // Minimum radius
    })
  }

  override onPointerUp(_e: ToolPointerEvent): void {
    if (this.state === 'creating') {
      const page = this.editor.store.getActivePage()
      if (page && this.tempShapeId) {
        const shape = page.shapes.find(s => s.id === this.tempShapeId)
        if (shape && shape.type === 'circle' && shape.r < 5) {
          // Remove circle if too small
          this.editor.store.deleteShape(page.id, this.tempShapeId)
        } else {
          // Commit the circle
          this.editor.store.setSelection([this.tempShapeId])
        }
        this.editor.commitTransaction()
      }

      this.tempShapeId = null
      this.startPoint = null
      this.setState('idle')
      
      // Return to select tool after creating
      this.editor.setTool('select')
    }
  }

  override onKeyDown(e: ToolKeyboardEvent): void {
    if (e.key === 'Escape' && this.state === 'creating') {
      // Cancel circle creation
      const page = this.editor.store.getActivePage()
      if (page && this.tempShapeId) {
        this.editor.store.deleteShape(page.id, this.tempShapeId)
        this.editor.commitTransaction()
      }
      this.tempShapeId = null
      this.startPoint = null
      this.setState('idle')
      this.editor.setTool('select')
    }
  }
}


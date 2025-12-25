/**
 * ArrowTool - Tool for creating arrows
 * States: idle, creating, adjusting
 */

import { BaseTool } from './BaseTool'
import type { ToolPointerEvent, ToolKeyboardEvent } from './types'
import type { ArrowShape } from '../store/types'
import type { Point } from '../shapes/types'

export class ArrowTool extends BaseTool {
  private startPoint: Point | null = null
  private tempShapeId: string | null = null

  override onPointerDown(e: ToolPointerEvent): void {
    const page = this.editor.store.getActivePage()
    if (!page || !page.annotationsVisible) {
      return
    }

    const imagePoint = this.editor.screenToImage(e.point)

    if (this.state === 'idle') {
      // Start creating arrow
      this.startPoint = imagePoint
      this.setState('creating')

      const arrow: ArrowShape = {
        id: `arrow-${Date.now()}`,
        type: 'arrow',
        x1: imagePoint.x,
        y1: imagePoint.y,
        x2: imagePoint.x,
        y2: imagePoint.y,
        color: this.editor.getCurrentColor(),
        strokeWidth: 4
      }

      this.tempShapeId = arrow.id
      this.editor.store.addShape(page.id, arrow)
      this.editor.beginTransaction()
    }
  }

  override onPointerMove(e: ToolPointerEvent): void {
    if (this.state !== 'creating' || !this.startPoint) {
      return
    }

    const imagePoint = this.editor.screenToImage(e.point)
    const page = this.editor.store.getActivePage()
    if (!page || !this.tempShapeId) return

    // Update arrow end point
    this.editor.store.updateShape(page.id, this.tempShapeId, {
      x2: imagePoint.x,
      y2: imagePoint.y
    })
  }

  override onPointerUp(_e: ToolPointerEvent): void {
    if (this.state === 'creating') {
      const page = this.editor.store.getActivePage()
      if (page && this.tempShapeId) {
        const shape = page.shapes.find(s => s.id === this.tempShapeId)
        if (shape && shape.type === 'arrow') {
          // Check if arrow has meaningful length
          const dx = shape.x2 - shape.x1
          const dy = shape.y2 - shape.y1
          const length = Math.sqrt(dx * dx + dy * dy)

          if (length < 10) {
            // Remove arrow if too short
            this.editor.store.deleteShape(page.id, this.tempShapeId)
          } else {
            // Commit the arrow
            this.editor.store.setSelection([this.tempShapeId])
          }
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
      // Cancel arrow creation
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


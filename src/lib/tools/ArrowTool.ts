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
    if (this.state !== 'creating' || !this.startPoint || !this.tempShapeId) {
      return
    }

    const imagePoint = this.editor.screenToImage(e.point)

    // Use CSS transform for smooth arrow endpoint movement (no store updates!)
    this.editor.setArrowEndpointTransform(this.tempShapeId, imagePoint.x, imagePoint.y)
  }

  override onPointerUp(e: ToolPointerEvent): void {
    if (this.state === 'creating') {
      const page = this.editor.store.getActivePage()
      if (page && this.tempShapeId && this.startPoint) {
        // Get final endpoint position
        const imagePoint = this.editor.screenToImage(e.point)

        // Calculate arrow length BEFORE updating store
        // (to avoid reading stale data due to RAF batching)
        const dx = imagePoint.x - this.startPoint.x
        const dy = imagePoint.y - this.startPoint.y
        const length = Math.sqrt(dx * dx + dy * dy)

        if (length < 10) {
          // Remove arrow if too short
          this.editor.store.deleteShape(page.id, this.tempShapeId)
          this.editor.clearShapeTransform(this.tempShapeId)
        } else {
          // Commit final endpoint to store
          this.editor.store.updateShape(page.id, this.tempShapeId, {
            x2: imagePoint.x,
            y2: imagePoint.y
          })

          // Select the newly created arrow
          this.editor.store.setSelection([this.tempShapeId!])

          // Defer clearing transform until AFTER store update renders
          // This prevents flickering between old and new position
          const shapeIdToClean = this.tempShapeId
          requestAnimationFrame(() => {
            this.editor.clearShapeTransform(shapeIdToClean)
          })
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


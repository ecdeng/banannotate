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
  private initialRadius: number = 5 // Minimum visible radius

  override onPointerDown(e: ToolPointerEvent): void {
    const page = this.editor.store.getActivePage()
    if (!page || !page.annotationsVisible) {
      return
    }

    const imagePoint = this.editor.screenToImage(e.point)
    this.startPoint = imagePoint
    this.setState('creating')

    // Create initial circle with minimum radius
    // We'll use CSS scale transform to grow it visually during drag
    const circle: CircleShape = {
      id: `circle-${Date.now()}`,
      type: 'circle',
      cx: imagePoint.x,
      cy: imagePoint.y,
      r: this.initialRadius,
      color: this.editor.getCurrentColor(),
      strokeWidth: 4
    }

    this.tempShapeId = circle.id
    this.editor.store.addShape(page.id, circle)
    this.editor.beginTransaction()
  }

  override onPointerMove(e: ToolPointerEvent): void {
    if (this.state !== 'creating' || !this.startPoint || !this.tempShapeId) {
      return
    }

    const imagePoint = this.editor.screenToImage(e.point)

    // Calculate desired radius from center to current point
    const dx = imagePoint.x - this.startPoint.x
    const dy = imagePoint.y - this.startPoint.y
    const desiredRadius = Math.sqrt(dx * dx + dy * dy)

    // Use CSS scale transform for smooth visual feedback
    // Scale factor = desiredRadius / initialRadius
    const scaleFactor = Math.max(1, desiredRadius / this.initialRadius)

    // Apply visual scale transform (no store update!)
    this.editor.setShapeTransform(this.tempShapeId, 0, 0, scaleFactor)
  }

  override onPointerUp(e: ToolPointerEvent): void {
    if (this.state === 'creating') {
      const page = this.editor.store.getActivePage()
      if (page && this.tempShapeId && this.startPoint) {
        const imagePoint = this.editor.screenToImage(e.point)

        // Calculate final radius
        const dx = imagePoint.x - this.startPoint.x
        const dy = imagePoint.y - this.startPoint.y
        const finalRadius = Math.sqrt(dx * dx + dy * dy)

        if (finalRadius < 5) {
          // Remove circle if too small
          this.editor.store.deleteShape(page.id, this.tempShapeId)
          this.editor.clearShapeTransform(this.tempShapeId)
        } else {
          // Commit final radius to store
          this.editor.store.updateShape(page.id, this.tempShapeId, {
            r: finalRadius
          })

          // Select the newly created circle
          this.editor.store.setSelection([this.tempShapeId!])

          // Defer clearing transform until AFTER store update renders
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


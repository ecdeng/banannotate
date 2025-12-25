/**
 * SelectTool - Tool for selecting and moving shapes
 * States: idle, pointing, dragging, dragHandle
 */

import { BaseTool } from './BaseTool'
import type { ToolPointerEvent, ToolKeyboardEvent } from './types'
import { hitTestShape, getShapeHandles, applyShapeHandleDrag } from '../shapes/ShapeUtilRegistry'
import type { Shape } from '../store/types'
import type { Point } from '../shapes/types'

const DRAG_THRESHOLD = 5 // pixels

export class SelectTool extends BaseTool {
  private startPoint: Point | null = null
  private draggedShape: Shape | null = null
  private draggedHandle: { shapeId: string; handleId: string } | null = null
  private initialShapeState: Shape | null = null
  private initialShapePositions: Map<string, { x: number; y: number }> = new Map()

  override onPointerDown(e: ToolPointerEvent): void {
    const page = this.editor.store.getActivePage()
    if (!page || !page.annotationsVisible) {
      return
    }

    // Convert screen point to image-space point
    const imagePoint = this.editor.screenToImage(e.point)

    // Check if clicking on a handle first
    const selectedShapes = this.editor.store.getSelectedShapes()
    if (selectedShapes.length === 1) {
      const shape = selectedShapes[0]
      const handles = getShapeHandles(shape)
      
      for (const handle of handles) {
        const handlePoint: Point = { x: handle.x, y: handle.y }
        const handleBounds = this.editor.getHandleBounds(handlePoint)
        
        if (this.pointInBounds(imagePoint, handleBounds)) {
          this.draggedHandle = { shapeId: shape.id, handleId: handle.id }
          this.initialShapeState = { ...shape }
          this.startPoint = imagePoint
          this.setState('dragHandle')
          return
        }
      }
    }

    // Check if clicking on a shape
    // Hit test in reverse order (top shapes first)
    for (let i = page.shapes.length - 1; i >= 0; i--) {
      const shape = page.shapes[i]
      if (hitTestShape(shape, imagePoint)) {
        const currentSelection = this.editor.store.getSelection()
        if (e.shiftKey) {
          // Multi-select: toggle this shape
          if (currentSelection.includes(shape.id)) {
            this.editor.store.setSelection(currentSelection.filter(id => id !== shape.id))
          } else {
            this.editor.store.setSelection([...currentSelection, shape.id])
          }
        } else {
          // Single select
          this.editor.store.setSelection([shape.id])
        }
        
        this.draggedShape = shape
        this.startPoint = imagePoint
        
        // Store initial positions of all selected shapes
        const selectedShapes = this.editor.store.getSelectedShapes()
        this.initialShapePositions.clear()
        selectedShapes.forEach(s => {
          if (s.type === 'circle') {
            this.initialShapePositions.set(s.id, { x: s.cx, y: s.cy })
          } else if (s.type === 'arrow') {
            // Store center point for arrows
            this.initialShapePositions.set(s.id, { 
              x: (s.x1 + s.x2) / 2, 
              y: (s.y1 + s.y2) / 2 
            })
          } else if (s.type === 'text') {
            this.initialShapePositions.set(s.id, { x: s.x, y: s.y })
          }
        })
        
        this.setState('pointing')
        return
      }
    }

    // Clicked on empty space - clear selection
    if (!e.shiftKey) {
      this.editor.store.setSelection([])
    }
  }

  override onPointerMove(e: ToolPointerEvent): void {
    const imagePoint = this.editor.screenToImage(e.point)

    if (this.state === 'pointing' && this.startPoint && this.draggedShape) {
      const distance = Math.sqrt(
        (imagePoint.x - this.startPoint.x) ** 2 + 
        (imagePoint.y - this.startPoint.y) ** 2
      )

      if (distance > DRAG_THRESHOLD) {
        this.setState('dragging')
      }
    }

    if (this.state === 'dragging' && this.startPoint && this.draggedShape) {
      const deltaX = imagePoint.x - this.startPoint.x
      const deltaY = imagePoint.y - this.startPoint.y

      // Move all selected shapes from their initial positions
      const selectedShapes = this.editor.store.getSelectedShapes()
      selectedShapes.forEach(shape => {
        const initialPos = this.initialShapePositions.get(shape.id)
        if (initialPos) {
          this.moveShapeToPosition(shape, initialPos.x + deltaX, initialPos.y + deltaY)
        }
      })
    }

    if (this.state === 'dragHandle' && this.startPoint && this.draggedHandle && this.initialShapeState) {
      const page = this.editor.store.getActivePage()
      if (!page) return

      const shape = page.shapes.find(s => s.id === this.draggedHandle!.shapeId)
      if (!shape) return

      const newShape = applyShapeHandleDrag(shape, this.draggedHandle.handleId, imagePoint)
      this.editor.store.updateShape(page.id, newShape.id, newShape)
    }
  }

  override onPointerUp(_e: ToolPointerEvent): void {
    if (this.state === 'dragging' || this.state === 'dragHandle') {
      // Commit the move/resize
      this.editor.commitTransaction()
    }

    this.draggedShape = null
    this.draggedHandle = null
    this.initialShapeState = null
    this.startPoint = null
    this.initialShapePositions.clear()
    this.setState('idle')
  }

  override onKeyDown(e: ToolKeyboardEvent): void {
    if (e.key === 'Delete' || e.key === 'Backspace') {
      const selectedShapes = this.editor.store.getSelectedShapes()
      const page = this.editor.store.getActivePage()
      if (!page) return

      selectedShapes.forEach(shape => {
        this.editor.store.deleteShape(page.id, shape.id)
      })
    }
  }

  private moveShape(shape: Shape, deltaX: number, deltaY: number): void {
    const page = this.editor.store.getActivePage()
    if (!page) return

    if (shape.type === 'circle') {
      this.editor.store.updateShape(page.id, shape.id, {
        cx: shape.cx + deltaX,
        cy: shape.cy + deltaY
      })
    } else if (shape.type === 'arrow') {
      this.editor.store.updateShape(page.id, shape.id, {
        x1: shape.x1 + deltaX,
        y1: shape.y1 + deltaY,
        x2: shape.x2 + deltaX,
        y2: shape.y2 + deltaY
      })
    } else if (shape.type === 'text') {
      this.editor.store.updateShape(page.id, shape.id, {
        x: shape.x + deltaX,
        y: shape.y + deltaY
      })
    }
  }

  /**
   * Move shape to absolute position (used during dragging to avoid compounding errors)
   */
  private moveShapeToPosition(shape: Shape, targetX: number, targetY: number): void {
    const page = this.editor.store.getActivePage()
    if (!page) return

    if (shape.type === 'circle') {
      this.editor.store.updateShape(page.id, shape.id, {
        cx: targetX,
        cy: targetY
      })
    } else if (shape.type === 'arrow') {
      // For arrows, we need to move both endpoints by the same delta
      const currentCenterX = (shape.x1 + shape.x2) / 2
      const currentCenterY = (shape.y1 + shape.y2) / 2
      const deltaX = targetX - currentCenterX
      const deltaY = targetY - currentCenterY
      this.editor.store.updateShape(page.id, shape.id, {
        x1: shape.x1 + deltaX,
        y1: shape.y1 + deltaY,
        x2: shape.x2 + deltaX,
        y2: shape.y2 + deltaY
      })
    } else if (shape.type === 'text') {
      this.editor.store.updateShape(page.id, shape.id, {
        x: targetX,
        y: targetY
      })
    }
  }

  private pointInBounds(point: Point, bounds: { x: number; y: number; width: number; height: number }): boolean {
    return (
      point.x >= bounds.x &&
      point.x <= bounds.x + bounds.width &&
      point.y >= bounds.y &&
      point.y <= bounds.y + bounds.height
    )
  }
}


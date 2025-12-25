/**
 * Editor - Main controller for tool management and input handling
 * Delegates events to current tool and manages tool state
 */

import { BanannotateStore } from '../store/Store'
import { SelectTool } from '../tools/SelectTool'
import { CircleTool } from '../tools/CircleTool'
import { ArrowTool } from '../tools/ArrowTool'
import { TextTool } from '../tools/TextTool'
import { BaseTool } from '../tools/BaseTool'
import type { ToolPointerEvent, ToolKeyboardEvent, ToolWheelEvent } from '../tools/types'
import type { Point } from '../shapes/types'

export type ToolType = 'select' | 'circle' | 'arrow' | 'text'

export class Editor {
  store: BanannotateStore
  private currentToolType: ToolType = 'select'
  private currentTool: BaseTool
  private editingTextId: string | null = null
  private currentColor: string = '#ff0000' // Default red
  private currentStrokeWidth: number = 4
  private transactionActive: boolean = false
  private canvasBounds: { x: number; y: number; width: number; height: number } | null = null
  private imageDisplayBounds: { x: number; y: number; width: number; height: number } | null = null

  // CSS Transform system for smooth dragging (GPU-accelerated, no layout thrashing)
  // Maps shapeId -> transform data (translate, scale, or arrow endpoint)
  private activeTransforms = new Map<string, {
    dx?: number
    dy?: number
    scale?: number
    // For arrows during creation/handle drag - override endpoint position
    arrowEndpoint?: { x2: number; y2: number }
  }>()
  private transformListeners = new Set<() => void>()

  // Tool instances
  private selectTool: SelectTool
  private circleTool: CircleTool
  private arrowTool: ArrowTool
  private textTool: TextTool

  constructor(store: BanannotateStore) {
    this.store = store

    // Initialize tools
    this.selectTool = new SelectTool(this)
    this.circleTool = new CircleTool(this)
    this.arrowTool = new ArrowTool(this)
    this.textTool = new TextTool(this)

    this.currentTool = this.selectTool
  }

  /**
   * Set canvas bounds for coordinate conversion (deprecated - not needed)
   */
  setCanvasBounds(bounds: { x: number; y: number; width: number; height: number }): void {
    // Keep for API compatibility, but not used
    this.canvasBounds = bounds
  }

  /**
   * Set image display bounds for coordinate conversion
   */
  setImageDisplayBounds(bounds: { x: number; y: number; width: number; height: number }): void {
    this.imageDisplayBounds = bounds
  }

  /**
   * Set the current tool
   */
  setTool(tool: ToolType): void {
    if (this.currentToolType === tool) return

    // Exit current tool
    if (this.currentTool.onExit) {
      this.currentTool.onExit()
    }

    this.currentToolType = tool

    // Switch to new tool
    switch (tool) {
      case 'select':
        this.currentTool = this.selectTool
        break
      case 'circle':
        this.currentTool = this.circleTool
        break
      case 'arrow':
        this.currentTool = this.arrowTool
        break
      case 'text':
        this.currentTool = this.textTool
        break
    }

    // Enter new tool
    if (this.currentTool.onEnter) {
      this.currentTool.onEnter()
    }
  }

  /**
   * Get current tool type
   */
  getCurrentTool(): ToolType {
    return this.currentToolType
  }

  /**
   * Convert screen coordinates (relative to canvas) to image-space coordinates
   */
  screenToImage(screenPoint: Point): Point {
    const page = this.store.getActivePage()
    if (!page || !page.image || !this.imageDisplayBounds) {
      return screenPoint
    }

    const image = page.image
    const camera = page.camera

    // screenPoint is already relative to canvas container
    // Account for camera transform (pan and zoom)
    const transformedX = (screenPoint.x - this.imageDisplayBounds.x - camera.x) / camera.z
    const transformedY = (screenPoint.y - this.imageDisplayBounds.y - camera.y) / camera.z

    // Convert from display-space to image-space
    const scaleX = image.width / this.imageDisplayBounds.width
    const scaleY = image.height / this.imageDisplayBounds.height

    return {
      x: transformedX * scaleX,
      y: transformedY * scaleY
    }
  }

  /**
   * Convert image-space coordinates to screen coordinates (relative to canvas)
   */
  imageToScreen(imagePoint: Point): Point {
    const page = this.store.getActivePage()
    if (!page || !page.image || !this.imageDisplayBounds) {
      return imagePoint
    }

    const image = page.image
    const camera = page.camera

    // Convert from image-space to display-space
    const scaleX = this.imageDisplayBounds.width / image.width
    const scaleY = this.imageDisplayBounds.height / image.height

    const displayX = imagePoint.x * scaleX
    const displayY = imagePoint.y * scaleY

    // Apply camera transform
    const transformedX = this.imageDisplayBounds.x + camera.x + displayX * camera.z
    const transformedY = this.imageDisplayBounds.y + camera.y + displayY * camera.z

    // Return coordinates relative to canvas
    return {
      x: transformedX,
      y: transformedY
    }
  }

  /**
   * Get handle bounds for hit testing (with some tolerance)
   */
  getHandleBounds(handlePoint: Point): { x: number; y: number; width: number; height: number } {
    const HANDLE_SIZE = 12 // pixels in image-space
    return {
      x: handlePoint.x - HANDLE_SIZE / 2,
      y: handlePoint.y - HANDLE_SIZE / 2,
      width: HANDLE_SIZE,
      height: HANDLE_SIZE
    }
  }

  /**
   * Handle pointer events
   */
  handlePointerEvent(e: React.PointerEvent<HTMLElement>): void {
    // Don't handle events while editing text
    if (this.editingTextId) {
      return
    }

    // Get coordinates relative to the canvas container
    const rect = e.currentTarget.getBoundingClientRect()
    const screenPoint: Point = {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    }

    const pointerEvent: ToolPointerEvent = {
      type: e.type as 'pointerdown' | 'pointermove' | 'pointerup',
      point: screenPoint,
      button: e.button,
      shiftKey: e.shiftKey,
      ctrlKey: e.ctrlKey,
      metaKey: e.metaKey,
      altKey: e.altKey
    }

    switch (e.type) {
      case 'pointerdown':
        if (this.currentTool.onPointerDown) {
          this.currentTool.onPointerDown(pointerEvent)
        }
        break
      case 'pointermove':
        if (this.currentTool.onPointerMove) {
          this.currentTool.onPointerMove(pointerEvent)
        }
        break
      case 'pointerup':
        if (this.currentTool.onPointerUp) {
          this.currentTool.onPointerUp(pointerEvent)
        }
        break
    }
  }

  /**
   * Handle keyboard events
   */
  handleKeyboardEvent(e: React.KeyboardEvent<HTMLElement>): void {
    // Don't handle shortcuts while editing text
    if (this.editingTextId) {
      return
    }

    const keyboardEvent: ToolKeyboardEvent = {
      type: e.type as 'keydown' | 'keyup',
      key: e.key,
      code: e.code,
      shiftKey: e.shiftKey,
      ctrlKey: e.ctrlKey,
      metaKey: e.metaKey,
      altKey: e.altKey
    }

    // Handle tool shortcuts
    if (e.type === 'keydown') {
      if (e.key === 'v' || e.key === 'V') {
        e.preventDefault()
        this.setTool('select')
        return
      }
      if (e.key === 'c' || e.key === 'C') {
        e.preventDefault()
        this.setTool('circle')
        return
      }
      if (e.key === 'a' || e.key === 'A') {
        e.preventDefault()
        this.setTool('arrow')
        return
      }
      if (e.key === 't' || e.key === 'T') {
        e.preventDefault()
        this.setTool('text')
        return
      }
      if (e.key === 'Escape') {
        e.preventDefault()
        this.setTool('select')
        return
      }
    }

    // Delegate to current tool
    if (e.type === 'keydown' && this.currentTool.onKeyDown) {
      this.currentTool.onKeyDown(keyboardEvent)
    } else if (e.type === 'keyup' && this.currentTool.onKeyUp) {
      this.currentTool.onKeyUp(keyboardEvent)
    }
  }

  /**
   * Handle wheel events (for zoom)
   */
  handleWheelEvent(e: React.WheelEvent<HTMLElement>): void {
    // Will be implemented in Phase 7 (Camera)
    // For now, just prevent default scrolling
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault()
    }
  }

  /**
   * Get selected shapes
   */
  getSelectedShapes() {
    return this.store.getSelectedShapes()
  }

  /**
   * Delete selection
   */
  deleteSelection(): void {
    const selectedShapes = this.getSelectedShapes()
    const page = this.store.getActivePage()
    if (!page) return

    selectedShapes.forEach(shape => {
      this.store.deleteShape(page.id, shape.id)
    })
  }

  /**
   * Get current color
   */
  getCurrentColor(): string {
    return this.currentColor
  }

  /**
   * Set current color
   */
  setCurrentColor(color: string): void {
    this.currentColor = color

    // Update selected shapes if any
    const selectedShapes = this.getSelectedShapes()
    const page = this.store.getActivePage()
    if (page && selectedShapes.length > 0) {
      selectedShapes.forEach(shape => {
        this.store.updateShape(page.id, shape.id, { color })
      })
    }
  }

  /**
   * Set editing text state
   */
  setEditingText(shapeId: string | null): void {
    this.editingTextId = shapeId
  }

  /**
   * Get editing text ID
   */
  getEditingTextId(): string | null {
    return this.editingTextId
  }

  /**
   * Get text tool instance (for TextInput component)
   */
  getTextTool(): TextTool {
    return this.textTool
  }

  /**
   * Begin transaction (for undo/redo - basic implementation)
   */
  beginTransaction(): void {
    this.transactionActive = true
    // Full undo/redo will be implemented in Phase 8
  }

  /**
   * Commit transaction
   */
  commitTransaction(): void {
    this.transactionActive = false
    // Full undo/redo will be implemented in Phase 8
  }

  // ========== CSS Transform System for Smooth Dragging ==========

  /**
   * Set CSS transform for a shape (used during drag for GPU-accelerated rendering)
   * Does NOT update the store - only applies visual transform
   */
  setShapeTransform(shapeId: string, dx: number, dy: number, scale?: number): void {
    const transform: { dx?: number; dy?: number; scale?: number; arrowEndpoint?: { x2: number; y2: number } } = {}
    if (dx !== 0 || dy !== 0) {
      transform.dx = dx
      transform.dy = dy
    }
    if (scale !== undefined && scale !== 1) {
      transform.scale = scale
    }
    this.activeTransforms.set(shapeId, transform)
    this.notifyTransformListeners()
  }

  /**
   * Set arrow endpoint transform (for smooth arrow creation/editing)
   * Does NOT update the store - only applies visual transform
   */
  setArrowEndpointTransform(shapeId: string, x2: number, y2: number): void {
    this.activeTransforms.set(shapeId, { arrowEndpoint: { x2, y2 } })
    this.notifyTransformListeners()
  }

  /**
   * Get active transform for a shape
   */
  getShapeTransform(shapeId: string): { dx?: number; dy?: number; scale?: number; arrowEndpoint?: { x2: number; y2: number } } | null {
    return this.activeTransforms.get(shapeId) || null
  }

  /**
   * Clear transform for a specific shape
   */
  clearShapeTransform(shapeId: string): void {
    this.activeTransforms.delete(shapeId)
    this.notifyTransformListeners()
  }

  /**
   * Clear all active transforms
   */
  clearAllTransforms(): void {
    this.activeTransforms.clear()
    this.notifyTransformListeners()
  }

  /**
   * Get all active transforms (for rendering)
   */
  getAllTransforms(): Map<string, { dx?: number; dy?: number; scale?: number; arrowEndpoint?: { x2: number; y2: number } }> {
    return new Map(this.activeTransforms)
  }

  /**
   * Subscribe to transform changes
   */
  subscribeToTransforms(listener: () => void): () => void {
    this.transformListeners.add(listener)
    return () => this.transformListeners.delete(listener)
  }

  /**
   * Notify all transform listeners (triggers re-render)
   */
  private notifyTransformListeners(): void {
    this.transformListeners.forEach(listener => listener())
  }
}


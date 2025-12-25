import type { Document, Page, Shape, Camera, ImageAsset } from './types'
import { revokeImageAsset } from './ImageAssets'

/**
 * Generate a unique ID for pages and shapes
 */
function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 11)}`
}

/**
 * Create an empty document
 */
function createEmptyDocument(): Document {
  return {
    version: 1,
    activePageId: '',
    pages: [],
    selection: []
  }
}

/**
 * BanannotateStore - Reactive document store with React integration
 * 
 * All state mutations are immutable and trigger notifications to subscribers.
 * Uses useSyncExternalStore pattern for React integration.
 */
export class BanannotateStore {
  private state: Document = createEmptyDocument()
  private listeners = new Set<() => void>()
  private notificationScheduled = false

  /**
   * Subscribe to store changes (for useSyncExternalStore)
   * Returns unsubscribe function
   */
  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  /**
   * Get current state snapshot (for useSyncExternalStore)
   */
  getSnapshot = (): Document => this.state

  /**
   * Notify all subscribers of state changes
   * Batches notifications using requestAnimationFrame to prevent multiple re-renders
   * within the same frame
   */
  private notify(): void {
    if (!this.notificationScheduled) {
      this.notificationScheduled = true
      requestAnimationFrame(() => {
        this.notificationScheduled = false
        this.listeners.forEach(listener => listener())
      })
    }
  }

  // ========== Page Operations ==========

  /**
   * Add a new page with an image
   * Returns the new page ID
   */
  addPage(image: ImageAsset): string {
    const page: Page = {
      id: generateId(),
      image,
      annotationsVisible: true,
      camera: { x: 0, y: 0, z: 1 },
      shapes: []
    }

    this.state = {
      ...this.state,
      pages: [...this.state.pages, page],
      activePageId: page.id,
      selection: []  // Clear selection when adding new page
    }
    this.notify()
    return page.id
  }

  /**
   * Delete a page by ID
   * Prevents deleting the last remaining page
   */
  deletePage(pageId: string): void {
    if (this.state.pages.length === 1) {
      throw new Error('Cannot delete the last page')
    }

    const pageIndex = this.state.pages.findIndex(p => p.id === pageId)
    if (pageIndex === -1) {
      throw new Error(`Page not found: ${pageId}`)
    }

    const deletedPage = this.state.pages[pageIndex]

    // Clean up image blob URL
    if (deletedPage.image) {
      revokeImageAsset(deletedPage.image)
    }

    const newPages = this.state.pages.filter(p => p.id !== pageId)

    // If deleting active page, switch to adjacent page
    let newActiveId = this.state.activePageId
    if (pageId === this.state.activePageId) {
      const newIndex = Math.min(pageIndex, newPages.length - 1)
      newActiveId = newPages[newIndex]?.id || ''
    }

    this.state = {
      ...this.state,
      pages: newPages,
      activePageId: newActiveId,
      selection: []  // Clear selection when deleting page
    }
    this.notify()
  }

  /**
   * Set the active page
   */
  setActivePage(pageId: string): void {
    const pageExists = this.state.pages.some(p => p.id === pageId)
    if (!pageExists) {
      throw new Error(`Page not found: ${pageId}`)
    }

    this.state = {
      ...this.state,
      activePageId: pageId,
      selection: []  // Clear selection when switching pages
    }
    this.notify()
  }

  /**
   * Navigate to the next page
   */
  nextPage(): void {
    const currentIndex = this.state.pages.findIndex(p => p.id === this.state.activePageId)
    if (currentIndex < this.state.pages.length - 1) {
      this.setActivePage(this.state.pages[currentIndex + 1].id)
    }
  }

  /**
   * Navigate to the previous page
   */
  prevPage(): void {
    const currentIndex = this.state.pages.findIndex(p => p.id === this.state.activePageId)
    if (currentIndex > 0) {
      this.setActivePage(this.state.pages[currentIndex - 1].id)
    }
  }

  /**
   * Replace the image on a page
   */
  replacePageImage(pageId: string, image: ImageAsset): void {
    const pageIndex = this.state.pages.findIndex(p => p.id === pageId)
    if (pageIndex === -1) {
      throw new Error(`Page not found: ${pageId}`)
    }

    const page = this.state.pages[pageIndex]

    // Clean up old image blob URL
    if (page.image) {
      revokeImageAsset(page.image)
    }

    const updatedPages = [...this.state.pages]
    updatedPages[pageIndex] = {
      ...page,
      image,
      shapes: []  // Clear shapes when replacing image
    }

    this.state = {
      ...this.state,
      pages: updatedPages,
      selection: []  // Clear selection when replacing image
    }
    this.notify()
  }

  /**
   * Set annotations visibility for a page
   */
  setAnnotationsVisible(pageId: string, visible: boolean): void {
    const pageIndex = this.state.pages.findIndex(p => p.id === pageId)
    if (pageIndex === -1) {
      throw new Error(`Page not found: ${pageId}`)
    }

    const updatedPages = [...this.state.pages]
    updatedPages[pageIndex] = {
      ...updatedPages[pageIndex],
      annotationsVisible: visible
    }

    this.state = {
      ...this.state,
      pages: updatedPages
    }
    this.notify()
  }

  // ========== Shape Operations ==========

  /**
   * Add a shape to a page
   */
  addShape(pageId: string, shape: Shape): void {
    const pageIndex = this.state.pages.findIndex(p => p.id === pageId)
    if (pageIndex === -1) {
      throw new Error(`Page not found: ${pageId}`)
    }

    const page = this.state.pages[pageIndex]
    const updatedPages = [...this.state.pages]
    updatedPages[pageIndex] = {
      ...page,
      shapes: [...page.shapes, shape]
    }

    this.state = {
      ...this.state,
      pages: updatedPages
    }
    this.notify()
  }

  /**
   * Update a shape on a page
   */
  updateShape(pageId: string, shapeId: string, patch: Partial<Shape>): void {
    const pageIndex = this.state.pages.findIndex(p => p.id === pageId)
    if (pageIndex === -1) {
      throw new Error(`Page not found: ${pageId}`)
    }

    const page = this.state.pages[pageIndex]
    const shapeIndex = page.shapes.findIndex(s => s.id === shapeId)
    if (shapeIndex === -1) {
      throw new Error(`Shape not found: ${shapeId}`)
    }

    const updatedPages = [...this.state.pages]
    const updatedShapes = [...page.shapes]
    updatedShapes[shapeIndex] = {
      ...updatedShapes[shapeIndex],
      ...patch
    } as Shape

    updatedPages[pageIndex] = {
      ...page,
      shapes: updatedShapes
    }

    this.state = {
      ...this.state,
      pages: updatedPages
    }
    this.notify()
  }

  /**
   * Delete a shape from a page
   */
  deleteShape(pageId: string, shapeId: string): void {
    const pageIndex = this.state.pages.findIndex(p => p.id === pageId)
    if (pageIndex === -1) {
      throw new Error(`Page not found: ${pageId}`)
    }

    const page = this.state.pages[pageIndex]
    const updatedPages = [...this.state.pages]
    updatedPages[pageIndex] = {
      ...page,
      shapes: page.shapes.filter(s => s.id !== shapeId)
    }

    // Remove from selection if selected
    const newSelection = this.state.selection.filter(id => id !== shapeId)

    this.state = {
      ...this.state,
      pages: updatedPages,
      selection: newSelection
    }
    this.notify()
  }

  // ========== Selection Operations ==========

  /**
   * Set the selection (multi-select supported)
   */
  setSelection(shapeIds: string[]): void {
    // Validate that all shape IDs exist on the active page
    const activePage = this.getActivePage()
    if (!activePage) {
      this.state = {
        ...this.state,
        selection: []
      }
      this.notify()
      return
    }

    const validIds = shapeIds.filter(id => 
      activePage.shapes.some(s => s.id === id)
    )

    this.state = {
      ...this.state,
      selection: validIds
    }
    this.notify()
  }

  /**
   * Get the current selection
   */
  getSelection(): string[] {
    return [...this.state.selection]
  }

  /**
   * Get the selected shapes from the active page
   */
  getSelectedShapes(): Shape[] {
    const activePage = this.getActivePage()
    if (!activePage) {
      return []
    }

    return activePage.shapes.filter(s => this.state.selection.includes(s.id))
  }

  // ========== Camera Operations ==========

  /**
   * Set the camera for a page
   */
  setCamera(pageId: string, camera: Camera): void {
    const pageIndex = this.state.pages.findIndex(p => p.id === pageId)
    if (pageIndex === -1) {
      throw new Error(`Page not found: ${pageId}`)
    }

    const updatedPages = [...this.state.pages]
    updatedPages[pageIndex] = {
      ...updatedPages[pageIndex],
      camera
    }

    this.state = {
      ...this.state,
      pages: updatedPages
    }
    this.notify()
  }

  // ========== Query Operations ==========

  /**
   * Get the active page
   */
  getActivePage(): Page | null {
    return this.state.pages.find(p => p.id === this.state.activePageId) || null
  }

  /**
   * Load a document (for JSON import)
   */
  loadDocument(doc: Document): void {
    // Clean up all existing blob URLs
    this.state.pages.forEach(page => {
      if (page.image) {
        revokeImageAsset(page.image)
      }
    })

    this.state = doc
    this.notify()
  }
}


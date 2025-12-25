import { describe, it, expect, beforeEach } from 'vitest'
import { BanannotateStore } from './Store'
import { loadImageFromFile, revokeImageAsset } from './ImageAssets'
import type { CircleShape } from './types'

// Helper to create a mock image file
function createMockImageFile(width = 100, height = 100, type = 'image/png'): File {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const blob = new Blob([''], { type })
  return new File([blob], 'test.png', { type })
}

describe('BanannotateStore', () => {
  let store: BanannotateStore

  beforeEach(() => {
    store = new BanannotateStore()
  })

  describe('Initial State', () => {
    it('should start with empty document', () => {
      const doc = store.getSnapshot()
      expect(doc.pages).toEqual([])
      expect(doc.activePageId).toBe('')
      expect(doc.selection).toEqual([])
    })

    it('should return null for active page when empty', () => {
      expect(store.getActivePage()).toBeNull()
    })
  })

  describe('Page Operations', () => {
    it('should add a page with image', async () => {
      const file = createMockImageFile(200, 150)
      const asset = await loadImageFromFile(file)
      const pageId = store.addPage(asset)

      const doc = store.getSnapshot()
      expect(doc.pages).toHaveLength(1)
      expect(doc.activePageId).toBe(pageId)
      expect(doc.pages[0].image).toEqual(asset)
      expect(doc.pages[0].annotationsVisible).toBe(true)
      expect(doc.pages[0].camera).toEqual({ x: 0, y: 0, z: 1 })
      expect(doc.pages[0].shapes).toEqual([])

      // Cleanup
      revokeImageAsset(asset)
    })

    it('should clear selection when adding new page', async () => {
      const file = createMockImageFile()
      const asset = await loadImageFromFile(file)
      
      // Add page and shape
      const pageId = store.addPage(asset)
      const circle: CircleShape = {
        id: 'circle-1',
        type: 'circle',
        cx: 50,
        cy: 50,
        r: 25,
        color: '#ff0000',
        strokeWidth: 4
      }
      store.addShape(pageId, circle)
      store.setSelection(['circle-1'])

      // Add another page
      const asset2 = await loadImageFromFile(file)
      store.addPage(asset2)

      expect(store.getSelection()).toEqual([])
      
      // Cleanup
      revokeImageAsset(asset)
      revokeImageAsset(asset2)
    })

    it('should delete a page', async () => {
      const file1 = createMockImageFile()
      const file2 = createMockImageFile()
      const asset1 = await loadImageFromFile(file1)
      const asset2 = await loadImageFromFile(file2)
      
      const pageId1 = store.addPage(asset1)
      const pageId2 = store.addPage(asset2)

      store.deletePage(pageId1)

      const doc = store.getSnapshot()
      expect(doc.pages).toHaveLength(1)
      expect(doc.activePageId).toBe(pageId2)
      
      revokeImageAsset(asset2)
    })

    it('should prevent deleting the last page', async () => {
      const file = createMockImageFile()
      const asset = await loadImageFromFile(file)
      store.addPage(asset)

      const doc = store.getSnapshot()
      expect(() => store.deletePage(doc.activePageId)).toThrow('Cannot delete the last page')
      
      revokeImageAsset(asset)
    })

    it('should switch active page when deleting current page', async () => {
      const file = createMockImageFile()
      const asset1 = await loadImageFromFile(file)
      const asset2 = await loadImageFromFile(file)
      
      const pageId1 = store.addPage(asset1)
      const pageId2 = store.addPage(asset2)

      // Delete active page (pageId2)
      store.deletePage(pageId2)

      const doc = store.getSnapshot()
      expect(doc.activePageId).toBe(pageId1)
      expect(doc.pages).toHaveLength(1)
      
      revokeImageAsset(asset1)
      revokeImageAsset(asset2)
    })

    it('should set active page', async () => {
      const file = createMockImageFile()
      const asset1 = await loadImageFromFile(file)
      const asset2 = await loadImageFromFile(file)
      
      const pageId1 = store.addPage(asset1)
      const pageId2 = store.addPage(asset2)

      store.setActivePage(pageId1)

      expect(store.getActivePage()?.id).toBe(pageId1)
      
      revokeImageAsset(asset1)
      revokeImageAsset(asset2)
    })

    it('should clear selection when switching pages', async () => {
      const file = createMockImageFile()
      const asset1 = await loadImageFromFile(file)
      const asset2 = await loadImageFromFile(file)
      
      const pageId1 = store.addPage(asset1)
      const pageId2 = store.addPage(asset2)

      const circle: CircleShape = {
        id: 'circle-1',
        type: 'circle',
        cx: 50,
        cy: 50,
        r: 25,
        color: '#ff0000',
        strokeWidth: 4
      }
      store.addShape(pageId2, circle)
      store.setSelection(['circle-1'])

      store.setActivePage(pageId1)

      expect(store.getSelection()).toEqual([])
      
      revokeImageAsset(asset1)
      revokeImageAsset(asset2)
    })

    it('should set annotations visible', async () => {
      const file = createMockImageFile()
      const asset = await loadImageFromFile(file)
      const pageId = store.addPage(asset)

      store.setAnnotationsVisible(pageId, false)

      const page = store.getActivePage()
      expect(page?.annotationsVisible).toBe(false)

      store.setAnnotationsVisible(pageId, true)
      expect(store.getActivePage()?.annotationsVisible).toBe(true)
      
      revokeImageAsset(asset)
    })
  })

  describe('Shape Operations', () => {
    let pageId: string
    let asset: Awaited<ReturnType<typeof loadImageFromFile>>

    beforeEach(async () => {
      const file = createMockImageFile()
      asset = await loadImageFromFile(file)
      pageId = store.addPage(asset)
    })

    afterEach(() => {
      revokeImageAsset(asset)
    })

    it('should add a shape to a page', () => {
      const circle: CircleShape = {
        id: 'circle-1',
        type: 'circle',
        cx: 100,
        cy: 100,
        r: 50,
        color: '#ff0000',
        strokeWidth: 4
      }

      store.addShape(pageId, circle)

      const page = store.getActivePage()
      expect(page?.shapes).toHaveLength(1)
      expect(page?.shapes[0]).toEqual(circle)
    })

    it('should update a shape', () => {
      const circle: CircleShape = {
        id: 'circle-1',
        type: 'circle',
        cx: 100,
        cy: 100,
        r: 50,
        color: '#ff0000',
        strokeWidth: 4
      }

      store.addShape(pageId, circle)
      store.updateShape(pageId, 'circle-1', { color: '#00ff00' })

      const page = store.getActivePage()
      expect(page?.shapes[0].color).toBe('#00ff00')
      expect(page?.shapes[0].cx).toBe(100) // Other properties unchanged
    })

    it('should delete a shape', () => {
      const circle: CircleShape = {
        id: 'circle-1',
        type: 'circle',
        cx: 100,
        cy: 100,
        r: 50,
        color: '#ff0000',
        strokeWidth: 4
      }

      store.addShape(pageId, circle)
      store.deleteShape(pageId, 'circle-1')

      const page = store.getActivePage()
      expect(page?.shapes).toHaveLength(0)
    })

    it('should remove shape from selection when deleted', () => {
      const circle: CircleShape = {
        id: 'circle-1',
        type: 'circle',
        cx: 100,
        cy: 100,
        r: 50,
        color: '#ff0000',
        strokeWidth: 4
      }

      store.addShape(pageId, circle)
      store.setSelection(['circle-1'])
      store.deleteShape(pageId, 'circle-1')

      expect(store.getSelection()).toEqual([])
    })
  })

  describe('Selection Operations', () => {
    let pageId: string
    let asset: Awaited<ReturnType<typeof loadImageFromFile>>

    beforeEach(async () => {
      const file = createMockImageFile()
      asset = await loadImageFromFile(file)
      pageId = store.addPage(asset)
    })

    afterEach(() => {
      revokeImageAsset(asset)
    })

    it('should set selection', () => {
      const circle1: CircleShape = {
        id: 'circle-1',
        type: 'circle',
        cx: 50,
        cy: 50,
        r: 25,
        color: '#ff0000',
        strokeWidth: 4
      }
      const circle2: CircleShape = {
        id: 'circle-2',
        type: 'circle',
        cx: 150,
        cy: 150,
        r: 25,
        color: '#00ff00',
        strokeWidth: 4
      }

      store.addShape(pageId, circle1)
      store.addShape(pageId, circle2)
      store.setSelection(['circle-1', 'circle-2'])

      expect(store.getSelection()).toEqual(['circle-1', 'circle-2'])
    })

    it('should filter out invalid shape IDs from selection', () => {
      const circle: CircleShape = {
        id: 'circle-1',
        type: 'circle',
        cx: 50,
        cy: 50,
        r: 25,
        color: '#ff0000',
        strokeWidth: 4
      }

      store.addShape(pageId, circle)
      store.setSelection(['circle-1', 'non-existent'])

      expect(store.getSelection()).toEqual(['circle-1'])
    })

    it('should get selected shapes', () => {
      const circle1: CircleShape = {
        id: 'circle-1',
        type: 'circle',
        cx: 50,
        cy: 50,
        r: 25,
        color: '#ff0000',
        strokeWidth: 4
      }
      const circle2: CircleShape = {
        id: 'circle-2',
        type: 'circle',
        cx: 150,
        cy: 150,
        r: 25,
        color: '#00ff00',
        strokeWidth: 4
      }

      store.addShape(pageId, circle1)
      store.addShape(pageId, circle2)
      store.setSelection(['circle-1'])

      const selected = store.getSelectedShapes()
      expect(selected).toHaveLength(1)
      expect(selected[0].id).toBe('circle-1')
    })
  })

  describe('Camera Operations', () => {
    let pageId: string
    let asset: Awaited<ReturnType<typeof loadImageFromFile>>

    beforeEach(async () => {
      const file = createMockImageFile()
      asset = await loadImageFromFile(file)
      pageId = store.addPage(asset)
    })

    afterEach(() => {
      revokeImageAsset(asset)
    })

    it('should set camera for a page', () => {
      const camera = { x: 100, y: 200, z: 1.5 }
      store.setCamera(pageId, camera)

      const page = store.getActivePage()
      expect(page?.camera).toEqual(camera)
    })
  })

  describe('React Integration', () => {
    it('should notify subscribers on state changes', async () => {
      let notified = false
      const unsubscribe = store.subscribe(() => {
        notified = true
      })

      // Trigger a state change
      const file = createMockImageFile()
      const asset = await loadImageFromFile(file)
      store.addPage(asset)
      
      // Wait for batched notification (requestAnimationFrame)
      await new Promise(resolve => requestAnimationFrame(resolve))
      
      expect(notified).toBe(true)
      revokeImageAsset(asset)

      unsubscribe()
    })

    it('should allow unsubscribing', async () => {
      let callCount = 0
      const unsubscribe = store.subscribe(() => {
        callCount++
      })

      const file = createMockImageFile()
      const asset = await loadImageFromFile(file)
      store.addPage(asset)
      
      // Wait for batched notification (requestAnimationFrame)
      await new Promise(resolve => requestAnimationFrame(resolve))
      
      unsubscribe()
      store.addPage(asset)
      
      // Wait for second batched notification
      await new Promise(resolve => requestAnimationFrame(resolve))
      
      expect(callCount).toBe(1)
      revokeImageAsset(asset)
    })
  })
})


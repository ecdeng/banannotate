import { describe, it, expect, beforeEach, vi } from 'vitest'
import { 
  loadImageFromFile, 
  imageAssetToDataUrl, 
  revokeImageAsset,
  MAX_IMAGE_DIMENSION,
  MAX_FILE_SIZE
} from './ImageAssets'
import type { ImageAsset } from './types'

// Helper to create a mock image file
function createMockImageFile(width = 100, height = 100, type = 'image/png', size = 1000): File {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const blob = new Blob(['x'.repeat(size)], { type })
  return new File([blob], 'test.png', { type })
}

// Helper to mock createImageBitmap with custom dimensions
function mockImageBitmap(width: number, height: number) {
  global.createImageBitmap = vi.fn(async () => {
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    return {
      width,
      height,
      close: vi.fn()
    } as unknown as ImageBitmap
  })
}

// Default mock
mockImageBitmap(100, 100)

describe('ImageAssets', () => {
  describe('loadImageFromFile', () => {
    it('should load a valid PNG image', async () => {
      const file = createMockImageFile(200, 150, 'image/png')
      const asset = await loadImageFromFile(file)

      expect(asset.src).toMatch(/^blob:/)
      expect(asset.width).toBe(100) // Mocked value
      expect(asset.height).toBe(100) // Mocked value
      expect(asset.originalFile).toBe(file)

      revokeImageAsset(asset)
    })

    it('should load a valid JPG image', async () => {
      const file = createMockImageFile(200, 150, 'image/jpeg')
      const asset = await loadImageFromFile(file)

      expect(asset.src).toMatch(/^blob:/)
      expect(asset.originalFile).toBe(file)

      revokeImageAsset(asset)
    })

    it('should load a valid WebP image', async () => {
      const file = createMockImageFile(200, 150, 'image/webp')
      const asset = await loadImageFromFile(file)

      expect(asset.src).toMatch(/^blob:/)
      expect(asset.originalFile).toBe(file)

      revokeImageAsset(asset)
    })

    it('should reject unsupported file types', async () => {
      const file = createMockImageFile(200, 150, 'text/plain')
      
      await expect(loadImageFromFile(file)).rejects.toThrow(
        'Unsupported image format. Use PNG, JPG, or WebP.'
      )
    })

    it('should reject files that are too large', async () => {
      const file = createMockImageFile(200, 150, 'image/png', MAX_FILE_SIZE + 1)
      
      await expect(loadImageFromFile(file)).rejects.toThrow(
        'Image file too large (max 50MB)'
      )
    })

    it('should reject images that are too wide', async () => {
      mockImageBitmap(MAX_IMAGE_DIMENSION + 1, 100)
      const file = createMockImageFile(MAX_IMAGE_DIMENSION + 1, 100, 'image/png')

      await expect(loadImageFromFile(file)).rejects.toThrow(
        `Image too large (max ${MAX_IMAGE_DIMENSION}px per side)`
      )
      
      // Reset mock
      mockImageBitmap(100, 100)
    })

    it('should reject images that are too tall', async () => {
      mockImageBitmap(100, MAX_IMAGE_DIMENSION + 1)
      const file = createMockImageFile(100, MAX_IMAGE_DIMENSION + 1, 'image/png')

      await expect(loadImageFromFile(file)).rejects.toThrow(
        `Image too large (max ${MAX_IMAGE_DIMENSION}px per side)`
      )
      
      // Reset mock
      mockImageBitmap(100, 100)
    })
  })

  describe('imageAssetToDataUrl', () => {
    it('should convert image asset to data URL', async () => {
      const file = createMockImageFile()
      const asset = await loadImageFromFile(file)
      
      const dataUrl = await imageAssetToDataUrl(asset)
      
      expect(dataUrl).toMatch(/^data:image\//)
      
      revokeImageAsset(asset)
    })

    it('should throw error if originalFile is missing', async () => {
      const asset: ImageAsset = {
        src: 'blob:http://example.com/123',
        width: 100,
        height: 100
        // originalFile is missing
      }

      await expect(imageAssetToDataUrl(asset)).rejects.toThrow(
        'Cannot export: original file not available'
      )
    })
  })

  describe('revokeImageAsset', () => {
    it('should revoke blob URLs', () => {
      const revokeSpy = vi.spyOn(URL, 'revokeObjectURL')
      const asset: ImageAsset = {
        src: 'blob:http://example.com/123',
        width: 100,
        height: 100
      }

      revokeImageAsset(asset)

      expect(revokeSpy).toHaveBeenCalledWith('blob:http://example.com/123')
    })

    it('should not revoke non-blob URLs', () => {
      const revokeSpy = vi.spyOn(URL, 'revokeObjectURL')
      const asset: ImageAsset = {
        src: 'data:image/png;base64,abc123',
        width: 100,
        height: 100
      }

      revokeImageAsset(asset)

      expect(revokeSpy).not.toHaveBeenCalled()
    })
  })
})


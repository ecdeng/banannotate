import type { ImageAsset } from './types'

/**
 * Image asset management and validation
 * Handles upload, validation, and conversion between blob URLs and data URLs
 */

export const MAX_IMAGE_DIMENSION = 8192  // pixels
export const MAX_FILE_SIZE = 50 * 1024 * 1024  // 50MB

/**
 * Load and validate an image file, creating an ImageAsset with blob URL
 */
export async function loadImageFromFile(file: File): Promise<ImageAsset> {
  // Validate file type
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
    throw new Error('Unsupported image format. Use PNG, JPG, or WebP.')
  }

  // Validate file size
  if (file.size > MAX_FILE_SIZE) {
    throw new Error('Image file too large (max 50MB)')
  }

  // Load image to get dimensions
  const img = await createImageBitmap(file)

  // Validate dimensions
  if (img.width > MAX_IMAGE_DIMENSION || img.height > MAX_IMAGE_DIMENSION) {
    img.close()  // Clean up ImageBitmap
    throw new Error(`Image too large (max ${MAX_IMAGE_DIMENSION}px per side)`)
  }

  // Create blob URL for runtime use
  const blobUrl = URL.createObjectURL(file)

  return {
    src: blobUrl,
    width: img.width,
    height: img.height,
    originalFile: file
  }
}

/**
 * Convert blob URL to data URL for JSON export
 * Requires originalFile to be available
 */
export async function imageAssetToDataUrl(asset: ImageAsset): Promise<string> {
  if (!asset.originalFile) {
    throw new Error('Cannot export: original file not available')
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = reject
    reader.readAsDataURL(asset.originalFile!)
  })
}

/**
 * Clean up blob URLs when no longer needed
 * Prevents memory leaks
 */
export function revokeImageAsset(asset: ImageAsset): void {
  if (asset.src.startsWith('blob:')) {
    URL.revokeObjectURL(asset.src)
  }
}


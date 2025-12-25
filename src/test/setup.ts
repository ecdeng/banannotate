/**
 * Test setup file for Vitest
 * Provides mocks for browser APIs not available in jsdom
 */

import { vi } from 'vitest'

// Mock createImageBitmap (not available in jsdom)
// This provides a default implementation that can be overridden in individual tests
;(globalThis as any).createImageBitmap = vi.fn(async (_file: File | Blob): Promise<ImageBitmap> => {
  // Default mock: return 100x100 image
  return {
    width: 100,
    height: 100,
    close: vi.fn()
  } as ImageBitmap
})

// Mock URL.createObjectURL (not available in jsdom)
const blobUrls = new Map<string, string>()
let blobUrlCounter = 0

;(globalThis as any).URL.createObjectURL = vi.fn((_blob: Blob): string => {
  const url = `blob:http://localhost:5173/test-${blobUrlCounter++}`
  blobUrls.set(url, url)
  return url
})

;(globalThis as any).URL.revokeObjectURL = vi.fn((url: string): void => {
  blobUrls.delete(url)
})


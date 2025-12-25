/**
 * Document schema types for banannotate
 * All coordinates are in image-space (native pixel grid of each page's image)
 */

export interface Document {
  version: 1
  activePageId: string
  pages: Page[]
  selection: string[]  // Array of selected shape IDs (multi-select)
}

export interface Page {
  id: string
  image: ImageAsset | null
  annotationsVisible: boolean
  camera: Camera
  shapes: Shape[]
}

export interface Camera {
  x: number  // Pan X offset in pixels
  y: number  // Pan Y offset in pixels
  z: number  // Zoom level, 1 = 100%
}

export type Shape = CircleShape | ArrowShape | TextShape

export interface CircleShape {
  id: string
  type: 'circle'
  cx: number  // Center X in image-space
  cy: number  // Center Y in image-space
  r: number   // Radius in image-space
  color: string
  strokeWidth: number
}

export interface ArrowShape {
  id: string
  type: 'arrow'
  x1: number  // Start X in image-space
  y1: number  // Start Y in image-space
  x2: number  // End X in image-space
  y2: number  // End Y in image-space
  color: string
  strokeWidth: number
}

export interface TextShape {
  id: string
  type: 'text'
  x: number  // Position X in image-space
  y: number  // Position Y in image-space
  content: string
  color: string
  fontSize: number
}

export interface ImageAsset {
  src: string  // blob URL (blob:http://...) in runtime
  width: number
  height: number
  originalFile?: File  // Keep for export conversion to data URL
}


# Banannotate Implementation Plan

## Project Setup & Foundation

### Architecture Overview

Following tldraw's proven separation of concerns:

```mermaid
graph TB
    UI[UI Layer]
    EditorController[Editor Controller]
    Store[Document Store]
    ShapeUtils[Shape Utilities]
    Renderer[SVG Renderer]
    IO[Import/Export]
    
    UI -->|user actions| EditorController
    EditorController -->|updates| Store
    EditorController -->|uses| ShapeUtils
    Store -->|reactive updates| Renderer
    Renderer -->|uses| ShapeUtils
    IO -->|loads/saves| Store
```

**Key References from tldraw:**
- Store pattern: [`tldraw/packages/store/src/lib/Store.ts`](tldraw/packages/store/src/lib/Store.ts)
- StateNode pattern: [`tldraw/packages/editor/src/lib/editor/tools/StateNode.ts`](tldraw/packages/editor/src/lib/editor/tools/StateNode.ts)  
- ShapeUtil pattern: [`tldraw/packages/tldraw/src/lib/shapes/arrow/ArrowShapeUtil.tsx`](tldraw/packages/tldraw/src/lib/shapes/arrow/ArrowShapeUtil.tsx), [`tldraw/packages/tldraw/src/lib/shapes/geo/GeoShapeUtil.tsx`](tldraw/packages/tldraw/src/lib/shapes/geo/GeoShapeUtil.tsx)

### Stack & Setup

Create a new React + TypeScript + Vite project structure:

```
src/
  lib/
    store/           # Document state management
    shapes/          # Shape utilities (circle, arrow, text)
    tools/           # Tool state machines
    editor/          # Editor controller
    renderer/        # SVG rendering
    io/              # Import/export logic
  components/        # React UI components
  App.tsx
```

**Dependencies:**
- React 18+, TypeScript 5+, Vite
- Custom reactive store (no state management library needed)
- No external canvas libraries needed (native SVG)

**Test:** Project builds, dev server runs

---

## Pre-Implementation Decisions

Before beginning Phase 1, these architectural decisions must be locked in:

### D1: Store Pattern
**Decision: Custom class-based store with React integration**

**Rationale:**
- Lighter than Zustand (no external dependency)
- Full control over subscription logic
- Integrates cleanly with React's `useSyncExternalStore`
- Matches the class-based pattern shown in Phase 1.2

**Alternative considered:** Zustand (battle-tested, but adds dependency; overkill for this scope)

### D2: Image Storage Strategy
**Decision: Blob URLs in working state, Data URLs on JSON export**

**Rationale:**
- Blob URLs: Fast, memory-efficient during editing
- Data URLs: Portable, self-contained for JSON export/import
- Convert on export to avoid bloating runtime memory

**Implementation:**
```typescript
// Runtime
interface ImageAsset {
  src: string  // blob URL (blob:http://...)
  width: number
  height: number
  originalFile?: File  // keep reference for export conversion
}

// On JSON export
async function serializeImage(asset: ImageAsset): Promise<string> {
  return fileToDataUrl(asset.originalFile)
}
```

### D3: Text Rendering Strategy
**Decision: HTML overlay for editing, SVG for export**

**Rationale:**
- SVG `<text>` lacks proper editing UX (no cursor, selection, wrapping)
- HTML `<div contentEditable>` positioned over canvas provides native editing
- Convert to SVG `<text>` during export for consistency

**Implementation:**
- Text tool creates positioned HTML element
- On blur/commit, measure bounds and store
- Export pipeline renders to SVG `<text>` or converts to paths if needed

### D4: Hit Testing Performance
**Decision: Linear scan for MVP, spatial index at 100+ shapes**

**Rationale:**
- Linear O(n) scan is fine for <100 shapes (PRD targets 200 max)
- Defer complexity until needed
- Add R-tree or grid index if performance degrades

**Threshold:** If hit testing takes >16ms (60fps budget), implement spatial index

### D5: Multi-Select in v1
**Decision: Include multi-select in v1**

**Rationale:**
- Expected behavior (users will try Shift+Click)
- Not significantly complex (selection becomes `Set<string>`)
- PRD says "optional" but it's a quality-of-life must-have

**Implementation:**
- Shift+Click adds to selection
- Drag empty space creates selection box (optional for v1.1)
- Delete/move operations apply to all selected shapes

---

## Phase 1: Core Store & Document Model

### 1.1 Document Schema (image-space coordinates)

Create TypeScript types matching PRD section 10.1:

```typescript
// src/lib/store/types.ts
interface Document {
  version: 1
  activePageId: string
  pages: Page[]
}

interface Page {
  id: string
  image: ImageAsset | null
  annotationsVisible: boolean
  camera: Camera
  shapes: Shape[]
}

interface Camera {
  x: number
  y: number
  z: number  // zoom level, 1 = 100%
}

type Shape = CircleShape | ArrowShape | TextShape

interface CircleShape {
  id: string
  type: 'circle'
  cx: number
  cy: number
  r: number
  color: string
  strokeWidth: number
}

interface ArrowShape {
  id: string
  type: 'arrow'
  x1: number
  y1: number
  x2: number
  y2: number
  color: string
  strokeWidth: number
}

interface TextShape {
  id: string
  type: 'text'
  x: number
  y: number
  content: string
  color: string
  fontSize: number
}

interface ImageAsset {
  src: string  // blob URL (blob:http://...) in runtime
  width: number
  height: number
  originalFile?: File  // keep for export conversion to data URL
}
```

### 1.2 Store Implementation

Create custom reactive store with React integration via `useSyncExternalStore`:

```typescript
// src/lib/store/Store.ts
class BanannotateStore {
  private state: Document
  private listeners = new Set<() => void>()

  // React integration (useSyncExternalStore)
  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  getSnapshot = () => this.state

  private notify() {
    this.listeners.forEach(listener => listener())
  }

  // Core operations (PRD section 11.1)
  addPage(image: ImageAsset): string
  deletePage(pageId: string): void
  setActivePage(pageId: string): void
  replacePageImage(pageId: string, image: ImageAsset): void
  setAnnotationsVisible(pageId: string, visible: boolean): void

  addShape(pageId: string, shape: Shape): void
  updateShape(pageId: string, shapeId: string, patch: Partial<Shape>): void
  deleteShape(pageId: string, shapeId: string): void

  setSelection(shapeIds: string[]): void  // multi-select: pass multiple IDs
  getSelection(): string[]
  setCamera(pageId: string, camera: Camera): void

  getActivePage(): Page
  getSelectedShapes(): Shape[]
}

// React hook
function useStore(store: BanannotateStore) {
  return useSyncExternalStore(store.subscribe, store.getSnapshot)
}
```

**Implementation notes:**
- All mutations create new state objects (immutable updates)
- `notify()` called after every state change
- Selection supports multi-select (array of shape IDs)

**Test:** Create store, add page, add shapes, verify state updates and React re-renders

### 1.3 Image Asset Management & Validation

Implement image upload, validation, and conversion:

```typescript
// src/lib/store/ImageAssets.ts

const MAX_IMAGE_DIMENSION = 8192  // pixels
const MAX_FILE_SIZE = 50 * 1024 * 1024  // 50MB

async function loadImageFromFile(file: File): Promise<ImageAsset> {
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

// Convert blob URL to data URL for JSON export
async function imageAssetToDataUrl(asset: ImageAsset): Promise<string> {
  if (!asset.originalFile) {
    throw new Error('Cannot export: original file not available')
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = reject
    reader.readAsDataURL(asset.originalFile)
  })
}

// Clean up blob URLs when no longer needed
function revokeImageAsset(asset: ImageAsset) {
  if (asset.src.startsWith('blob:')) {
    URL.revokeObjectURL(asset.src)
  }
}
```

**Test:**
- Upload valid PNG/JPG/WebP → creates blob URL asset
- Upload unsupported format → error message
- Upload 10MB image → loads in <1s
- Upload >8192px image → warning/error
- Delete page → blob URL revoked (no memory leak)

---

## Phase 2: Page Management (PRD FR1)

**CRITICAL:** Page operations are fundamental to the store. This phase must come early.

### 2.1 Multi-page Support

```typescript
// UI components
function PageNavigation({ store }: { store: BanannotateStore }) {
  const doc = useStore(store)
  const currentIndex = doc.pages.findIndex(p => p.id === doc.activePageId)
  const totalPages = doc.pages.length

  return (
    <>
      <button onClick={() => store.prevPage()} disabled={currentIndex === 0}>
        Prev
      </button>
      <span>Page {currentIndex + 1} / {totalPages}</span>
      <button onClick={() => store.nextPage()} disabled={currentIndex === totalPages - 1}>
        Next
      </button>
      <button onClick={() => handleAddPage()}>+ Add Page</button>
      <button onClick={() => store.deletePage(doc.activePageId)} disabled={totalPages === 1}>
        Delete Page
      </button>
    </>
  )
}

// Store operations (add to Store.ts)
class BanannotateStore {
  // ... existing methods ...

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
      activePageId: page.id
    }
    this.notify()
    return page.id
  }

  deletePage(pageId: string): void {
    if (this.state.pages.length === 1) {
      throw new Error('Cannot delete the last page')
    }

    const pageIndex = this.state.pages.findIndex(p => p.id === pageId)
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
      newActiveId = newPages[newIndex].id
    }

    this.state = {
      ...this.state,
      pages: newPages,
      activePageId: newActiveId
    }
    this.notify()
  }

  nextPage(): void {
    const currentIndex = this.state.pages.findIndex(p => p.id === this.state.activePageId)
    if (currentIndex < this.state.pages.length - 1) {
      this.setActivePage(this.state.pages[currentIndex + 1].id)
    }
  }

  prevPage(): void {
    const currentIndex = this.state.pages.findIndex(p => p.id === this.state.activePageId)
    if (currentIndex > 0) {
      this.setActivePage(this.state.pages[currentIndex - 1].id)
    }
  }
}
```

**Test:**
- Upload multiple images creates multiple pages
- Prev/Next navigation switches pages
- Each page has independent shapes
- Camera state persists per page
- Delete page with shapes → shapes removed
- Delete last remaining page → prevented

### 2.2 Image Upload Flow

```typescript
// src/components/ImageUpload.tsx
function ImageUpload({ store }: { store: BanannotateStore }) {
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleFiles(files: FileList) {
    setUploading(true)
    setError(null)

    try {
      for (const file of Array.from(files)) {
        const asset = await loadImageFromFile(file)
        store.addPage(asset)
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setUploading(false)
    }
  }

  return (
    <div
      onDrop={(e) => {
        e.preventDefault()
        handleFiles(e.dataTransfer.files)
      }}
      onDragOver={(e) => e.preventDefault()}
    >
      <input
        type="file"
        accept="image/png,image/jpeg,image/webp"
        multiple
        onChange={(e) => e.target.files && handleFiles(e.target.files)}
      />
      {uploading && <div>Uploading...</div>}
      {error && <div className="error">{error}</div>}
    </div>
  )
}
```

**Test:**
- Drag-drop image creates page
- File picker works
- PNG/JPG/WebP supported
- Large images (5MB) load within 1s
- Multiple file upload creates multiple pages

### 2.3 Per-page Annotation Toggle (PRD FR2)

```typescript
// UI
function AnnotationToggle({ store }: { store: BanannotateStore }) {
  const doc = useStore(store)
  const page = store.getActivePage()
  const visible = page.annotationsVisible

  return (
    <button onClick={() => store.setAnnotationsVisible(page.id, !visible)}>
      Annotations: {visible ? 'ON' : 'OFF'}
    </button>
  )
}

// Behavior when OFF (in tool state machines & renderer)
function canInteractWithShapes(store: BanannotateStore): boolean {
  return store.getActivePage().annotationsVisible
}

// In renderer: conditionally render annotation layer
if (page.annotationsVisible) {
  // render shapes
}
```

**Test:**
- Toggle off hides shapes
- Toggle off prevents selection and shape creation
- State persists per page
- Export respects toggle state

---

## Phase 3: Shape Utilities

Implement shape-specific logic following tldraw's ShapeUtil pattern.

### 3.1 Selection & Handles Visual Design

Before implementing individual shape utilities, define the selection and handle rendering system:

```typescript
// src/lib/shapes/SelectionVisuals.ts

interface SelectionStyle {
  boundingBox: {
    stroke: string
    strokeWidth: number
    strokeDasharray: string
  }
  handle: {
    fill: string
    stroke: string
    radius: number
    strokeWidth: number
  }
  hoverHighlight: {
    stroke: string
    strokeWidth: number
  }
}

const DEFAULT_SELECTION_STYLE: SelectionStyle = {
  boundingBox: {
    stroke: '#1e90ff',
    strokeWidth: 2,
    strokeDasharray: '4 4'
  },
  handle: {
    fill: 'white',
    stroke: '#1e90ff',
    radius: 6,
    strokeWidth: 2
  },
  hoverHighlight: {
    stroke: '#1e90ff',
    strokeWidth: 1
  }
}

// Render selection box around shape(s)
function renderSelectionBox(shapes: Shape[]): SVGElement {
  const bounds = combineBounds(shapes.map(s => getShapeBounds(s)))

  const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect')
  rect.setAttribute('x', bounds.x)
  rect.setAttribute('y', bounds.y)
  rect.setAttribute('width', bounds.width)
  rect.setAttribute('height', bounds.height)
  rect.setAttribute('fill', 'none')
  rect.setAttribute('stroke', DEFAULT_SELECTION_STYLE.boundingBox.stroke)
  rect.setAttribute('stroke-width', DEFAULT_SELECTION_STYLE.boundingBox.strokeWidth)
  rect.setAttribute('stroke-dasharray', DEFAULT_SELECTION_STYLE.boundingBox.strokeDasharray)

  return rect
}

// Render resize/endpoint handles
function renderHandle(x: number, y: number, handleId: string): SVGElement {
  const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle')
  circle.setAttribute('cx', x)
  circle.setAttribute('cy', y)
  circle.setAttribute('r', DEFAULT_SELECTION_STYLE.handle.radius)
  circle.setAttribute('fill', DEFAULT_SELECTION_STYLE.handle.fill)
  circle.setAttribute('stroke', DEFAULT_SELECTION_STYLE.handle.stroke)
  circle.setAttribute('stroke-width', DEFAULT_SELECTION_STYLE.handle.strokeWidth)
  circle.setAttribute('data-handle-id', handleId)
  circle.style.cursor = 'pointer'

  return circle
}
```

**Test:**
- Selection box surrounds selected shape
- Handles visible at correct positions
- Handle hover changes cursor
- Multi-select shows bounding box of all shapes

### 3.2 CircleUtil

```typescript
// src/lib/shapes/CircleUtil.ts
class CircleUtil {
  // Bounding box for hit testing
  bounds(shape: CircleShape): Box
  
  // Point-in-circle test
  hitTest(shape: CircleShape, point: Point): boolean
  
  // Resize handle at radius
  handles(shape: CircleShape): Handle[]
  
  // Apply radius handle drag
  applyHandleDrag(shape: CircleShape, handleId: string, point: Point): CircleShape
  
  // SVG rendering
  toSvg(shape: CircleShape): SVGElement
}
```

**Reference:** [`tldraw/packages/tldraw/src/lib/shapes/geo/GeoShapeUtil.tsx`](tldraw/packages/tldraw/src/lib/shapes/geo/GeoShapeUtil.tsx) for circle geometry

**Test:** 
- Hit test with points inside/outside circle
- Resize handle updates radius correctly
- SVG renders as perfect circle

### 3.3 ArrowUtil

```typescript
// src/lib/shapes/ArrowUtil.ts
class ArrowUtil {
  bounds(shape: ArrowShape): Box
  hitTest(shape: ArrowShape, point: Point, threshold: number): boolean
  
  // Start and end handles
  handles(shape: ArrowShape): Handle[]  // 'start' and 'end'
  
  applyHandleDrag(shape: ArrowShape, handleId: 'start' | 'end', point: Point): ArrowShape
  
  // SVG line + arrowhead marker
  toSvg(shape: ArrowShape): SVGElement
}
```

**Reference:** [`tldraw/packages/tldraw/src/lib/shapes/arrow/ArrowShapeUtil.tsx`](tldraw/packages/tldraw/src/lib/shapes/arrow/ArrowShapeUtil.tsx) for arrowhead rendering

**Test:**
- Hit test near line within threshold
- Dragging start/end handle updates endpoints
- Arrowhead points in correct direction

### 3.4 TextUtil

```typescript
// src/lib/shapes/TextUtil.ts
class TextUtil {
  bounds(shape: TextShape): Box  // measure text bounds
  hitTest(shape: TextShape, point: Point): boolean
  
  handles(shape: TextShape): Handle[]  // bounding box corners
  
  // Edit mode returns text content
  startEditing(shape: TextShape): void
  commitEditing(shape: TextShape, content: string): TextShape
  
  toSvg(shape: TextShape): SVGElement
}
```

**Reference:** [`tldraw/packages/tldraw/src/lib/shapes/text/TextShapeUtil.tsx`](tldraw/packages/tldraw/src/lib/shapes/text/TextShapeUtil.tsx)

**Test:**
- Text bounds calculation
- SVG text renders correctly
- Edit mode flow

---

## Phase 4: Rendering Layer

### 4.1 SVG Renderer (PRD section 12.1)

```typescript
// src/lib/renderer/SvgRenderer.tsx
function AnnotationCanvas({ store }: { store: BanannotateStore }) {
  const page = store.getActivePage()
  const camera = page.camera
  
  return (
    <div className="canvas-container">
      {/* Base image */}
      <img 
        src={page.image?.src} 
        style={{ transform: `translate(${camera.x}px, ${camera.y}px) scale(${camera.z})` }}
      />
      
      {/* Annotation overlay */}
      {page.annotationsVisible && (
        <svg className="annotation-overlay">
          <g transform={`translate(${camera.x}, ${camera.y}) scale(${camera.z})`}>
            {page.shapes.map(shape => renderShape(shape))}
          </g>
        </svg>
      )}
    </div>
  )
}
```

**Test:**
- Image renders centered
- Shapes render in correct positions
- Toggle annotationsVisible hides/shows shapes
- Camera transform applies correctly

---

## Phase 5: Tool State Machines

Following StateNode pattern from [`tldraw/packages/editor/src/lib/editor/tools/StateNode.ts`](tldraw/packages/editor/src/lib/editor/tools/StateNode.ts)

### 5.1 SelectTool

**Reference:** [`tldraw/packages/tldraw/src/lib/tools/SelectTool/SelectTool.ts`](tldraw/packages/tldraw/src/lib/tools/SelectTool/SelectTool.ts)

States:
- `idle`: No interaction
- `pointing`: Mouse down on shape
- `dragging`: Moving selected shape(s)
- `dragHandle`: Dragging resize/endpoint handle

```typescript
// src/lib/tools/SelectTool.ts
class SelectTool extends BaseTool {
  onPointerDown(e: PointerEvent) {
    const hit = hitTest(e.point, store.getActivePage().shapes)
    if (hit) {
      store.setSelection([hit.id])
      this.setState('pointing')
    }
  }
  
  onPointerMove(e: PointerEvent) {
    if (this.state === 'pointing' && distance > threshold) {
      this.setState('dragging')
    }
    if (this.state === 'dragging') {
      updateShapePosition(delta)
    }
  }
}
```

**Test:**
- Click shape selects it
- Drag moves shape
- Delete key removes shape

### 5.2 CircleTool

States:
- `idle`: Ready to create
- `creating`: Dragging from center to set radius

**Test:**
- Click-drag creates perfect circle
- Release commits shape

### 5.3 ArrowTool

States:
- `idle`
- `creating`: Setting start/end points
- `adjusting`: Dragging endpoint handles

**Test:**
- Click-drag creates arrow
- Handles adjust endpoints
- Arrow body drag moves entire arrow

### 5.4 TextTool

States:
- `idle`
- `placing`: Click to place
- `editing`: Inline text input

**Test:**
- Click places text, starts editing immediately
- Click outside commits text
- Keyboard shortcuts disabled while editing

---

## Phase 6: Editor Controller

### 6.1 Main Editor Class

```typescript
// src/lib/editor/Editor.ts
class Editor {
  store: BanannotateStore
  currentTool: BaseTool
  
  // Tool switching
  setTool(tool: 'select' | 'circle' | 'arrow' | 'text'): void
  
  // Input delegation
  handlePointerEvent(e: PointerEvent): void
  handleKeyboardEvent(e: KeyboardEvent): void
  handleWheelEvent(e: WheelEvent): void
  
  // Selection
  getSelectedShapes(): Shape[]
  deleteSelection(): void
}
```

**Test:**
- Tool switching works
- Events route to current tool
- Keyboard shortcuts (V, C, A, T, Esc)

---

## Phase 7: Camera & Interactions (PRD section FR7)

### 7.1 Zoom & Pan

```typescript
// Pan: Spacebar + drag
onKeyDown('Space') => enablePanMode()
onPointerDrag(panMode) => updateCamera({ x, y })

// Zoom: Ctrl/Cmd + wheel or pinch
onWheel(e) => {
  if (e.ctrlKey || e.metaKey) {
    updateCamera({ z: z * (1 + delta) })
  }
}

// Fit to screen
fitToScreen() => {
  const imageBounds = getImageBounds()
  const viewportBounds = getViewportBounds()
  const scale = Math.min(viewport.w / image.w, viewport.h / image.h)
  setCamera({ x: centerX, y: centerY, z: scale })
}
```

**Test:**
- Spacebar+drag pans canvas
- Ctrl+wheel zooms
- Fit button centers image

---

## Phase 8: Undo/Redo (PRD section 13)

### 8.1 History Manager

```typescript
// src/lib/editor/History.ts
class HistoryManager {
  private undoStack: HistoryEntry[]
  private redoStack: HistoryEntry[]
  
  // Batch drag updates into one transaction
  beginTransaction(): void
  commitTransaction(): void
  
  undo(): void
  redo(): void
}

interface HistoryEntry {
  type: 'add' | 'update' | 'delete'
  before: Shape[] | null
  after: Shape[] | null
}
```

**Integration:** Wrap store operations in transactions:
```typescript
// Drag example
onPointerDown => history.beginTransaction()
onPointerMove => updateShape() // no history
onPointerUp => history.commitTransaction()
```

**Test:**
- Create shape → undo → shape disappears
- Move shape → undo → returns to original position
- 20 operations → undo all → returns to initial state

---

## Phase 9: Export (PRD FR9 & section 12.2)

### 9.1 PNG Export

```typescript
// src/lib/io/PngExport.ts
async function exportPageToPng(page: Page): Promise<Blob> {
  const canvas = document.createElement('canvas')
  canvas.width = page.image.width
  canvas.height = page.image.height
  const ctx = canvas.getContext('2d')
  
  // 1. Draw base image at native resolution
  const img = await loadImage(page.image.src)
  ctx.drawImage(img, 0, 0)
  
  // 2. Draw annotations if visible
  if (page.annotationsVisible) {
    page.shapes.forEach(shape => {
      renderShapeToCanvas(ctx, shape)
    })
  }
  
  return canvas.toBlob()
}
```

**Test:**
- Export matches editor visually
- PNG at native image resolution
- Clean export when annotations OFF
- Shapes outside image bounds clipped

### 9.2 JSON Export/Import

```typescript
// src/lib/io/JsonIO.ts
async function exportDocument(store: BanannotateStore): Promise<string> {
  const state = store.getSnapshot()

  // Convert blob URLs to data URLs for portability
  const serializedPages = await Promise.all(
    state.pages.map(async (page) => {
      if (!page.image) return page

      const dataUrl = await imageAssetToDataUrl(page.image)
      return {
        ...page,
        image: {
          ...page.image,
          src: dataUrl,
          originalFile: undefined  // Don't serialize File object
        }
      }
    })
  )

  const serializedDoc = {
    ...state,
    pages: serializedPages
  }

  return JSON.stringify(serializedDoc, null, 2)
}

async function importDocument(json: string, store: BanannotateStore): Promise<void> {
  const doc = JSON.parse(json)

  // Validate schema version
  if (doc.version !== 1) {
    throw new Error(`Unsupported document version: ${doc.version}`)
  }

  // Convert data URLs back to blob URLs
  const pages = await Promise.all(
    doc.pages.map(async (page: Page) => {
      if (!page.image) return page

      // Convert data URL to blob for runtime efficiency
      const blob = await dataUrlToBlob(page.image.src)
      const blobUrl = URL.createObjectURL(blob)

      return {
        ...page,
        image: {
          ...page.image,
          src: blobUrl
        }
      }
    })
  )

  // Load into store
  store.loadDocument({
    ...doc,
    pages
  })
}

// Helper: convert data URL to Blob
async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  const response = await fetch(dataUrl)
  return response.blob()
}
```

**Implementation notes:**
- Export converts blob URLs → data URLs (portable, self-contained JSON)
- Import converts data URLs → blob URLs (efficient runtime memory)
- Validate schema version on import
- Clean up old blob URLs before loading new document

**Test:**
- Export → Import → Round-trip preserves all data
- Geometry, colors, text content identical
- All pages restored
- annotationsVisible state preserved
- Images render correctly after import

---

## Phase 10: UI Polish

### 10.1 Toolbar Component

```typescript
function Toolbar() {
  return (
    <div className="toolbar">
      <ToolButton tool="select" shortcut="V" icon="cursor" />
      <ToolButton tool="circle" shortcut="C" icon="circle" />
      <ToolButton tool="arrow" shortcut="A" icon="arrow" />
      <ToolButton tool="text" shortcut="T" icon="text" />
      
      <ColorPicker />
      
      <button onClick={undo}>Undo</button>
      <button onClick={redo}>Redo</button>
      <button onClick={fitToScreen}>Fit</button>
      
      <ExportMenu />
    </div>
  )
}
```

### 10.2 Color Picker & Style State

```typescript
// src/lib/editor/StyleState.ts
interface StyleState {
  currentColor: string
  currentStrokeWidth: number
}

const DEFAULT_STYLE: StyleState = {
  currentColor: '#ff0000',  // high-contrast red
  currentStrokeWidth: 4
}

// Preset color palette (minimal)
const COLOR_PALETTE = [
  '#ff0000', // red (default)
  '#00ff00', // green
  '#0000ff', // blue
  '#ffff00', // yellow
  '#ff00ff', // magenta
  '#000000', // black
  '#ffffff', // white
]

// Color picker component
function ColorPicker({ currentColor, onChange }: { currentColor: string, onChange: (color: string) => void }) {
  return (
    <div className="color-picker">
      {COLOR_PALETTE.map(color => (
        <button
          key={color}
          className={color === currentColor ? 'active' : ''}
          style={{ backgroundColor: color }}
          onClick={() => onChange(color)}
        />
      ))}
    </div>
  )
}
```

**Behavior:**
- Current color applies to new shapes created
- Changing color while shape(s) selected updates their color immediately
- Color state persists in editor (not per-tool)

**Test:**
- Create circle → change color → create another circle with new color
- Select shape → change color → shape updates
- Multi-select → change color → all shapes update

### 10.3 Keyboard Shortcuts (PRD section 6.2)

```typescript
// src/lib/editor/Shortcuts.ts
const shortcuts = {
  'v': () => setTool('select'),
  'c': () => setTool('circle'),
  'a': () => setTool('arrow'),
  't': () => setTool('text'),
  'Escape': () => setTool('select'),
  'Delete': () => deleteSelection(),
  'Backspace': () => deleteSelection(),
  'cmd+z': () => undo(),
  'ctrl+z': () => undo(),
  'cmd+shift+z': () => redo(),
  'ctrl+y': () => redo(),
}

// Disable when editing text
if (!isEditingText) {
  handleShortcut(e.key)
}
```

**Test:**
- All shortcuts work
- Shortcuts disabled while editing text
- Esc returns to select tool
- Both Mac (cmd) and Windows/Linux (ctrl) modifiers work

### 10.4 Error Handling & User Feedback

```typescript
// src/lib/editor/ErrorHandler.ts

interface ErrorMessage {
  id: string
  type: 'error' | 'warning' | 'info'
  message: string
  timestamp: number
}

class ErrorHandler {
  private messages: ErrorMessage[] = []
  private listeners = new Set<() => void>()

  showError(message: string) {
    this.addMessage({ type: 'error', message })
  }

  showWarning(message: string) {
    this.addMessage({ type: 'warning', message })
  }

  private addMessage(msg: Omit<ErrorMessage, 'id' | 'timestamp'>) {
    const error: ErrorMessage = {
      ...msg,
      id: generateId(),
      timestamp: Date.now()
    }

    this.messages.push(error)
    this.notify()

    // Auto-dismiss after 5 seconds
    setTimeout(() => this.dismiss(error.id), 5000)
  }

  dismiss(id: string) {
    this.messages = this.messages.filter(m => m.id !== id)
    this.notify()
  }
}

// Error toast UI component
function ErrorToast({ handler }: { handler: ErrorHandler }) {
  const messages = useErrors(handler)

  return (
    <div className="error-toast-container">
      {messages.map(msg => (
        <div key={msg.id} className={`toast toast-${msg.type}`}>
          {msg.message}
          <button onClick={() => handler.dismiss(msg.id)}>×</button>
        </div>
      ))}
    </div>
  )
}
```

**Error scenarios to handle:**
- Invalid image upload (unsupported format, too large, corrupted)
- JSON import failure (invalid format, version mismatch)
- Storage quota exceeded during export
- Undo/redo stack corruption
- Shape creation failure (e.g., invalid coordinates)

**Test:**
- Upload invalid file → user-friendly error message
- Import malformed JSON → error with recovery option
- All errors dismiss after 5 seconds or on click

### 10.5 Accessibility (PRD section 15)

```typescript
// Accessible toolbar
function Toolbar() {
  return (
    <div className="toolbar" role="toolbar" aria-label="Annotation tools">
      <button
        aria-label="Select tool (V)"
        aria-pressed={currentTool === 'select'}
        onClick={() => setTool('select')}
      >
        Select
      </button>
      {/* ... other tools ... */}
    </div>
  )
}

// Canvas accessibility
function AnnotationCanvas() {
  return (
    <div
      role="img"
      aria-label={`Annotation canvas: ${page.image ? 'Image loaded' : 'No image'}, ${page.shapes.length} annotations`}
      tabIndex={0}
      onKeyDown={handleKeyboard}
    >
      {/* ... canvas content ... */}
    </div>
  )
}

// Keyboard-only navigation (optional for v1, recommended for v1.1)
function useKeyboardNavigation() {
  // Tab: cycle through shapes
  // Arrow keys: move selected shape (when not editing text)
  // Enter: edit text shape / toggle shape properties
  // Space: pan mode
}
```

**Accessibility features:**
- All toolbar buttons have `aria-label` with keyboard shortcuts
- Active tool indicated with `aria-pressed`
- Canvas has descriptive `aria-label`
- Keyboard shortcuts don't conflict with screen readers
- Focus indicators visible on all interactive elements
- High contrast mode support (test with system dark mode)

**Test:**
- Tab navigation through toolbar works
- Screen reader announces tool changes
- Keyboard shortcuts accessible without mouse
- Focus visible on all interactive elements

---

## Phase 11: Testing & Refinement

### 11.1 Integration Tests

Test scenarios from PRD section 17:
- [ ] Multi-page: upload 3 images, annotate each, navigate between
- [ ] Toggle: hide annotations, export clean PNG
- [ ] Circle: create, resize, recolor, move, delete
- [ ] Arrow: create, adjust endpoints, move body, delete
- [ ] Text: create, edit, move, delete; verify shortcuts disabled
- [ ] Undo/Redo: 10 mixed operations, undo all, redo all
- [ ] Export PNG: verify pixel-perfect at native resolution
- [ ] JSON round-trip: export → import → verify identical
- [ ] Camera: zoom, pan, fit-to-screen smooth at 60fps

### 11.2 Performance Validation (PRD section 14)

- [ ] 200 shapes on page: smooth interaction at 60fps
- [ ] 5MB image: loads in <1s
- [ ] Export 4K image: completes in <3s

---

## Success Criteria

Matching PRD section 7:
- [ ] Import → first annotation: < 15 seconds
- [ ] Export completion rate: > 60% of sessions
- [ ] Smooth 60fps interaction during drag
- [ ] Annotation toggle used in > 25% of multi-page sessions

---

## File Structure Summary

```
banannotate/
├── src/
│   ├── lib/
│   │   ├── store/
│   │   │   ├── types.ts
│   │   │   └── Store.ts
│   │   ├── shapes/
│   │   │   ├── CircleUtil.ts
│   │   │   ├── ArrowUtil.ts
│   │   │   └── TextUtil.ts
│   │   ├── tools/
│   │   │   ├── BaseTool.ts
│   │   │   ├── SelectTool.ts
│   │   │   ├── CircleTool.ts
│   │   │   ├── ArrowTool.ts
│   │   │   └── TextTool.ts
│   │   ├── editor/
│   │   │   ├── Editor.ts
│   │   │   ├── History.ts
│   │   │   └── Shortcuts.ts
│   │   ├── renderer/
│   │   │   └── SvgRenderer.tsx
│   │   └── io/
│   │       ├── ImageImport.ts
│   │       ├── PngExport.ts
│   │       └── JsonIO.ts
│   ├── components/
│   │   ├── Toolbar.tsx
│   │   ├── PageNavigation.tsx
│   │   ├── AnnotationToggle.tsx
│   │   └── ExportMenu.tsx
│   ├── App.tsx
│   └── main.tsx
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```


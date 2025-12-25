# tldraw-Lite Image Annotation Canvas — PRD + Technical Design Specs

## 1) Executive Summary

Build a minimal, fast, embeddable, web-based image annotation tool inspired by **tldraw**’s “editor on a canvas” interaction model, but with a deliberately tiny feature set:

- **Circles** (perfect circles, resizable, colorable)
- **Arrows** (straight arrows; endpoints adjustable / reorientable; colorable)
- **Text** (place, edit, move)
- **Image upload/import** (base layer for annotation)
- Plus the essentials: **select/move/resize**, **undo/redo**, **zoom/pan**, **export**

Primary use: users drop in images and quickly mark issues (circle + arrow + text) for review workflows (design feedback, QA, support tickets).

### Explicit functional difference from tldraw: “paged image canvases”
Unlike tldraw’s fully open/infinite canvas, this product is **page-based**:

- A user uploads **one image per page** (like slides in a deck).
- Each page has its own annotation layer.
- The camera can zoom/pan beyond the image bounds (so it still “feels open”), **but**:
  - There is never more than one image on a page.
  - Annotations are logically scoped to the current page.
- This enables a simple per-page toggle: **Annotations On / Off**.

---

## 2) Reference Product: tldraw (Explicit)

We are building a “tldraw-lite” experience: a small, opinionated editor component suitable for embedding into other products, borrowing the same high-level separation of concerns that makes tldraw ergonomic (store + tools + shape utilities + renderer + persistence).

**Important:** This is not a general whiteboard. We intentionally do **not** implement the full breadth of features typical of tldraw-style editors—and we are intentionally **page-based with a single image per page**.

---

## 3) Goals and Non-Goals

### 3.1 Goals
- **Frictionless annotation:** import → annotate → export/share quickly.
- **Predictable interactions:** select, drag, resize, edit text; consistent shortcuts.
- **Accurate export:** PNG flattening with correct alignment to the original image resolution.
- **Round-trip edits:** JSON save/load for re-editing the same annotations later.
- **Embeddable component:** easy to integrate in a React web app.
- **Page-based workflow:** multiple images in one “document” with per-page annotation visibility.

### 3.2 Non-Goals (v1)
- No freehand drawing, no shapes beyond circles, no stickers, no frames.
- No collaboration / real-time multi-user sync.
- No complex vector editing (snapping grids, align/distribute, boolean ops).
- No heavy style controls (gradients, multiple fills, rich typography).
- No layer panel or complex grouping (optional for later).
- No multi-image collage on a single page.

---

## 4) Users & Core Use Cases

### 4.1 Target Users
- Designers and PMs giving visual feedback
- QA / support teams reporting issues
- Reviewers annotating screenshots or mockups

### 4.2 Core Use Cases
1. **Single issue (one image):** circle area → arrow pointing → text description → export.
2. **Multiple images (“deck”):** upload several screenshots; annotate each page; export each.
3. **Presentation/review mode:** toggle annotations off to see the clean image; toggle on to review feedback.
4. **Precise pointing:** arrow endpoints point at exact spot; circle resizes precisely.
5. **Export/share:** download annotated PNG(s) for a ticket, email, or PR review.

---

## 5) Product Requirements (Functional)

### FR1 — Page-based Image Import (One image per page)
**User story:** As a user, I can upload images and treat each image as a separate “page/canvas” in a document.

**Requirements**
- Drag-and-drop and file picker; accept PNG/JPG/WebP at minimum.
- Uploading an image can:
  - Create a new page, or
  - Replace the current page’s image (with warning).
- Each page has **exactly one base image**.
- Base image is locked; not selectable by default.
- Basic page navigation:
  - Minimum: Previous / Next page
  - Recommended: page thumbnail strip (v1 if feasible)

**Acceptance Criteria**
- Typical 2–5MB image loads in <1s on a modern laptop.
- Image is centered and fits viewport while preserving aspect ratio.
- Switching pages restores page-specific camera (optional) and annotations.

---

### FR2 — Per-page “Annotations On / Off”
**User story:** As a user, I can hide/show annotations for the current image to compare clean vs marked up.

**Requirements**
- Toggle button: **Annotations: On / Off** (per page).
- When off:
  - Shapes are not rendered and not selectable.
  - Export options clearly indicate whether export includes annotations.
- State is stored per page and persisted in JSON.

**Acceptance Criteria**
- Toggling off removes all annotation visuals within 50ms on typical documents.
- While off, clicking does not select shapes and no shape handles appear.

---

### FR3 — Circles (Resizable + Color)
**Requirements**
- Tool: Circle  
- Click-drag to create a **perfect circle** (not ellipse).
- Resize via handles; move by dragging.
- Color picker applies to circle stroke; optional stroke width (can be fixed in MVP).

**Acceptance Criteria**
- Circle remains circular at all times.
- Color changes apply immediately to selected circle and persist in export.

---

### FR4 — Arrows (Reorientable)
**Requirements**
- Tool: Arrow  
- Click-drag creates an arrow from start → end.
- Selecting arrow shows endpoint handles; drag endpoints to adjust direction/position.
- Move arrow by dragging its body (translates both endpoints).
- Style: color (and optional stroke width).

**Acceptance Criteria**
- Dragging endpoints updates arrowhead direction and geometry reliably.
- Arrow remains stable under zoom/pan (no drift or scaling bugs).

---

### FR5 — Text (Add + Edit + Move)
**Requirements**
- Tool: Text  
- Click to place a text item; type immediately.
- Double-click to edit; click outside commits.
- Drag to reposition.
- Optional: text color and size (small/medium/large). Keep minimal.

**Acceptance Criteria**
- Tool shortcuts do not trigger while user is typing.
- Text exports crisply and stays readable at common zoom levels.

---

### FR6 — Select / Move / Delete
**Requirements**
- Default tool: Select
- Click to select; drag to move.
- Delete/backspace removes selection.
- Multi-select is optional (can be v1.1).

**Acceptance Criteria**
- Selection is unambiguous and consistent across shapes.

---

### FR7 — Zoom / Pan (Camera)
**Requirements**
- Trackpad pinch or ctrl/cmd + wheel zoom.
- Spacebar + drag pan (or middle mouse).
- Fit-to-screen button.

**Acceptance Criteria**
- Interactions remain smooth at 60fps for typical annotation loads.

---

### FR8 — Undo / Redo
**Requirements**
- Cmd/Ctrl+Z undo
- Cmd/Ctrl+Shift+Z (or Ctrl+Y) redo
- Covers: create/delete/move/resize/recolor/text edits.
- Page changes are **not** in undo stack (recommended; keep simple), unless explicitly needed.

**Acceptance Criteria**
- After 20 sequential edits, user can undo back to initial state without corruption.

---

### FR9 — Export
**Requirements**
- Export **flattened PNG** for the current page:
  - Option A: always includes annotations (default)
  - Option B: export “Clean image” when annotations are toggled off
- Export **JSON** for the full document (all pages).

**Recommended (v1.1)**
- Export all pages as a ZIP (clean + annotated variants).

**Acceptance Criteria**
- PNG output visually matches the editor composition.
- JSON re-load reproduces identical geometry, styling, and per-page annotation visibility.

---

## 6) UX Spec (Minimal)

### 6.1 Layout
- Center viewport with image base layer.
- Toolbar: **Select / Circle / Arrow / Text / Color / Undo / Redo / Zoom**
- Page controls: **Prev / Next** and “Add page” (upload image).
- Toggle: **Annotations On/Off** (per page).
- Optional inspector: shows context settings for selected object.

### 6.2 Keyboard Shortcuts
- **V** select, **C** circle, **A** arrow, **T** text
- **Esc** return to select
- **Delete/Backspace** delete selected object
- **Cmd/Ctrl+Z** undo, **Cmd/Ctrl+Shift+Z** redo
- Optional: **Left/Right arrow** to move pages (only when not editing text)

### 6.3 Interaction Rules (Quick Notes)
- While editing text, disable tool shortcuts and page hotkeys.
- Click empty space clears selection.
- Keep a high-contrast default color (e.g., red).

---

## 7) Success Metrics
- Median time from import → first annotation: **< 15 seconds**.
- Export completion rate: **> 60%** of sessions that import at least one image.
- Smoothness: typical sessions maintain **60fps** while dragging shapes.
- Qualitative: “instant”, “doesn’t get in the way”.
- Annotation toggle usage: meaningful adoption (e.g., >25% of multi-page sessions).

---

## 8) Open Questions (Defaults if undecided)
- Circles: outline-only vs fill? **Default:** outline-only.
- Stroke width: fixed vs adjustable? **Default:** fixed in MVP, add later if needed.
- Export scale: original image resolution vs viewport? **Default:** original image resolution.
- Persistence: local-only vs share links? **Default:** local-only export + JSON.
- Page management: allow reorder/delete in v1? **Default:** delete yes, reorder v1.1.

---

# Technical Design Specs

## 9) Architecture Overview (tldraw-inspired)

The core idea: separate **input handling (tools)** from **document state (store)** from **shape logic (utils)** from **rendering** and **IO/persistence**.

```text
 ┌─────────────────────────────────────────────────────────────────────┐
 │                              UI Layer                               │
 │ ┌──────────────┐ ┌───────────────┐ ┌──────────────────────┐       │
 │ │ Toolbar      │ │ Page Strip /  │ │ Canvas Viewport      │       │
 │ │ (tools,      │ │ Prev/Next     │ │ (DOM + pointer/keys) │       │
 │ │ undo/redo)   │ │ + Upload      │ └───────────┬──────────┘       │
 │ └──────┬───────┘ └──────┬────────┘             │                  │
 │        │ UI intents      │ page nav            │ pointer/keys      │
 └────────┼─────────────────┼─────────────────────┼───────────────────┘
          v                 v                     v
 ┌─────────────────────────────────────────────────────────────────────┐
 │                      Editor Controller (Core)                       │
 │                                                                     │
 │  ┌──────────────────────┐      ┌─────────────────────────────────┐ │
 │  │ Tool State Machine    │      │ Selection/Hit Testing           │ │
 │  │ (select/circle/arrow/ │      │ (who's under cursor?)           │ │
 │  │  text + sub-states)   │      └──────────────┬──────────────────┘ │
 │  └───────────┬──────────┘                     │                    │
 │              │ issues commands                 │ uses shape utils   │
 │              v                                 v                    │
 │  ┌───────────────────────────────────────────────────────────────┐  │
 │  │ Store / Document Model                                         │  │
 │  │  - pages[]                                                     │  │
 │  │     - image asset (src, w, h)                                  │  │
 │  │     - shapes: Circle | Arrow | Text                            │  │
 │  │     - annotationsVisible: boolean                              │  │
 │  │     - (optional) camera per page                               │  │
 │  │  - activePageId                                                │  │
 │  │  - selection                                                   │  │
 │  │  - history (undo/redo transactions)                            │  │
 │  └───────────────────────────┬───────────────────────────────────┘  │
 └──────────────────────────────┼──────────────────────────────────────┘
                                 │ reactive updates
                                 v
 ┌─────────────────────────────────────────────────────────────────────┐
 │                         Rendering Layer                             │
 │  ┌──────────────────────────────┐   ┌─────────────────────────────┐ │
 │  │ Shape Utilities Registry      │   │ Renderer                    │ │
 │  │  CircleUtil / ArrowUtil /     │   │ (SVG/Canvas/Hybrid)         │ │
 │  │  TextUtil                     │   │ - render base image         │ │
 │  │                               │   │ - render shapes if visible  │ │
 │  │  + handle logic + hit tests   │   │ - apply camera transform    │ │
 │  └──────────────┬───────────────┘   └──────────────┬──────────────┘ │
 │                 └───────────────────────────────────┘                │
 └─────────────────────────────────────────────────────────────────────┘
                                 │
                                 v
 ┌─────────────────────────────────────────────────────────────────────┐
 │                         IO / Persistence                            │
 │  ┌──────────────────────────────┐   ┌─────────────────────────────┐ │
 │  │ Import                       │   │ Export                      │ │
 │  │ - upload image → new page    │   │ - PNG flatten per page       │ │
 │  │ - replace page image         │   │ - JSON save/load (all pages) │ │
 │  └──────────────────────────────┘   └─────────────────────────────┘ │
 └─────────────────────────────────────────────────────────────────────┘
```

---

## 10) Document Model & Coordinate System

### 10.1 Document schema (JSON)
Store everything in **image-space coordinates** (native pixel grid of each page’s image). This makes export deterministic.

```json
{
  "version": 1,
  "activePageId": "p1",
  "pages": [
    {
      "id": "p1",
      "image": { "src": "data-url-or-blob-ref", "width": 1920, "height": 1080 },
      "annotationsVisible": true,
      "camera": { "x": 0, "y": 0, "z": 1 },
      "shapes": [
        { "id": "o1", "type": "circle", "cx": 400, "cy": 300, "r": 80, "color": "#ff0000", "strokeWidth": 4 },
        { "id": "o2", "type": "arrow", "x1": 500, "y1": 200, "x2": 420, "y2": 280, "color": "#ff0000", "strokeWidth": 4 },
        { "id": "o3", "type": "text",  "x": 520, "y": 180, "content": "Button misaligned", "color": "#ff0000", "fontSize": 18 }
      ]
    }
  ]
}
```

### 10.2 Page boundaries & “open canvas” feel
- The **base image** defines a natural reference frame (0..width, 0..height).
- The camera can pan/zoom beyond those bounds, and shapes can be placed outside the image.
- Export can choose whether to clip shapes to image bounds (default: **clip to image** for PNG export, unless “include outside” is added later).

### 10.3 One-image-per-page invariant
The store must enforce:
- `page.image` is either `null` (empty page) or a single image object.
- No second image can be added as a shape or asset on the same page.

---

## 11) Core Editor Modules

### 11.1 Store
Responsibilities:
- Holds the document state.
- Provides immutable-ish update methods (or transactional updates).
- Records history entries for undo/redo.

Recommended store operations (commands):
- `addPage(image)`
- `deletePage(pageId)`
- `setActivePage(pageId)`
- `replacePageImage(pageId, image)`
- `setAnnotationsVisible(pageId, bool)`
- `addShape(pageId, shape)`
- `updateShape(pageId, shapeId, patch)`
- `deleteShape(pageId, shapeId)`
- `setSelection(shapeIds)`
- `setCamera(pageId or global, camera)`

### 11.2 Tool State Machine
Minimal tools + sub-states:
- `select.idle`, `select.dragging`
- `circle.creating`, `circle.resizing`
- `arrow.creating`, `arrow.dragEndpoint`, `arrow.dragging`
- `text.placing`, `text.editing`, `text.dragging`

Rules:
- If `annotationsVisible=false` on active page:
  - Force tool to `select` but disable hit testing & selection.
  - Or allow tool switching but prevent shape creation (recommended to keep consistent).

### 11.3 Shape Utilities
Per shape:
- `render(shape, ctx)`
- `bounds(shape)`
- `hitTest(shape, point)`
- `handles(shape)` (circle radius handle; arrow endpoint handles; text bounding box)
- `applyHandleDrag(shape, handleId, delta)`

---

## 12) Rendering Choice (Recommended)

### 12.1 Recommendation: SVG overlay on top of the base image
- Base image: `<img>` sized to viewport.
- Annotations: `<svg>` overlay with a single `<g>` transformed for camera.
- Shapes render as SVG primitives:
  - Circle: `<circle>`
  - Arrow: `<line>` + `<marker>` arrowhead (or path for consistent head scaling)
  - Text: `<text>`

When annotations are toggled off:
- Hide the `<svg>` overlay entirely (or render nothing).
- Disable pointer-events for overlay.

### 12.2 Export pipeline (PNG)
Goal: export at **native image resolution**.

Per page:
1. Create an offscreen `<canvas>` sized to `image.width x image.height`.
2. Draw base image at (0,0).
3. If `annotationsVisible` OR “export with annotations” option is true:
   - Render shapes into the canvas using the image-space coordinates.
4. Produce PNG via `canvas.toBlob()`.

Notes:
- If shapes can exist outside bounds, clip to canvas rect for default.
- Ensure stroke widths scale appropriately (use stored strokeWidth in image-space).

---

## 13) History (Undo/Redo)

### 13.1 Approach
Start simple:
- Snapshot the page’s `shapes` array + selection per transaction, OR use patches.
- Batch pointer-drag updates into one transaction:
  - Begin drag → record snapshot
  - During drag → update without pushing new history
  - End drag → commit transaction

### 13.2 What is undoable
Undo/redo should cover:
- Shape creation/deletion
- Move/resize/endpoint drags
- Color changes
- Text content edits

Keep non-undoable in v1:
- Page navigation (recommended)
- Camera movement (optional: undoable later)

---

## 14) Performance & Limits

Target:
- Smooth interaction at 60fps for up to ~200 shapes per page.
- For very large images (8k), consider downscaled preview but keep image-space coords.

Safeguards:
- Limit max image dimension (e.g., 8192px) or warn.
- Use requestAnimationFrame for drag rendering; throttle history writes.

---

## 15) Accessibility & Input
- Keyboard shortcuts for tools.
- Ensure focus management for text editing.
- Provide accessible labels for toolbar, toggle, and page navigation.

---

## 16) Milestones

### MVP (v1)
- Page-based document: upload image → new page; prev/next navigation
- Per-page toggle: annotations on/off
- Circle / Arrow / Text tools
- Select/move/resize + delete
- Undo/redo
- Zoom/pan
- Export PNG (per page) + export JSON (all pages)

### v1.1 (nice-to-have)
- Thumbnail page strip with reorder and delete
- Export all pages as ZIP (annotated + clean)
- Clipboard paste image
- Text background/outline for contrast
- Multi-select

---

## 17) Test Plan (High-level)

- Import:
  - multi-page creation (N images) and switching
  - replace image with warning
- Annotation toggle:
  - hides shapes, prevents selection, export clean
- Tools:
  - create/move/resize circle
  - create/adjust arrow endpoints, move arrow
  - create/edit/move text, keyboard safety while editing
- Export:
  - pixel-aligned export at native image resolution
  - JSON round-trip for multiple pages
- Undo/redo:
  - drag batching works; undo returns to exact prior state

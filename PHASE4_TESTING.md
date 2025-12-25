# Phase 4 Testing Guide - Rendering Layer

## Quick Start

### 1. Start the Dev Server

```bash
npm run dev
```

Open http://localhost:5173 in your browser.

---

## Visual Testing Checklist

### ✅ Image Rendering

- [ ] **Upload an image** → Image appears centered in the canvas
- [ ] **Image aspect ratio** → Image maintains correct proportions (not stretched)
- [ ] **Image sizing** → Image fits within viewport (not cut off)
- [ ] **Multiple images** → Each page shows its own image correctly
- [ ] **Switch pages** → Image changes when navigating between pages

### ✅ Shape Rendering

- [ ] **Add Circle** → Circle appears on the image (red circle by default)
- [ ] **Circle position** → Circle appears at correct location (cx: 100, cy: 100, r: 50)
- [ ] **Circle appearance** → Circle is a perfect circle (not ellipse)
- [ ] **Circle color** → Circle stroke is red (#ff0000)
- [ ] **Multiple circles** → Multiple circles render correctly
- [ ] **Switch pages** → Circles only appear on the page they were added to

### ✅ Selection Rendering

- [ ] **Select shape** → Blue dashed selection box appears around circle
- [ ] **Selection box** → Box surrounds the circle correctly
- [ ] **Handle visible** → White handle with blue stroke appears on right side of circle
- [ ] **Multi-select** → Select multiple shapes → Combined bounding box appears
- [ ] **Deselect** → Click shape again → Selection box disappears

### ✅ Annotation Toggle

- [ ] **Toggle OFF** → All shapes disappear from canvas
- [ ] **Toggle ON** → Shapes reappear
- [ ] **Per-page toggle** → Toggle state is independent per page
- [ ] **Selection hidden** → When annotations OFF, selection boxes also hidden

### ✅ Coordinate System

- [ ] **Shape position** → Circle at (100, 100) appears at correct position relative to image
- [ ] **Image-space** → Shapes use image pixel coordinates (not screen pixels)
- [ ] **Scaling** → Shapes scale correctly when image is scaled to fit viewport

---

## What Should Work Now

### ✅ Fully Functional

1. **Image Display**
   - Images load and display correctly
   - Aspect ratio preserved
   - Centered in viewport

2. **Shape Rendering**
   - Circles render as perfect circles
   - Shapes positioned correctly relative to image
   - Multiple shapes render simultaneously

3. **Selection Visualization**
   - Selection boxes appear around selected shapes
   - Handles visible for single selection
   - Multi-select shows combined bounds

4. **Annotation Toggle**
   - Toggle hides/shows all shapes
   - State persists per page

---

## What Won't Work Yet (Phase 5+)

### ❌ Not Yet Implemented

1. **Interactive Editing**
   - ❌ Can't click shapes on canvas to select them (only via list)
   - ❌ Can't drag shapes to move them
   - ❌ Can't drag handles to resize
   - ❌ Can't create shapes by clicking on canvas

2. **Camera Controls**
   - ❌ Can't zoom (Ctrl+wheel)
   - ❌ Can't pan (Spacebar+drag)
   - ❌ No fit-to-screen button

3. **Shape Creation Tools**
   - ❌ Can't create circles by clicking on canvas
   - ❌ Can't create arrows
   - ❌ Can't create text on canvas

4. **Visual Feedback**
   - ❌ No hover effects on shapes
   - ❌ No visual feedback when dragging (when implemented)

---

## Testing Scenarios

### Scenario 1: Basic Rendering

1. Upload a PNG image (e.g., 1920x1080 screenshot)
2. Click "Add Circle"
3. **Expected**: Red circle appears on the image at position (100, 100) with radius 50
4. Click the circle in the shape list to select it
5. **Expected**: Blue dashed box appears around circle, handle visible on right side

### Scenario 2: Multiple Shapes

1. Upload image
2. Add 3 circles
3. **Expected**: All 3 circles visible on image
4. Select all 3 (click each in list)
5. **Expected**: Combined bounding box surrounds all circles

### Scenario 3: Annotation Toggle

1. Upload image, add 2 circles
2. Toggle annotations OFF
3. **Expected**: Canvas shows only image, no circles
4. Toggle annotations ON
5. **Expected**: Circles reappear

### Scenario 4: Multi-Page

1. Upload 2 different images
2. Add circle to page 1
3. Switch to page 2
4. **Expected**: Page 2 shows its image, no circle
5. Add circle to page 2
6. Switch back to page 1
7. **Expected**: Page 1 shows its image with its circle

### Scenario 5: Coordinate Accuracy

1. Upload a 1000x1000px image
2. Add circle at (500, 500) with radius 100
3. **Expected**: Circle appears at center of image
4. Add circle at (100, 100) with radius 50
5. **Expected**: Circle appears near top-left corner

---

## Visual Verification

### What You Should See

1. **Canvas Area**
   - 800x600px viewport
   - Light gray background (#fafafa)
   - Border around canvas
   - Image centered and scaled to fit

2. **Shapes**
   - Red circles with 4px stroke
   - Perfect circles (not ellipses)
   - Positioned correctly relative to image

3. **Selection**
   - Blue (#1e90ff) dashed selection box
   - White handle with blue stroke
   - Handle positioned at circle's right edge

4. **When Annotations OFF**
   - Only image visible
   - No shapes, no selection boxes
   - Clean image display

---

## Browser DevTools Testing

### 1. Inspect SVG Elements

1. Open DevTools → Elements tab
2. Find `<svg class="annotation-overlay">`
3. Verify:
   - Shapes are inside `<g>` with transform
   - Selection boxes are present when shape selected
   - Handles are present for single selection

### 2. Check Coordinate Transforms

1. Inspect a circle element
2. Verify `cx`, `cy`, `r` attributes match shape data
3. Check parent `<g>` transform attribute
4. Verify scale factors are correct

### 3. Performance Check

1. Add 20+ circles
2. **Expected**: All render smoothly, no lag
3. Select/deselect rapidly
4. **Expected**: Selection updates instantly

---

## Common Issues to Watch For

### ❌ Potential Problems

1. **Shapes not visible**
   - Check if annotations are ON
   - Check browser console for errors
   - Verify image is loaded

2. **Shapes in wrong position**
   - Check coordinate system (image-space vs display-space)
   - Verify camera transform is applied
   - Check scale factors

3. **Selection box not appearing**
   - Verify shape is in selection array
   - Check if annotations are ON
   - Verify selection bounds calculation

4. **Handles not visible**
   - Only shows for single selection (not multi-select)
   - Check if shape has handles (text doesn't in v1)
   - Verify handle positions

---

## Quick Test Script

```bash
# Terminal 1: Start dev server
npm run dev

# Terminal 2: Run tests (verify no regressions)
npm test -- --run
```

Then in browser:
1. Upload image
2. Add circle
3. Select circle
4. Verify visual rendering

---

## Expected Visual Result

When everything works, you should see:

```
┌─────────────────────────────────────┐
│  [Page Navigation] [Annotation Toggle] │
├─────────────────────────────────────┤
│                                     │
│         ┌─────────────┐             │
│         │             │             │
│         │   Image     │             │
│         │    (○)      │  ← Circle   │
│         │             │             │
│         └─────────────┘             │
│         ╔═══════════╗  ← Selection │
│         ║           ║    box       │
│         ║    (●)     ║  ← Handle   │
│         ║           ║              │
│         ╚═══════════╝              │
│                                     │
└─────────────────────────────────────┘
```

---

## Next Steps After Testing

Once Phase 4 is verified:
- ✅ Shapes render correctly
- ✅ Selection works visually
- ✅ Toggle works

Then proceed to **Phase 5: Tool State Machines** to add:
- Click-to-select on canvas
- Drag-to-move shapes
- Drag handles to resize
- Create shapes by clicking on canvas


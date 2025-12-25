# Phase 2 Testing Guide

## Quick Start

### 1. Start the Dev Server

```bash
npm run dev
```

Open http://localhost:5173 in your browser.

### 2. Run Automated Tests

```bash
npm test
```

This runs all unit tests including Phase 1 and Phase 2 store operations.

---

## Phase 2 Manual Testing Checklist

### ✅ Page Navigation Component

- [ ] **Initial State**: With no pages, navigation shows "No pages" and buttons are disabled
- [ ] **Single Page**: Prev/Next buttons are disabled when only one page exists
- [ ] **Multiple Pages**: 
  - Upload 3 images → See "Page 1 / 3"
  - Click "Next →" → Switches to page 2, shows "Page 2 / 3"
  - Click "← Prev" → Switches back to page 1
  - Prev button disabled on first page
  - Next button disabled on last page
- [ ] **Page Counter**: Always shows correct current page and total
- [ ] **Delete Page**:
  - With 3 pages, delete page 2 → Should switch to page 1 or 3
  - Try to delete last remaining page → Should show alert "Cannot delete the last page"
  - Delete confirmation dialog appears
  - After deletion, page counter updates correctly

### ✅ Image Upload Component

- [ ] **Drag and Drop**:
  - Drag image file over drop zone → Border changes color (blue highlight)
  - Drop image → Creates new page immediately
  - Drop multiple images → Creates multiple pages
  - Drag non-image file → No error, just doesn't create page (or shows error)
- [ ] **File Picker**:
  - Click drop zone → File picker opens
  - Select single PNG image → Creates one page
  - Select multiple images → Creates multiple pages
  - Select same file twice → Should work (input resets)
- [ ] **File Types**:
  - Upload PNG → Works
  - Upload JPG → Works
  - Upload WebP → Works
  - Try to upload .txt file → Shows error message
- [ ] **Error Handling**:
  - Upload file >50MB → Shows error "Image file too large (max 50MB)"
  - Upload image >8192px → Shows error "Image too large (max 8192px per side)"
  - Error message displays in red box below upload area
  - Error clears on next successful upload
- [ ] **Loading State**:
  - During upload, shows "Uploading..." message
  - Upload button/area is disabled during upload
  - Multiple files upload sequentially
- [ ] **Visual Feedback**:
  - Drop zone highlights when dragging over
  - Returns to normal when drag leaves
  - Clear instructions visible ("Drop images here or click to browse")

### ✅ Annotation Toggle Component

- [ ] **Toggle State**:
  - Default state: "Annotations: ON" (green button)
  - Click toggle → Changes to "Annotations: OFF" (gray button)
  - Click again → Changes back to "Annotations: ON"
- [ ] **Per-Page State**:
  - Page 1: Toggle ON
  - Switch to Page 2: Toggle should be ON (default)
  - Toggle Page 2 to OFF
  - Switch back to Page 1: Still ON
  - Switch to Page 2: Still OFF
  - **Each page maintains independent toggle state**
- [ ] **Shape Interaction Prevention**:
  - Toggle annotations OFF
  - Try to click "Add Circle" → Button disabled or shows alert
  - Try to click shape in list → Nothing happens (no selection)
  - Shape list shows message: "Annotations are hidden. Turn them on to see and interact with shapes."
  - Toggle back ON → Can add and select shapes again
- [ ] **Visual Feedback**:
  - Button color changes (green = ON, gray = OFF)
  - Tooltip on hover shows current state
  - Shape list visibility respects toggle

### ✅ Integration Tests

- [ ] **Multi-Page Workflow**:
  1. Upload 3 different images
  2. Add 2 circles to page 1
  3. Switch to page 2
  4. Add 1 circle to page 2
  5. Switch to page 3
  6. Add 3 circles to page 3
  7. Navigate back through pages → Each page shows correct shapes
  8. Delete page 2 → Should switch to page 1 or 3, shapes preserved on remaining pages

- [ ] **Annotation Toggle Workflow**:
  1. Upload image, add 3 circles
  2. Toggle annotations OFF → Shapes list hidden, "Add Circle" disabled
  3. Switch to another page → Toggle is ON (default)
  4. Add shapes on page 2
  5. Switch back to page 1 → Toggle still OFF, shapes still hidden
  6. Toggle ON → Shapes list appears, can interact again

- [ ] **Delete Page with Shapes**:
  1. Upload 2 images
  2. Add shapes to both pages
  3. Delete page 1 → Shapes on page 1 are removed
  4. Page 2 shapes remain intact
  5. Active page switches correctly

---

## Automated Tests

### Run All Tests

```bash
npm test
```

### Run Tests in Watch Mode

```bash
npm test -- --watch
```

### Run Tests with UI

```bash
npm test:ui
```

### Current Test Coverage

The existing unit tests (`Store.test.ts`) already cover:
- ✅ `addPage()` - Adding pages
- ✅ `deletePage()` - Deleting pages (including edge cases)
- ✅ `setActivePage()` - Switching pages
- ✅ `setAnnotationsVisible()` - Toggle functionality
- ✅ `nextPage()` and `prevPage()` - Navigation (if tests were added)

**Note**: You may want to add specific tests for `nextPage()` and `prevPage()` if they're not already covered.

---

## Browser DevTools Verification

### 1. React DevTools
- Open React DevTools
- Navigate between pages → Store state updates correctly
- Toggle annotations → State updates immediately
- Verify no unnecessary re-renders

### 2. Network Tab
- Upload image → See blob URL created
- Delete page → See blob URL revoked (no memory leak)
- Upload multiple images → Multiple blob URLs created
- Delete pages → All blob URLs properly cleaned up

### 3. Console
- No errors or warnings
- All operations complete successfully
- Error messages are user-friendly (not raw exceptions)

### 4. Performance
- Upload 5 images → Completes in <2 seconds
- Switch pages rapidly → Smooth, no lag
- Toggle annotations → Instant response

---

## Edge Cases to Test

### 1. Empty State
- [ ] Start with no pages → Navigation shows "No pages"
- [ ] All buttons disabled when no pages exist
- [ ] Upload first image → Navigation becomes active

### 2. Single Page
- [ ] Prev/Next buttons disabled
- [ ] Delete button disabled (or shows error)
- [ ] Can still toggle annotations

### 3. Rapid Operations
- [ ] Upload 5 images quickly → All create successfully
- [ ] Switch pages rapidly → No state corruption
- [ ] Toggle annotations while switching pages → State preserved correctly

### 4. Error Recovery
- [ ] Upload invalid file → Error shown
- [ ] Upload valid file after error → Error clears, page created
- [ ] Try to delete last page → Error shown, page not deleted

---

## Expected Results

### ✅ Phase 2 Complete When:

- [ ] All navigation buttons work correctly
- [ ] Drag-and-drop upload works smoothly
- [ ] File picker works for single and multiple files
- [ ] Error messages are clear and helpful
- [ ] Annotation toggle works per-page
- [ ] Shape operations are blocked when annotations are OFF
- [ ] No memory leaks (blob URLs cleaned up)
- [ ] No console errors
- [ ] UI updates immediately on all state changes
- [ ] All edge cases handled gracefully

### ❌ Issues to Watch For:

- Navigation buttons not disabling correctly
- Drag-and-drop not working
- Error messages not showing
- Toggle state not persisting per-page
- Shapes still interactable when annotations OFF
- Memory leaks (blob URLs not revoked)
- State corruption when switching pages rapidly
- UI not updating after state changes

---

## Quick Test Script

```bash
# 1. Start dev server
npm run dev

# 2. In another terminal, run tests
npm test

# 3. Manual testing checklist above
```

---

## Phase 2 Specific Test Scenarios

### Scenario 1: Multi-Page Creation
1. Upload 3 images via drag-drop
2. Verify 3 pages created
3. Navigate through all pages
4. Verify each page shows correct image

### Scenario 2: Per-Page Annotation Toggle
1. Upload 2 images
2. Add shapes to page 1
3. Toggle page 1 annotations OFF
4. Switch to page 2
5. Verify page 2 annotations are ON (default)
6. Add shapes to page 2
7. Switch back to page 1
8. Verify page 1 annotations still OFF, shapes hidden
9. Toggle page 1 ON
10. Verify shapes visible again

### Scenario 3: Page Deletion
1. Upload 3 images
2. Add shapes to each page
3. Delete middle page (page 2)
4. Verify navigation updates (now shows 2 pages)
5. Verify remaining pages keep their shapes
6. Try to delete last page → Should be prevented

### Scenario 4: Error Handling
1. Try to upload .txt file → Error shown
2. Upload valid image → Error clears, page created
3. Try to upload >50MB file → Error shown
4. Upload valid image → Works correctly


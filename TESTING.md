# Testing Guide - Phase 1

## Quick Start: Manual Testing

### 1. Start the Dev Server

```bash
npm install  # First time only
npm run dev
```

Open http://localhost:5173 in your browser.

### 2. Manual Test Checklist

#### ✅ Image Upload & Validation
- [ ] Upload a PNG image → Should create a page
- [ ] Upload a JPG image → Should create a page  
- [ ] Upload a WebP image → Should create a page
- [ ] Upload multiple images at once → Should create multiple pages
- [ ] Try uploading a .txt file → Should show error "Unsupported image format"
- [ ] Upload an image >50MB → Should show error "Image file too large"
- [ ] Upload an image >8192px → Should show error "Image too large"

#### ✅ Page Management
- [ ] Upload 3 images → Should see "Total Pages: 3"
- [ ] Click "Next Page" → Should switch to page 2
- [ ] Click "Previous Page" → Should switch back to page 1
- [ ] Page counter shows "Page X of 3" correctly
- [ ] Each page shows correct image dimensions

#### ✅ Shape Operations
- [ ] Click "Add Circle" → Should add a circle shape
- [ ] Add multiple circles → All should appear in the list
- [ ] Each circle shows correct coordinates (cx, cy, r)

#### ✅ Selection (Multi-Select)
- [ ] Click a shape in the list → Should highlight (blue background)
- [ ] Click another shape → Both should be selected
- [ ] Click a selected shape → Should deselect it
- [ ] "Selected Shapes" counter updates correctly
- [ ] "Delete Selected" button appears when shapes are selected

#### ✅ Delete Operations
- [ ] Select a shape → Click "Delete Selected" → Shape disappears
- [ ] Select multiple shapes → Click "Delete Selected" → All disappear
- [ ] Selection clears after deletion

#### ✅ Annotation Toggle
- [ ] Click "Toggle Annotations" → Button text changes (ON/OFF)
- [ ] Toggle state persists when switching pages
- [ ] Each page has independent toggle state

#### ✅ React Integration (Store Reactivity)
- [ ] Add a shape → "Shapes: X" counter updates immediately
- [ ] Delete a shape → Counter updates immediately
- [ ] Switch pages → UI updates to show new page's shapes
- [ ] All state changes trigger UI updates (no stale data)

#### ✅ Memory Management
- [ ] Upload image → Check browser DevTools → Should see blob URL
- [ ] Delete page → Blob URL should be revoked (check Network tab)
- [ ] No memory leaks after multiple upload/delete cycles

---

## Automated Testing

### Running Unit Tests

```bash
npm test
```

### Test Coverage

The automated tests cover:

1. **Store Operations**
   - Creating empty store
   - Adding/deleting pages
   - Setting active page
   - Adding/updating/deleting shapes
   - Selection management
   - Camera operations

2. **Image Asset Management**
   - File validation (type, size, dimensions)
   - Blob URL creation
   - Data URL conversion
   - Memory cleanup

3. **React Integration**
   - `useStore` hook subscription
   - State updates trigger re-renders
   - Immutability guarantees

---

## Browser DevTools Testing

### 1. Check React DevTools
- Install React DevTools extension
- Verify store state updates in real-time
- Check component re-renders

### 2. Check Network Tab
- Upload image → See blob URL created
- Delete page → See blob URL revoked
- No orphaned blob URLs

### 3. Check Console
- No errors or warnings
- All operations complete successfully

### 4. Performance Testing
- Upload 10 images → Should complete in <2 seconds
- Add 50 shapes → Should remain responsive
- Switch pages rapidly → Should be smooth

---

## Edge Cases to Test

1. **Empty State**
   - Start with no pages → All operations should handle gracefully
   - Try to add shape with no page → Should show alert

2. **Single Page**
   - Try to delete last page → Should show error
   - Should not be able to navigate (no prev/next buttons)

3. **Invalid Operations**
   - Try to set active page to non-existent ID → Should throw error
   - Try to update shape on wrong page → Should throw error
   - Try to select non-existent shape → Should be filtered out

4. **State Persistence**
   - Add shapes → Switch pages → Switch back → Shapes should still be there
   - Toggle annotations → Switch pages → Switch back → Toggle state preserved

---

## Expected Results

### ✅ All Tests Pass When:
- No console errors
- All UI updates are immediate
- No memory leaks (blob URLs cleaned up)
- All error messages are user-friendly
- State is always consistent

### ❌ Issues to Watch For:
- Stale UI (not updating after state change)
- Memory leaks (blob URLs not revoked)
- Errors not caught/handled
- State corruption (shapes on wrong pages)
- Selection not clearing when expected


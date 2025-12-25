# Phase 5 Testing Guide: Tool State Machines

This guide provides instructions for testing the tool state machines implemented in Phase 5.

## Overview

Phase 5 implements four tools with state machines:
- **SelectTool**: Select, move, and resize shapes
- **CircleTool**: Create circles by dragging
- **ArrowTool**: Create arrows by dragging
- **TextTool**: Create and edit text annotations

## Prerequisites

1. Start the dev server: `npm run dev`
2. Upload at least one image using the Image Upload component
3. Ensure annotations are visible (toggle should be ON)

## Testing SelectTool

### Test 1: Select Shape
1. Click the "Select (V)" button in the toolbar (or press `V`)
2. Click on a shape on the canvas
3. **Expected**: Shape is highlighted with selection box and handles

### Test 2: Multi-Select
1. With SelectTool active, click on a shape
2. Hold `Shift` and click on another shape
3. **Expected**: Both shapes are selected
4. Click `Shift` + click on a selected shape
5. **Expected**: Shape is deselected

### Test 3: Move Shape
1. Select a shape
2. Click and drag the shape
3. **Expected**: Shape moves as you drag
4. Release mouse
5. **Expected**: Shape position is updated

### Test 4: Resize Shape (Circle)
1. Select a circle shape
2. Click and drag one of the resize handles (small squares around the circle)
3. **Expected**: Circle radius changes as you drag
4. Release mouse
5. **Expected**: Circle size is updated

### Test 5: Delete Shape
1. Select a shape
2. Press `Delete` or `Backspace`
3. **Expected**: Shape is removed from canvas

### Test 6: Clear Selection
1. Select one or more shapes
2. Click on empty space (not on a shape)
3. **Expected**: Selection is cleared

## Testing CircleTool

### Test 1: Create Circle
1. Click the "Circle (C)" button in the toolbar (or press `C`)
2. Click and drag on the canvas
3. **Expected**: 
   - Circle appears at click point
   - Radius increases as you drag
   - Circle is created when you release
   - Tool automatically switches back to SelectTool

### Test 2: Cancel Circle Creation
1. Activate CircleTool
2. Click and start dragging
3. Press `Escape` before releasing
4. **Expected**: Circle is not created, tool switches to SelectTool

### Test 3: Minimum Size
1. Activate CircleTool
2. Click and drag a very small distance (< 5 pixels)
3. Release mouse
4. **Expected**: Circle is not created (too small)

## Testing ArrowTool

### Test 1: Create Arrow
1. Click the "Arrow (A)" button in the toolbar (or press `A`)
2. Click and drag on the canvas
3. **Expected**:
   - Arrow appears from click point to current mouse position
   - Arrow updates as you drag
   - Arrow is created when you release
   - Tool automatically switches back to SelectTool

### Test 2: Cancel Arrow Creation
1. Activate ArrowTool
2. Click and start dragging
3. Press `Escape` before releasing
4. **Expected**: Arrow is not created, tool switches to SelectTool

### Test 3: Minimum Length
1. Activate ArrowTool
2. Click and drag a very short distance (< 10 pixels)
3. Release mouse
4. **Expected**: Arrow is not created (too short)

## Testing TextTool

### Test 1: Create Text
1. Click the "Text (T)" button in the toolbar (or press `T`)
2. Click on the canvas where you want text
3. **Expected**:
   - Text input field appears at click location
   - Input is focused and ready for typing
   - Type some text
   - Press `Enter` or click outside
   - Text annotation is created
   - Tool switches back to SelectTool

### Test 2: Edit Existing Text
1. With SelectTool active, click on an existing text shape
2. Activate TextTool
3. Click on the text shape
4. **Expected**: Text input appears with current text, ready to edit

### Test 3: Cancel Text Creation
1. Activate TextTool
2. Click on canvas
3. Press `Escape` before typing
4. **Expected**: Text input disappears, no text is created

### Test 4: Empty Text
1. Activate TextTool
2. Click on canvas
3. Don't type anything, press `Enter` or click outside
4. **Expected**: Text annotation is not created (empty text is rejected)

## Testing Keyboard Shortcuts

### Test 1: Tool Shortcuts
1. Press `V` - **Expected**: SelectTool activates
2. Press `C` - **Expected**: CircleTool activates
3. Press `A` - **Expected**: ArrowTool activates
4. Press `T` - **Expected**: TextTool activates
5. Press `Escape` - **Expected**: Returns to SelectTool

### Test 2: Shortcuts Disabled While Editing Text
1. Activate TextTool and click to create text
2. While text input is focused, try pressing `V`, `C`, `A`, `T`
3. **Expected**: Tool does not change (shortcuts disabled during text editing)

## Testing Tool State Transitions

### SelectTool States
1. **idle** → **pointing**: Click on shape
2. **pointing** → **dragging**: Drag mouse > 5 pixels
3. **pointing** → **idle**: Release without dragging
4. **dragging** → **idle**: Release mouse
5. **idle** → **dragHandle**: Click on handle
6. **dragHandle** → **idle**: Release mouse

### CircleTool States
1. **idle** → **creating**: Click and drag
2. **creating** → **idle**: Release mouse or press Escape

### ArrowTool States
1. **idle** → **creating**: Click and drag
2. **creating** → **idle**: Release mouse or press Escape

### TextTool States
1. **idle** → **placing**: Click on canvas
2. **placing** → **editing**: Text input appears
3. **editing** → **idle**: Press Enter or click outside
4. **idle** → **editing**: Click on existing text shape

## Common Issues

### Issue: Tools don't respond to clicks
- **Check**: Are annotations visible? (Toggle should be ON)
- **Check**: Is the canvas focused? (Click on canvas first)
- **Check**: Are you clicking on the image area?

### Issue: Shapes don't move when dragging
- **Check**: Is SelectTool active?
- **Check**: Is the shape selected? (Should have selection box)
- **Check**: Are you dragging from the shape body, not empty space?

### Issue: Text input doesn't appear
- **Check**: Is TextTool active?
- **Check**: Are annotations visible?
- **Check**: Did you click on the canvas (not outside)?

### Issue: Coordinate conversion seems wrong
- **Check**: Canvas bounds are updated when canvas is rendered
- **Check**: Image display bounds match the actual image size
- **Note**: Camera transforms are applied correctly in Phase 4

## Expected Behavior Summary

- **Tool switching**: Smooth transitions, current tool highlighted in toolbar
- **Shape creation**: Tools return to SelectTool after creating shape
- **Shape editing**: SelectTool allows moving and resizing
- **Keyboard shortcuts**: Work when not editing text
- **Text editing**: Inline editing with input field
- **Multi-select**: Shift+click to add/remove from selection
- **Delete**: Delete/Backspace removes selected shapes

## Next Steps

After Phase 5 is verified:
- Phase 6: Editor Controller (already integrated)
- Phase 7: Camera & Interactions (zoom, pan, fit to screen)
- Phase 8: Undo/Redo
- Phase 9: Import/Export
- Phase 10: Accessibility


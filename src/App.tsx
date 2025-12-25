import { useState, memo } from 'react'
import { BanannotateStore } from './lib/store/Store'
import { useStore } from './lib/store/useStore'
import { canInteractWithShapes } from './lib/store/helpers'
import { Editor } from './lib/editor/Editor'
import { PageNavigation } from './components/PageNavigation'
import { ImageUpload } from './components/ImageUpload'
import { AnnotationToggle } from './components/AnnotationToggle'
import { AnnotationCanvas } from './lib/renderer/SvgRenderer'
import { Toolbar } from './components/Toolbar'
import { TextInput } from './components/TextInput'

// Memoize AnnotationCanvas to prevent re-renders when App re-renders
// Only re-render if store or editor instance changes (which should never happen)
const MemoizedAnnotationCanvas = memo(AnnotationCanvas, (prevProps, nextProps) => {
  return prevProps.store === nextProps.store && prevProps.editor === nextProps.editor
})

MemoizedAnnotationCanvas.displayName = 'MemoizedAnnotationCanvas'

/**
 * Phase 5 App
 * Demonstrates tool state machines and editor integration
 */
function App() {
  const [store] = useState(() => new BanannotateStore())
  const [editor] = useState(() => new Editor(store))
  
  // Subscribe ONLY to page changes (not shape changes) to detect when pages are added
  // We need this to re-render when a page is first added
  const doc = useStore(store)

  // Get active page - this will update when activePageId changes
  const activePage = store.getActivePage()
  const selectedShapes = store.getSelectedShapes()
  const canInteract = canInteractWithShapes(store)
  const editingTextId = editor.getEditingTextId()
  const editingTextShape = editingTextId
    ? activePage?.shapes.find(s => s.id === editingTextId && s.type === 'text')
    : null

  return (
    <div
      style={{ padding: '2rem', width: '1200px', maxWidth: '100%', margin: '0 auto' }}
      onKeyDown={(e) => editor.handleKeyboardEvent(e)}
      onKeyUp={(e) => editor.handleKeyboardEvent(e)}
    >
      <h1>Banannotate - Phase 5: Tool State Machines</h1>
      
      {/* Toolbar */}
      <Toolbar editor={editor} />
      
      {/* Page Navigation */}
      <div style={{ marginBottom: '2rem' }}>
        <PageNavigation store={store} />
      </div>

      {/* Image Upload - Memoized to prevent re-renders on shape updates */}
      <div style={{ marginBottom: '2rem' }}>
        <h2>Upload Images</h2>
        <MemoizedImageUpload store={store} />
      </div>

      {activePage && (
        <div style={{ marginBottom: '2rem' }}>
          <h2>Active Page: {activePage.id}</h2>
          <p>Image: {activePage.image ? `${activePage.image.width}x${activePage.image.height}` : 'None'}</p>
          <p>Shapes: {activePage.shapes.length}</p>
          <p>Annotations Visible: {activePage.annotationsVisible ? 'Yes' : 'No'}</p>
          <p>Current Tool: {editor.getCurrentTool()}</p>
          
          {/* Annotation Canvas with SVG renderer */}
          <div style={{ marginTop: '1rem', position: 'relative', width: '100%' }}>
            <MemoizedAnnotationCanvas store={store} editor={editor} />

            {/* Text input overlay for editing text shapes */}
            {editingTextShape && editingTextShape.type === 'text' && (
              <TextInput editor={editor} shape={editingTextShape} />
            )}
          </div>
          
          <div style={{ marginTop: '1rem', display: 'flex', gap: '1rem', alignItems: 'center' }}>
            <AnnotationToggle store={store} />
          </div>

          {/* Shapes list - wrapped in component that subscribes to updates */}
          <ShapesList 
            canInteract={canInteract}
            store={store}
          />

          {selectedShapes.length > 0 && (
            <div style={{ marginTop: '1rem' }}>
              <h3>Selected Shapes ({selectedShapes.length}):</h3>
              <p>Press Delete or Backspace to remove selected shapes</p>
            </div>
          )}
        </div>
      )}

      {/* Debug info - wrapped in component that subscribes to updates */}
      <DebugInfo store={store} canInteract={canInteract} />
    </div>
  )
}

// Memoized ImageUpload - only re-renders when store reference changes
const MemoizedImageUpload = memo(ImageUpload, (prevProps, nextProps) => {
  // Only re-render if store instance changes (which it never should)
  return prevProps.store === nextProps.store
})

MemoizedImageUpload.displayName = 'MemoizedImageUpload'

// ShapesList - subscribes to store updates to show current shapes
function ShapesList({ 
  canInteract, 
  store 
}: { 
  canInteract: boolean
  store: BanannotateStore
}) {
  // Subscribe to store to get reactive updates
  const doc = useStore(store)
  const currentShapes = store.getActivePage()?.shapes || []
  
  if (currentShapes.length === 0) return null
  
  return (
    <div style={{ marginTop: '1rem', textAlign: 'left' }}>
      <h3>Shapes ({currentShapes.length}):</h3>
      {!canInteract && (
        <p style={{ fontStyle: 'italic', color: '#666' }}>
          Annotations are hidden. Turn them on to see and interact with shapes.
        </p>
      )}
      {canInteract && (
        <ul>
          {currentShapes.map(shape => (
            <li 
              key={shape.id}
              style={{
                cursor: 'pointer',
                backgroundColor: doc.selection.includes(shape.id) ? '#646cff' : 'transparent',
                padding: '0.5rem',
                margin: '0.25rem 0',
                borderRadius: '4px'
              }}
            >
              {shape.type} - {shape.id}
              {shape.type === 'circle' && ` (cx: ${shape.cx}, cy: ${shape.cy}, r: ${shape.r})`}
              {shape.type === 'arrow' && ` (x1: ${shape.x1}, y1: ${shape.y1}, x2: ${shape.x2}, y2: ${shape.y2})`}
              {shape.type === 'text' && ` (x: ${shape.x}, y: ${shape.y}, content: "${shape.content}")`}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

// DebugInfo - subscribes to store updates
function DebugInfo({ 
  store, 
  canInteract 
}: { 
  store: BanannotateStore
  canInteract: boolean
}) {
  const doc = useStore(store)
  
  return (
    <div style={{ marginTop: '2rem', padding: '1rem', backgroundColor: '#f0f0f0', borderRadius: '8px', fontSize: '0.9rem' }}>
      <h3 style={{ marginTop: 0 }}>Debug Info</h3>
      <p>Total Pages: {doc.pages.length}</p>
      <p>Active Page ID: {doc.activePageId || 'None'}</p>
      <p>Selected Shapes: {doc.selection.length}</p>
      <p>Can Interact with Shapes: {canInteract ? 'Yes' : 'No'}</p>
    </div>
  )
}

export default App


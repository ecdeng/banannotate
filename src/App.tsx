import { useState } from 'react'
import { BanannotateStore } from './lib/store/Store'
import { useStore } from './lib/store/useStore'
import { canInteractWithShapes } from './lib/store/helpers'
import { PageNavigation } from './components/PageNavigation'
import { ImageUpload } from './components/ImageUpload'
import { AnnotationToggle } from './components/AnnotationToggle'
import type { CircleShape } from './lib/store/types'

/**
 * Phase 2 App
 * Demonstrates page management, image upload, and annotation toggle
 */
function App() {
  const [store] = useState(() => new BanannotateStore())
  const doc = useStore(store)

  const activePage = store.getActivePage()
  const selectedShapes = store.getSelectedShapes()
  const canInteract = canInteractWithShapes(store)

  const handleAddCircle = () => {
    if (!activePage) {
      alert('Please upload an image first')
      return
    }

    if (!canInteract) {
      alert('Annotations are hidden. Turn them on to add shapes.')
      return
    }

    const circle: CircleShape = {
      id: `circle-${Date.now()}`,
      type: 'circle',
      cx: 100,
      cy: 100,
      r: 50,
      color: '#ff0000',
      strokeWidth: 4
    }

    store.addShape(activePage.id, circle)
  }

  const handleSelectShape = (shapeId: string) => {
    if (!canInteract) {
      return  // Prevent selection when annotations are hidden
    }

    const currentSelection = store.getSelection()
    if (currentSelection.includes(shapeId)) {
      // Deselect if already selected
      store.setSelection(currentSelection.filter(id => id !== shapeId))
    } else {
      // Add to selection
      store.setSelection([...currentSelection, shapeId])
    }
  }

  return (
    <div style={{ padding: '2rem', maxWidth: '1000px', margin: '0 auto' }}>
      <h1>Banannotate - Phase 2: Page Management</h1>
      
      {/* Page Navigation */}
      <div style={{ marginBottom: '2rem' }}>
        <PageNavigation store={store} />
      </div>

      {/* Image Upload */}
      <div style={{ marginBottom: '2rem' }}>
        <h2>Upload Images</h2>
        <ImageUpload store={store} />
      </div>

      {activePage && (
        <div style={{ marginBottom: '2rem' }}>
          <h2>Active Page: {activePage.id}</h2>
          <p>Image: {activePage.image ? `${activePage.image.width}x${activePage.image.height}` : 'None'}</p>
          <p>Shapes: {activePage.shapes.length}</p>
          <p>Annotations Visible: {activePage.annotationsVisible ? 'Yes' : 'No'}</p>
          
          {/* Basic image display for Phase 1 testing */}
          {activePage.image && (
            <div style={{ 
              marginTop: '1rem', 
              border: '1px solid #ccc', 
              padding: '1rem',
              backgroundColor: '#f5f5f5',
              display: 'inline-block'
            }}>
              <img 
                src={activePage.image.src} 
                alt="Uploaded image"
                style={{ 
                  maxWidth: '400px', 
                  maxHeight: '300px',
                  display: 'block'
                }}
              />
              <p style={{ marginTop: '0.5rem', fontSize: '0.9em', color: '#666' }}>
                {activePage.image.width} × {activePage.image.height}px
              </p>
            </div>
          )}
          
          <div style={{ marginTop: '1rem', display: 'flex', gap: '1rem', alignItems: 'center' }}>
            <AnnotationToggle store={store} />
            <button 
              onClick={handleAddCircle}
              disabled={!canInteract}
              style={{
                opacity: canInteract ? 1 : 0.5,
                cursor: canInteract ? 'pointer' : 'not-allowed'
              }}
            >
              Add Circle
            </button>
          </div>

          {activePage.shapes.length > 0 && (
            <div style={{ marginTop: '1rem', textAlign: 'left' }}>
              <h3>Shapes ({activePage.shapes.length}):</h3>
              {!canInteract && (
                <p style={{ fontStyle: 'italic', color: '#666' }}>
                  Annotations are hidden. Turn them on to see and interact with shapes.
                </p>
              )}
              {canInteract && (
                <ul>
                  {activePage.shapes.map(shape => (
                    <li 
                      key={shape.id}
                      style={{
                        cursor: 'pointer',
                        backgroundColor: selectedShapes.some(s => s.id === shape.id) ? '#646cff' : 'transparent',
                        padding: '0.5rem',
                        margin: '0.25rem 0',
                        borderRadius: '4px'
                      }}
                      onClick={() => handleSelectShape(shape.id)}
                    >
                      {shape.type} - {shape.id}
                      {shape.type === 'circle' && ` (cx: ${shape.cx}, cy: ${shape.cy}, r: ${shape.r})`}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {selectedShapes.length > 0 && (
            <div style={{ marginTop: '1rem' }}>
              <h3>Selected Shapes:</h3>
              <button onClick={() => {
                selectedShapes.forEach(shape => {
                  store.deleteShape(activePage.id, shape.id)
                })
              }}>
                Delete Selected ({selectedShapes.length})
              </button>
            </div>
          )}
        </div>
      )}

      {/* Debug info */}
      <div style={{ marginTop: '2rem', padding: '1rem', backgroundColor: '#f0f0f0', borderRadius: '8px', fontSize: '0.9rem' }}>
        <h3 style={{ marginTop: 0 }}>Debug Info</h3>
        <p>Total Pages: {doc.pages.length}</p>
        <p>Active Page ID: {doc.activePageId || 'None'}</p>
        <p>Selected Shapes: {doc.selection.length}</p>
        <p>Can Interact with Shapes: {canInteract ? 'Yes' : 'No'}</p>
      </div>
    </div>
  )
}

export default App


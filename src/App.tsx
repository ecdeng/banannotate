import { useState } from 'react'
import { BanannotateStore } from './lib/store/Store'
import { useStore } from './lib/store/useStore'
import { loadImageFromFile } from './lib/store/ImageAssets'
import type { CircleShape } from './lib/store/types'

/**
 * Phase 1 Test App
 * Demonstrates store functionality: add pages, add shapes, selection, etc.
 */
function App() {
  const [store] = useState(() => new BanannotateStore())
  const doc = useStore(store)

  const activePage = store.getActivePage()
  const selectedShapes = store.getSelectedShapes()

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files || files.length === 0) return

    try {
      for (const file of Array.from(files)) {
        const asset = await loadImageFromFile(file)
        store.addPage(asset)
      }
    } catch (error) {
      alert(`Error: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  const handleAddCircle = () => {
    if (!activePage) {
      alert('Please upload an image first')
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
    <div style={{ padding: '2rem', maxWidth: '800px', margin: '0 auto' }}>
      <h1>Banannotate - Phase 1 Test</h1>
      
      <div style={{ marginBottom: '2rem' }}>
        <h2>Store Status</h2>
        <p>Total Pages: {doc.pages.length}</p>
        <p>Active Page ID: {doc.activePageId || 'None'}</p>
        <p>Selected Shapes: {doc.selection.length}</p>
      </div>

      <div style={{ marginBottom: '2rem' }}>
        <h2>Upload Image</h2>
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          multiple
          onChange={handleFileUpload}
        />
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
          
          <div style={{ marginTop: '1rem' }}>
            <button onClick={handleAddCircle}>Add Circle</button>
            <button 
              onClick={() => store.setAnnotationsVisible(activePage.id, !activePage.annotationsVisible)}
            >
              Toggle Annotations ({activePage.annotationsVisible ? 'ON' : 'OFF'})
            </button>
          </div>

          {activePage.shapes.length > 0 && (
            <div style={{ marginTop: '1rem', textAlign: 'left' }}>
              <h3>Shapes:</h3>
              <ul>
                {activePage.shapes.map(shape => (
                  <li 
                    key={shape.id}
                    style={{
                      cursor: 'pointer',
                      backgroundColor: selectedShapes.some(s => s.id === shape.id) ? '#646cff' : 'transparent',
                      padding: '0.5rem',
                      margin: '0.25rem 0'
                    }}
                    onClick={() => handleSelectShape(shape.id)}
                  >
                    {shape.type} - {shape.id}
                    {shape.type === 'circle' && ` (cx: ${shape.cx}, cy: ${shape.cy}, r: ${shape.r})`}
                  </li>
                ))}
              </ul>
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

      {doc.pages.length > 1 && (
        <div style={{ marginTop: '2rem' }}>
          <h2>Page Navigation</h2>
          <button 
            onClick={() => {
              const currentIndex = doc.pages.findIndex(p => p.id === doc.activePageId)
              if (currentIndex > 0) {
                store.setActivePage(doc.pages[currentIndex - 1].id)
              }
            }}
          >
            Previous Page
          </button>
          <span style={{ margin: '0 1rem' }}>
            Page {doc.pages.findIndex(p => p.id === doc.activePageId) + 1} of {doc.pages.length}
          </span>
          <button 
            onClick={() => {
              const currentIndex = doc.pages.findIndex(p => p.id === doc.activePageId)
              if (currentIndex < doc.pages.length - 1) {
                store.setActivePage(doc.pages[currentIndex + 1].id)
              }
            }}
          >
            Next Page
          </button>
        </div>
      )}
    </div>
  )
}

export default App


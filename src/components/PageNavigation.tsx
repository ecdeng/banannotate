import { BanannotateStore } from '../lib/store/Store'
import { useStore } from '../lib/store/useStore'

interface PageNavigationProps {
  store: BanannotateStore
}

/**
 * PageNavigation component
 * Provides prev/next navigation, add page, and delete page controls
 */
export function PageNavigation({ store }: PageNavigationProps) {
  const doc = useStore(store)
  const currentIndex = doc.pages.findIndex(p => p.id === doc.activePageId)
  const totalPages = doc.pages.length

  const handleDeletePage = () => {
    if (totalPages === 1) {
      alert('Cannot delete the last page')
      return
    }

    if (confirm('Are you sure you want to delete this page?')) {
      try {
        store.deletePage(doc.activePageId)
      } catch (error) {
        alert(error instanceof Error ? error.message : 'Failed to delete page')
      }
    }
  }

  return (
    <div style={{ 
      display: 'flex', 
      alignItems: 'center', 
      gap: '1rem',
      padding: '1rem',
      border: '1px solid #ccc',
      borderRadius: '8px',
      backgroundColor: '#f9f9f9'
    }}>
      <button 
        onClick={() => store.prevPage()} 
        disabled={currentIndex === 0 || totalPages === 0}
        style={{
          padding: '0.5rem 1rem',
          cursor: currentIndex === 0 || totalPages === 0 ? 'not-allowed' : 'pointer',
          opacity: currentIndex === 0 || totalPages === 0 ? 0.5 : 1
        }}
      >
        ← Prev
      </button>
      
      <span style={{ minWidth: '100px', textAlign: 'center' }}>
        {totalPages > 0 ? `Page ${currentIndex + 1} / ${totalPages}` : 'No pages'}
      </span>
      
      <button 
        onClick={() => store.nextPage()} 
        disabled={currentIndex === totalPages - 1 || totalPages === 0}
        style={{
          padding: '0.5rem 1rem',
          cursor: currentIndex === totalPages - 1 || totalPages === 0 ? 'not-allowed' : 'pointer',
          opacity: currentIndex === totalPages - 1 || totalPages === 0 ? 0.5 : 1
        }}
      >
        Next →
      </button>

      <div style={{ marginLeft: 'auto', display: 'flex', gap: '0.5rem' }}>
        <button
          onClick={handleDeletePage}
          disabled={totalPages === 0 || totalPages === 1}
          style={{
            padding: '0.5rem 1rem',
            backgroundColor: totalPages <= 1 ? '#ccc' : '#ff4444',
            color: 'white',
            border: 'none',
            cursor: totalPages <= 1 ? 'not-allowed' : 'pointer',
            opacity: totalPages <= 1 ? 0.5 : 1
          }}
        >
          Delete Page
        </button>
      </div>
    </div>
  )
}


import { BanannotateStore } from '../lib/store/Store'
import { useStore } from '../lib/store/useStore'

interface AnnotationToggleProps {
  store: BanannotateStore
}

/**
 * AnnotationToggle component
 * Toggles annotation visibility for the active page
 * Per-page state (PRD FR2)
 */
export function AnnotationToggle({ store }: AnnotationToggleProps) {
  const doc = useStore(store)
  const activePage = store.getActivePage()

  if (!activePage) {
    return null
  }

  const visible = activePage.annotationsVisible

  return (
    <button
      onClick={() => store.setAnnotationsVisible(activePage.id, !visible)}
      style={{
        padding: '0.75rem 1.5rem',
        fontSize: '1rem',
        fontWeight: 'bold',
        backgroundColor: visible ? '#4caf50' : '#757575',
        color: 'white',
        border: 'none',
        borderRadius: '8px',
        cursor: 'pointer',
        transition: 'background-color 0.2s'
      }}
      title={`Annotations are ${visible ? 'visible' : 'hidden'} on this page`}
    >
      Annotations: {visible ? 'ON' : 'OFF'}
    </button>
  )
}


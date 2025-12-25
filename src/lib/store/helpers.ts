import { BanannotateStore } from './Store'

/**
 * Check if shapes can be interacted with on the active page
 * Returns false if annotations are hidden (PRD FR2)
 */
export function canInteractWithShapes(store: BanannotateStore): boolean {
  const activePage = store.getActivePage()
  return activePage?.annotationsVisible ?? false
}


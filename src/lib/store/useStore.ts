import { useSyncExternalStore } from 'react'
import type { BanannotateStore } from './Store'
import type { Document } from './types'

/**
 * React hook to subscribe to store changes
 * Uses useSyncExternalStore for proper React 18+ integration
 */
export function useStore(store: BanannotateStore): Document {
  return useSyncExternalStore(store.subscribe, store.getSnapshot)
}


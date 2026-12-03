import { useEffect, useState } from 'react'
import type { UpdateState } from '../../../shared/updates'

/** Firefly's own update status, kept in sync with the back end. */
export function useUpdates(): UpdateState | null {
  const [state, setState] = useState<UpdateState | null>(null)
  useEffect(() => {
    void window.firefly.updates.get().then(setState)
    return window.firefly.updates.onStatus(setState)
  }, [])
  return state
}

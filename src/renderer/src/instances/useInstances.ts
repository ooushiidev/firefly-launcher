import { useCallback, useEffect, useState } from 'react'
import type { Instance } from '../../../shared/instances'

/** The saved instances, plus a way to reload them after making, copying or deleting one. */
export function useInstances(): {
  instances: Instance[] | null
  refresh: () => Promise<void>
} {
  const [instances, setInstances] = useState<Instance[] | null>(null)

  const refresh = useCallback(async () => {
    setInstances(await window.firefly.instances.list())
  }, [])

  useEffect(() => {
    void refresh()
    // "Last played" changes once a game starts, so re-sort when that happens.
    return window.firefly.game.onStatus((status) => {
      if (status.stage === 'running' || status.stage === 'idle') void refresh()
    })
  }, [refresh])

  return { instances, refresh }
}

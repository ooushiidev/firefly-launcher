import { useCallback, useEffect, useState } from 'react'
import type { GameStatus } from '../../../shared/game'

const MAX_LINES = 5000

/** The game's status and log, kept in sync with the back end. */
export function useGame(): {
  status: GameStatus
  log: string[]
  testLaunch: () => void
  openFolder: () => void
} {
  const [status, setStatus] = useState<GameStatus>({ stage: 'idle' })
  const [log, setLog] = useState<string[]>([])

  useEffect(() => {
    let alive = true
    // Catch up first (Firefly might have been mid-download when this screen opened)…
    void Promise.all([window.firefly.game.getStatus(), window.firefly.game.getLog()]).then(
      ([current, lines]) => {
        if (!alive) return
        setStatus(current)
        setLog(lines)
      }
    )
    // …then follow along live.
    const stopStatus = window.firefly.game.onStatus((next) => {
      setStatus((previous) => {
        // A fresh launch starts a fresh log.
        if (next.stage === 'preparing' && previous.stage !== 'preparing') setLog([])
        return next
      })
    })
    const stopLog = window.firefly.game.onLog((lines) => {
      setLog((previous) => {
        const merged = previous.concat(lines)
        return merged.length > MAX_LINES ? merged.slice(-MAX_LINES) : merged
      })
    })
    return () => {
      alive = false
      stopStatus()
      stopLog()
    }
  }, [])

  const testLaunch = useCallback(() => window.firefly.game.testLaunch(), [])
  const openFolder = useCallback(() => window.firefly.game.openFolder(), [])

  return { status, log, testLaunch, openFolder }
}

import { useEffect, useRef, useState } from 'react'
import type { ModHit, ModSort } from '../../../shared/mods'

type State = { status: 'loading' | 'ready' | 'failed'; hits: ModHit[]; total: number }

/** Searches Modrinth as you type (after a short pause), with "Load more" for the next page. */
export function useModSearch(gameVersion?: string): {
  query: string
  setQuery: (q: string) => void
  sort: ModSort
  setSort: (s: ModSort) => void
  state: State
  loadMore: () => void
  loadingMore: boolean
  retry: () => void
} {
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<ModSort>('relevance')
  const [state, setState] = useState<State>({ status: 'loading', hits: [], total: 0 })
  const [loadingMore, setLoadingMore] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const latest = useRef(0)

  useEffect(() => {
    const ticket = ++latest.current
    setState((s) => ({ ...s, status: 'loading' }))
    const timer = setTimeout(
      () => {
        window.firefly.mods
          .search({ query, sort, gameVersion, offset: 0 })
          .then((result) => {
            if (ticket === latest.current) {
              setState({ status: 'ready', hits: result.hits, total: result.total })
            }
          })
          .catch(() => {
            if (ticket === latest.current) setState({ status: 'failed', hits: [], total: 0 })
          })
      },
      query ? 350 : 0
    )
    return () => clearTimeout(timer)
  }, [query, sort, gameVersion, attempt])

  const loadMore = (): void => {
    if (loadingMore || state.hits.length >= state.total) return
    const ticket = latest.current
    setLoadingMore(true)
    window.firefly.mods
      .search({ query, sort, gameVersion, offset: state.hits.length })
      .then((result) => {
        if (ticket !== latest.current) return
        setState((s) => {
          const known = new Set(s.hits.map((h) => h.projectId))
          return { ...s, hits: [...s.hits, ...result.hits.filter((h) => !known.has(h.projectId))] }
        })
      })
      .catch(() => undefined)
      .finally(() => setLoadingMore(false))
  }

  return {
    query,
    setQuery,
    sort,
    setSort,
    state,
    loadMore,
    loadingMore,
    retry: () => setAttempt((a) => a + 1)
  }
}

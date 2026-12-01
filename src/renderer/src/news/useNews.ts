import { useCallback, useEffect, useState } from 'react'
import { cleanFeed, type NewsFeed } from '../../../shared/news'
// The copy of news.json that ships inside Firefly, shown when offline
import savedNews from '../../../../news.json'

const SEEN_KEY = 'firefly.news.seen'

const SAVED: NewsFeed = cleanFeed(savedNews) ?? { posts: [] }

function readSeen(): string | null {
  try {
    return localStorage.getItem(SEEN_KEY)
  } catch {
    return null
  }
}

export interface NewsState {
  feed: NewsFeed
  /** 'live' once the latest posts have arrived from GitHub */
  source: 'saved' | 'live'
  hasUnread: boolean
  markSeen: () => void
}

export function useNews(): NewsState {
  const [feed, setFeed] = useState<NewsFeed>(SAVED)
  const [source, setSource] = useState<'saved' | 'live'>('saved')
  const [seen, setSeen] = useState<string | null>(readSeen)

  useEffect(() => {
    let cancelled = false
    window.firefly.news.fetch().then((live) => {
      if (!cancelled && live && live.posts.length > 0) {
        setFeed(live)
        setSource('live')
      }
    })
    return () => {
      cancelled = true
    }
  }, [])

  const newest = feed.posts[0]?.id ?? null

  const markSeen = useCallback(() => {
    if (!newest) return
    setSeen(newest)
    try {
      localStorage.setItem(SEEN_KEY, newest)
    } catch {
      // not worth crashing over
    }
  }, [newest])

  return { feed, source, hasUnread: newest !== null && newest !== seen, markSeen }
}

import { describe, expect, it } from 'vitest'
import { cleanFeed } from './news'

describe('cleanFeed', () => {
  it('keeps good posts and sorts them newest first', () => {
    const feed = cleanFeed({
      posts: [
        { id: 'old', date: '2026-11-01', title: 'Older post' },
        { id: 'new', date: '2026-12-01', title: 'Newer post', tag: 'New', items: ['One', 'Two'] }
      ]
    })
    expect(feed?.posts.map((p) => p.id)).toEqual(['new', 'old'])
    expect(feed?.posts[0].items).toEqual(['One', 'Two'])
  })

  it('returns null for anything that is not a feed', () => {
    expect(cleanFeed(null)).toBeNull()
    expect(cleanFeed('nope')).toBeNull()
    expect(cleanFeed({ posts: 'not a list' })).toBeNull()
  })

  it('quietly drops broken posts instead of breaking the app', () => {
    const feed = cleanFeed({
      posts: [
        { id: 'ok', date: '2026-12-01', title: 'Fine' },
        { id: 'no-title', date: '2026-12-01' },
        { title: 'No id', date: '2026-12-01' },
        42,
        null
      ]
    })
    expect(feed?.posts.map((p) => p.id)).toEqual(['ok'])
  })

  it('trims overly long text', () => {
    const feed = cleanFeed({
      posts: [{ id: 'long', date: '2026-12-01', title: 'x'.repeat(500), body: 'y'.repeat(5000) }]
    })
    expect(feed?.posts[0].title.length).toBeLessThanOrEqual(200)
    expect(feed?.posts[0].body?.length).toBeLessThanOrEqual(2000)
  })

  it('caps the number of posts', () => {
    const posts = Array.from({ length: 80 }, (_, i) => ({
      id: `p${i}`,
      date: '2026-12-01',
      title: `Post ${i}`
    }))
    expect(cleanFeed({ posts })?.posts.length).toBeLessThanOrEqual(50)
  })
})

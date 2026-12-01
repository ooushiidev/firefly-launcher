// The "What's new" posts. They live in news.json at the top of the GitHub repo:
// edit that file on GitHub to post an update, and Firefly picks it up next time it opens.

export const NEWS_URL =
  'https://raw.githubusercontent.com/ooushiidev/firefly-launcher/main/news.json'

export interface NewsPost {
  /** Unique, never changes. Used to know which posts you've already seen. */
  id: string
  /** YYYY-MM-DD */
  date: string
  title: string
  /** A small label, like "New", "Update", "Fix" or "News" */
  tag?: string
  body?: string
  /** Optional bullet points */
  items?: string[]
}

export interface NewsFeed {
  posts: NewsPost[]
}

const MAX_POSTS = 50
const MAX_TEXT = 2000

function text(value: unknown, max = MAX_TEXT): string | undefined {
  return typeof value === 'string' && value.trim() ? value.trim().slice(0, max) : undefined
}

/**
 * Checks a feed is the right shape before Firefly shows it, and quietly drops
 * anything that isn't. A typo in news.json should never break the app.
 */
export function cleanFeed(raw: unknown): NewsFeed | null {
  if (!raw || typeof raw !== 'object' || !Array.isArray((raw as { posts?: unknown }).posts)) {
    return null
  }
  const posts: NewsPost[] = []
  for (const p of (raw as { posts: unknown[] }).posts.slice(0, MAX_POSTS)) {
    if (!p || typeof p !== 'object') continue
    const post = p as Record<string, unknown>
    const id = text(post.id, 120)
    const title = text(post.title, 200)
    const date = text(post.date, 20)
    if (!id || !title || !date) continue
    posts.push({
      id,
      title,
      date,
      tag: text(post.tag, 30),
      body: text(post.body),
      items: Array.isArray(post.items)
        ? post.items
            .map((i) => text(i, 300))
            .filter((i): i is string => Boolean(i))
            .slice(0, 20)
        : undefined
    })
  }
  // Newest first
  posts.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))
  return { posts }
}

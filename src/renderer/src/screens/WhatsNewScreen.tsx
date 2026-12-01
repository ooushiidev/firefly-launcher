import type { NewsFeed } from '../../../shared/news'

interface WhatsNewProps {
  feed: NewsFeed
  source: 'saved' | 'live'
}

function niceDate(date: string): string {
  const d = new Date(`${date}T12:00:00`)
  if (Number.isNaN(d.getTime())) return date
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
}

export function WhatsNewScreen({ feed, source }: WhatsNewProps): React.JSX.Element {
  return (
    <section className="screen" aria-labelledby="news-title">
      <div className="screen__heading">
        <h1 id="news-title">What&apos;s new</h1>
        <p className="screen__sub">
          Updates, news and little notes from the campfire.
          {source === 'saved' && <span className="news__offline"> Showing saved posts.</span>}
        </p>
      </div>

      {feed.posts.length === 0 ? (
        <div className="news-post glass">
          <p className="news-post__body">Nothing here yet. Check back soon ✨</p>
        </div>
      ) : (
        <ol className="news-list">
          {feed.posts.map((post) => (
            <li key={post.id} className="news-post glass">
              <div className="news-post__meta">
                {post.tag && <span className="news-post__tag">{post.tag}</span>}
                <time dateTime={post.date}>{niceDate(post.date)}</time>
              </div>
              <h2 className="news-post__title">{post.title}</h2>
              {post.body &&
                post.body.split(/\n\s*\n/).map((para, i) => (
                  <p key={i} className="news-post__body">
                    {para}
                  </p>
                ))}
              {post.items && post.items.length > 0 && (
                <ul className="news-post__items">
                  {post.items.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}

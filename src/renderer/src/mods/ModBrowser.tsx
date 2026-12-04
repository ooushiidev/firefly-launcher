import type { ReactNode } from 'react'
import { formatDownloads, type ModHit, type ModSort } from '../../../shared/mods'
import { ModsIcon } from '../components/PixelIcons'
import { useModSearch } from './useModSearch'

/**
 * Search box + results from Modrinth. Used by the Mods page (an Add button per mod) and by
 * instance settings (a tick box per mod). What goes on the right of each mod is up to the caller.
 */
/** Results ripple in, a few at a time. */
const PAGE_STAGGER = 12

export function ModBrowser({
  gameVersion,
  action,
  badge,
  columns = 1
}: {
  gameVersion?: string
  /** What to show on the right of each result (e.g. an Add button or a tick box) */
  action: (hit: ModHit) => ReactNode
  /** A label like "Added" or "Installed" for mods that are already sorted; the tile dulls out */
  badge?: (hit: ModHit) => string | null
  /** 1 = a simple list; 2 or 3 = little tiles side by side */
  columns?: 1 | 2 | 3
}): React.JSX.Element {
  const { query, setQuery, sort, setSort, state, loadMore, loadingMore, retry } =
    useModSearch(gameVersion)

  return (
    <div
      className={`mod-browser${columns > 1 ? ' mod-browser--tiles' : ''}`}
      style={{ '--mod-columns': columns } as React.CSSProperties}
    >
      <div className="mod-browser__bar">
        <input
          className="field__input mod-browser__search"
          type="search"
          placeholder="Search Fabric mods on Modrinth"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Search mods"
        />
        <select
          className="field__input mod-browser__sort"
          value={sort}
          onChange={(e) => setSort(e.target.value as ModSort)}
          aria-label="Sort by"
        >
          <option value="relevance">Best match</option>
          <option value="downloads">Most downloaded</option>
          <option value="updated">Recently updated</option>
        </select>
      </div>

      {state.status === 'failed' && (
        <p className="soft-note soft-note--problem">
          Couldn’t reach Modrinth.{' '}
          <button type="button" className="link-button" onClick={retry}>
            Try again
          </button>
        </p>
      )}

      {state.status === 'ready' && state.hits.length === 0 && (
        <p className="field__hint">No mods found{query ? ` for “${query}”` : ''}.</p>
      )}

      <ul className={`mod-list${state.status === 'loading' ? ' mod-list--loading' : ''}`}>
        {state.hits.map((hit, index) => {
          const done = badge?.(hit)
          return (
            <li
              key={hit.projectId}
              className={`mod-row rise-in${done ? ' mod-row--done' : ''}`}
              style={{ '--i': index % PAGE_STAGGER } as React.CSSProperties}
            >
              {done && <span className="mod-row__badge">✓ {done}</span>}
              <ModIcon url={hit.iconUrl} />
              <div className="mod-row__text">
                <p className="mod-row__title">
                  <button
                    type="button"
                    className="mod-row__link"
                    onClick={() => hit.slug && window.firefly.mods.openPage(hit.slug)}
                    title="Open on modrinth.com"
                  >
                    {hit.title}
                  </button>
                  <span className="mod-row__author">by {hit.author}</span>
                </p>
                <p className="mod-row__desc">{hit.description}</p>
                <p className="mod-row__meta">⬇ {formatDownloads(hit.downloads)}</p>
              </div>
              <div className="mod-row__action">{action(hit)}</div>
            </li>
          )
        })}
      </ul>

      {state.status === 'loading' && state.hits.length === 0 && (
        <p className="field__hint">Searching Modrinth…</p>
      )}

      {state.status === 'ready' && state.hits.length < state.total && (
        <button type="button" className="soft-button mod-browser__more" onClick={loadMore}>
          {loadingMore ? 'Loading…' : 'Load more'}
        </button>
      )}
    </div>
  )
}

/** A mod's icon from Modrinth, or a little jigsaw piece if it has none. */
export function ModIcon({ url }: { url?: string }): React.JSX.Element {
  return (
    <span className="mod-icon">
      {url ? <img src={url} alt="" loading="lazy" draggable={false} /> : <ModsIcon />}
    </span>
  )
}

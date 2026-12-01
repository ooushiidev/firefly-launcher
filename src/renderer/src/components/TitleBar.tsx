import { useEffect, useState } from 'react'

/**
 * The draggable strip across the top of the forest, with Firefly's own
 * minimise / maximise / close buttons. Double-click it to maximise.
 */
export function TitleBar(): React.JSX.Element {
  const [maximized, setMaximized] = useState(false)

  useEffect(() => {
    window.firefly.window.isMaximized().then(setMaximized)
    return window.firefly.window.onMaximizedChange(setMaximized)
  }, [])

  return (
    <header className="titlebar" onDoubleClick={() => window.firefly.window.toggleMaximize()}>
      <div className="titlebar__controls no-drag" onDoubleClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="window-btn"
          aria-label="Minimise"
          onClick={() => window.firefly.window.minimize()}
        >
          <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
            <rect x="2" y="7" width="10" height="2" fill="currentColor" />
          </svg>
        </button>
        <button
          type="button"
          className="window-btn"
          aria-label={maximized ? 'Restore' : 'Maximise'}
          onClick={() => window.firefly.window.toggleMaximize()}
        >
          {maximized ? (
            <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
              <rect
                x="2"
                y="5"
                width="7"
                height="7"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              />
              <path d="M5 5V2h7v7H9" fill="none" stroke="currentColor" strokeWidth="2" />
            </svg>
          ) : (
            <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
              <rect
                x="2"
                y="2"
                width="10"
                height="10"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              />
            </svg>
          )}
        </button>
        <button
          type="button"
          className="window-btn window-btn--close"
          aria-label="Close"
          onClick={() => window.firefly.window.close()}
        >
          <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
            <path
              d="M3 3l8 8M11 3l-8 8"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="square"
            />
          </svg>
        </button>
      </div>
    </header>
  )
}

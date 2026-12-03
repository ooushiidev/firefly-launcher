import { useEffect, useRef, useState } from 'react'
import { isBusy, type GameStage, type GameStatus } from '../../../shared/game'

const STAGE_LABELS: Record<GameStage, string> = {
  idle: 'Game closed',
  preparing: 'Getting ready',
  'downloading-game': 'Downloading Minecraft',
  'downloading-java': 'Downloading Java',
  launching: 'Opening Minecraft',
  running: 'Minecraft is running',
  error: 'That didn’t work'
}

/**
 * The strip under the instances: what's happening right now, friendly errors, and the game log.
 * Only shows up once something has been launched.
 */
export function GameActivity({
  status,
  log,
  instanceName,
  onRetry
}: {
  status: GameStatus
  log: string[]
  instanceName?: string
  onRetry: () => void
}): React.JSX.Element | null {
  const [showLog, setShowLog] = useState(false)
  const [copied, setCopied] = useState(false)
  const busy = isBusy(status.stage)

  // Pop the log open when something goes wrong, so the reason is right there.
  useEffect(() => {
    if (status.stage === 'error') setShowLog(true)
  }, [status.stage])

  if (status.stage === 'idle' && log.length === 0) return null

  const copyDetails = async (): Promise<void> => {
    if (!status.error) return
    await navigator.clipboard.writeText(`${status.error.title}\n${status.error.details}`)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <section className="activity" aria-label="Game activity">
      <div className="activity__row" role="status" aria-live="polite">
        <span className={`activity__dot activity__dot--${busy ? 'busy' : status.stage}`} />
        <p className="activity__label">
          {STAGE_LABELS[status.stage]}
          {instanceName ? ` · ${instanceName}` : ''}
          {status.detail && busy && status.stage !== 'running' ? ` · ${status.detail}` : ''}
        </p>
        <div className="activity__buttons">
          <button type="button" className="soft-button" onClick={() => setShowLog((v) => !v)}>
            {showLog ? 'Hide game log' : 'Game log'}
          </button>
          <button
            type="button"
            className="soft-button"
            onClick={() => window.firefly.game.openFolder()}
          >
            Firefly folder
          </button>
        </div>
      </div>

      {status.stage === 'running' && (
        <p className="activity__hint">Firefly will pop back up when you close the game.</p>
      )}

      {status.stage === 'error' && status.error && (
        <div className="activity__error">
          <p className="activity__error-title">{status.error.title}</p>
          <p className="activity__error-text">{status.error.message}</p>
          <div className="activity__buttons">
            {status.error.action === 'sign-in' ? (
              <button
                type="button"
                className="play-button play-button--small"
                onClick={async () => {
                  const result = await window.firefly.accounts.signIn()
                  if (result.ok) onRetry()
                }}
              >
                Sign in
              </button>
            ) : (
              <button type="button" className="play-button play-button--small" onClick={onRetry}>
                Try again
              </button>
            )}
            <button
              type="button"
              className={`soft-button${copied ? ' soft-button--done' : ''}`}
              onClick={copyDetails}
            >
              {copied ? 'Copied ✓' : 'Copy details'}
            </button>
          </div>
        </div>
      )}

      {showLog && <GameLog lines={log} />}
    </section>
  )
}

function GameLog({ lines }: { lines: string[] }): React.JSX.Element {
  const box = useRef<HTMLPreElement>(null)
  const stickToBottom = useRef(true)

  // Follow new lines, unless you've scrolled up to read something.
  useEffect(() => {
    const el = box.current
    if (el && stickToBottom.current) el.scrollTop = el.scrollHeight
  }, [lines])

  return (
    <pre
      ref={box}
      className="game-log"
      tabIndex={0}
      aria-label="Game log"
      onScroll={(e) => {
        const el = e.currentTarget
        stickToBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 24
      }}
    >
      {lines.length ? lines.slice(-1500).join('\n') : 'Nothing here yet.'}
    </pre>
  )
}

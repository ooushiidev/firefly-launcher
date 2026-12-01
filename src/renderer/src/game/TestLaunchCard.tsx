import { useEffect, useRef, useState } from 'react'
import { isBusy, type GameStage } from '../../../shared/game'
import { Lantern } from '../components/PixelIcons'
import { useGame } from './useGame'

const STAGE_LABELS: Record<GameStage, string> = {
  idle: 'Ready when you are',
  preparing: 'Checking for the latest version',
  'downloading-game': 'Downloading Minecraft',
  'downloading-java': 'Downloading Java',
  launching: 'Opening Minecraft',
  running: 'Minecraft is running',
  error: 'That didn’t work'
}

/**
 * A temporary button to prove launching works, until real instances arrive in step 1c.
 * Downloads the latest release (once) and opens it with a test name.
 */
export function TestLaunchCard(): React.JSX.Element {
  const { status, log, testLaunch, openFolder } = useGame()
  const [showLog, setShowLog] = useState(false)
  const [copied, setCopied] = useState(false)
  const busy = isBusy(status.stage)
  const percent = status.progress === undefined ? undefined : Math.round(status.progress * 100)

  // Pop the log open when something goes wrong, so the reason is right there.
  useEffect(() => {
    if (status.stage === 'error') setShowLog(true)
  }, [status.stage])

  const copyDetails = async (): Promise<void> => {
    if (!status.error) return
    await navigator.clipboard.writeText(`${status.error.title}\n${status.error.details}`)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <div className="test-launch">
      <div className="test-launch__top">
        <Lantern size={44} />
        <div className="test-launch__intro">
          <p className="test-launch__title">Test launch</p>
          <p className="test-launch__text">
            Downloads the latest Minecraft and opens it with a test name. Singleplayer only until
            Microsoft sign-in arrives.
          </p>
        </div>
        <button
          type="button"
          className="play-button"
          onClick={testLaunch}
          disabled={busy}
          aria-describedby="test-launch-status"
        >
          {busy ? 'Working…' : status.stage === 'error' ? 'Try again' : 'Test launch'}
        </button>
      </div>

      <div
        id="test-launch-status"
        className="test-launch__status"
        role="status"
        aria-live="polite"
        hidden={status.stage === 'error'}
      >
        <div className="test-launch__label">
          <span>
            {STAGE_LABELS[status.stage]}
            {status.version && status.stage !== 'idle' ? ` · ${status.version}` : ''}
          </span>
          {percent !== undefined && busy && <span>{percent}%</span>}
        </div>

        {busy && status.stage !== 'running' && (
          <div
            className={`progress${percent === undefined ? ' progress--waiting' : ''}`}
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
          >
            <span className="progress__fill" style={{ width: `${percent ?? 100}%` }} />
          </div>
        )}

        {status.detail && busy && <p className="test-launch__detail">{status.detail}</p>}
        {status.stage === 'running' && (
          <p className="test-launch__detail">Firefly will pop back up when you close the game.</p>
        )}
      </div>

      {status.stage === 'error' && status.error && (
        <div className="test-launch__error">
          <p className="test-launch__error-title">{status.error.title}</p>
          <p className="test-launch__text">{status.error.message}</p>
          <button
            type="button"
            className={`soft-button${copied ? ' soft-button--done' : ''}`}
            onClick={copyDetails}
          >
            {copied ? 'Copied ✓' : 'Copy details'}
          </button>
        </div>
      )}

      <div className="test-launch__actions">
        <button type="button" className="soft-button" onClick={() => setShowLog((v) => !v)}>
          {showLog ? 'Hide game log' : 'Show game log'}
        </button>
        <button type="button" className="soft-button" onClick={openFolder}>
          Open Firefly folder
        </button>
      </div>

      {showLog && <GameLog lines={log} />}
    </div>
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
      {lines.length
        ? lines.slice(-1500).join('\n')
        : 'Nothing here yet. Press Test launch to start.'}
    </pre>
  )
}

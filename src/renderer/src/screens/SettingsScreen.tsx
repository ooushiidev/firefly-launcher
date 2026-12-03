import { useEffect, useState } from 'react'
import { formatMemory, MEMORY_STEP_MB, memoryRange } from '../../../shared/instances'
import type { LauncherSettings } from '../../../shared/settings'
import type { UpdateState } from '../../../shared/updates'
import logo from '../assets/logo.png'
import { useUpdates } from '../launcher/useUpdates'

/** The ⚙️ page: about + updates, default RAM, folders, and a hop to Themes. */
export function SettingsScreen({ onOpenThemes }: { onOpenThemes: () => void }): React.JSX.Element {
  const update = useUpdates()
  const [version, setVersion] = useState('')
  const [settings, setSettings] = useState<LauncherSettings | null>(null)
  const [memory, setMemory] = useState<{ totalMb: number; autoMb: number } | null>(null)

  useEffect(() => {
    void window.firefly.launcher.version().then(setVersion)
    void window.firefly.launcher.getSettings().then(setSettings)
    void window.firefly.system.memory().then(setMemory)
  }, [])

  return (
    <section className="screen" aria-labelledby="settings-title">
      <div className="screen__heading">
        <h1 id="settings-title">Settings</h1>
        <p className="screen__sub">
          Kept small on purpose. Each instance has its own settings too.
        </p>
      </div>

      <div className="settings-page">
        <div className="settings-card settings-card--about">
          <img className="settings-card__logo" src={logo} alt="" draggable={false} />
          <div className="settings-card__about-text">
            <p className="settings-card__title">Firefly Launcher</p>
            <p className="field__hint">Version {version || '…'}</p>
            <p className="settings-card__status">{updateText(update)}</p>
          </div>
          {update?.state === 'ready' ? (
            <button
              type="button"
              className="play-button play-button--small"
              onClick={() => window.firefly.updates.install()}
            >
              Restart to update
            </button>
          ) : (
            <button
              type="button"
              className="soft-button"
              onClick={() => window.firefly.updates.check()}
              disabled={
                update?.state === 'dev' ||
                update?.state === 'checking' ||
                update?.state === 'downloading'
              }
            >
              Check for updates
            </button>
          )}
        </div>

        {settings && memory && (
          <DefaultMemory settings={settings} memory={memory} onSaved={setSettings} />
        )}

        <div className="settings-card">
          <p className="settings-card__title">Folders</p>
          <p className="field__hint">Where Firefly keeps your instances, game files and logs.</p>
          <div className="settings-card__buttons">
            <button
              type="button"
              className="soft-button"
              onClick={() => window.firefly.game.openFolder()}
            >
              Open Firefly folder
            </button>
            <button
              type="button"
              className="soft-button"
              onClick={() => window.firefly.launcher.openLogs()}
            >
              Open logs
            </button>
          </div>
        </div>

        <div className="settings-card">
          <p className="settings-card__title">Look</p>
          <p className="field__hint">Six painted themes, plus Winter all through December.</p>
          <div className="settings-card__buttons">
            <button type="button" className="soft-button" onClick={onOpenThemes}>
              Change theme
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}

function DefaultMemory({
  settings,
  memory,
  onSaved
}: {
  settings: LauncherSettings
  memory: { totalMb: number; autoMb: number }
  onSaved: (settings: LauncherSettings) => void
}): React.JSX.Element {
  const range = memoryRange(memory.totalMb)
  const [custom, setCustom] = useState(settings.defaultMemoryMb !== undefined)
  const [value, setValue] = useState(settings.defaultMemoryMb ?? memory.autoMb)

  // Save a moment after the slider stops moving.
  useEffect(() => {
    const wanted = custom ? value : undefined
    if (wanted === settings.defaultMemoryMb) return
    const timer = setTimeout(() => {
      void window.firefly.launcher
        .setSettings({ ...settings, defaultMemoryMb: wanted })
        .then(onSaved)
    }, 500)
    return () => clearTimeout(timer)
  }, [custom, value, settings, onSaved])

  return (
    <div className="settings-card">
      <p className="settings-card__title">Default RAM</p>
      <p className="field__hint">
        Used by every instance left on “Auto”. An instance’s own RAM setting always wins.
      </p>
      <div className="field__toggles">
        <label className="check">
          <input type="checkbox" checked={!custom} onChange={(e) => setCustom(!e.target.checked)} />
          Let Firefly pick ({formatMemory(memory.autoMb)})
        </label>
      </div>
      {custom && (
        <div className="ram">
          <input
            type="range"
            className="ram__slider"
            min={range.min}
            max={range.max}
            step={MEMORY_STEP_MB}
            value={Math.min(Math.max(value, range.min), range.max)}
            onChange={(e) => setValue(Number(e.target.value))}
            aria-label="Default RAM"
            aria-valuetext={formatMemory(value)}
          />
          <span className="ram__value">{formatMemory(value)}</span>
        </div>
      )}
    </div>
  )
}

function updateText(update: UpdateState | null): string {
  switch (update?.state) {
    case 'dev':
      return 'Updates switch on in the installed app (not while running with npm run dev).'
    case 'checking':
      return 'Checking for updates…'
    case 'up-to-date':
      return 'You’re up to date ✓'
    case 'downloading':
      return `Downloading ${update.version}… ${update.percent}%`
    case 'ready':
      return `Version ${update.version} is ready to install.`
    case 'error':
      return 'Couldn’t check for updates just now. It’ll try again later.'
    default:
      return 'Firefly checks for updates by itself.'
  }
}

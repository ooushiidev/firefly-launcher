import { app } from 'electron'
import { autoUpdater } from 'electron-updater'
import type { UpdateState } from '../../shared/updates'

// Firefly checks GitHub Releases for a newer version, downloads it quietly,
// and installs it when you restart (or straight away if you press "Restart to update").

const SIX_HOURS = 6 * 60 * 60 * 1000

let state: UpdateState = app.isPackaged ? { state: 'idle' } : { state: 'dev' }
let notify: (state: UpdateState) => void = () => undefined

function set(next: UpdateState): void {
  state = next
  notify(next)
}

export function getUpdateState(): UpdateState {
  return state
}

export function checkForUpdates(): void {
  if (!app.isPackaged) return set({ state: 'dev' })
  if (state.state === 'checking' || state.state === 'downloading' || state.state === 'ready') return
  autoUpdater.checkForUpdates().catch(() => undefined) // errors arrive through the 'error' event
}

export function installUpdate(): void {
  if (state.state === 'ready') autoUpdater.quitAndInstall()
}

/** Starts watching for updates: a check shortly after opening, then every six hours. */
export function startUpdater(onChange: (state: UpdateState) => void): void {
  notify = onChange
  if (!app.isPackaged) return

  autoUpdater.autoDownload = true
  autoUpdater.autoInstallOnAppQuit = true
  autoUpdater.on('checking-for-update', () => set({ state: 'checking' }))
  autoUpdater.on('update-not-available', () => set({ state: 'up-to-date' }))
  autoUpdater.on('update-available', (info) =>
    set({ state: 'downloading', version: info.version, percent: 0 })
  )
  autoUpdater.on('download-progress', (progress) => {
    if (state.state === 'downloading') {
      set({ ...state, percent: Math.round(progress.percent) })
    }
  })
  autoUpdater.on('update-downloaded', (info) => set({ state: 'ready', version: info.version }))
  autoUpdater.on('error', (error) =>
    set({ state: 'error', message: error?.message?.split('\n')[0]?.slice(0, 200) ?? 'Unknown' })
  )

  setTimeout(checkForUpdates, 5_000)
  setInterval(checkForUpdates, SIX_HOURS)
}

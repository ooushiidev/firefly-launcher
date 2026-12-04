import { screen, type BrowserWindow, type Rectangle } from 'electron'
import { readFileSync, writeFileSync, renameSync, mkdirSync } from 'fs'
import { join } from 'path'
import { fireflyPaths } from '../game/paths'

// window.json: where Firefly was on screen, how big, and whether it was maximised,
// so it opens just as you left it.

export interface WindowState {
  bounds: Partial<Rectangle> & { width: number; height: number }
  maximized: boolean
}

export const DEFAULT_SIZE = { width: 1200, height: 760 }
export const MIN_SIZE = { width: 960, height: 620 }

const file = (): string => join(fireflyPaths().root, 'window.json')

const isNumber = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)

/** True if enough of the window would be on a screen you still have (e.g. no unplugged monitors). */
function onAScreen(bounds: Rectangle): boolean {
  return screen.getAllDisplays().some(({ workArea: a }) => {
    const overlapX = Math.min(bounds.x + bounds.width, a.x + a.width) - Math.max(bounds.x, a.x)
    const overlapY = Math.min(bounds.y + bounds.height, a.y + a.height) - Math.max(bounds.y, a.y)
    return overlapX >= 200 && overlapY >= 120
  })
}

/** The saved window, checked: sensible size, and only placed where you can actually see it. */
export function loadWindowState(): WindowState {
  const fallback: WindowState = { bounds: { ...DEFAULT_SIZE }, maximized: false }
  try {
    const raw = JSON.parse(readFileSync(file(), 'utf8')) as Partial<{
      x: unknown
      y: unknown
      width: unknown
      height: unknown
      maximized: unknown
    }>
    if (!isNumber(raw.width) || !isNumber(raw.height)) return fallback
    const area = screen.getPrimaryDisplay().workAreaSize
    const width = Math.round(
      Math.min(Math.max(raw.width, MIN_SIZE.width), Math.max(area.width, MIN_SIZE.width))
    )
    const height = Math.round(
      Math.min(Math.max(raw.height, MIN_SIZE.height), Math.max(area.height, MIN_SIZE.height))
    )
    const maximized = raw.maximized === true
    if (isNumber(raw.x) && isNumber(raw.y)) {
      const bounds = { x: Math.round(raw.x), y: Math.round(raw.y), width, height }
      if (onAScreen(bounds)) return { bounds, maximized }
    }
    // Off-screen (or no position saved): keep the size, let Windows centre it.
    return { bounds: { width, height }, maximized }
  } catch {
    return fallback
  }
}

function save(win: BrowserWindow): void {
  if (win.isDestroyed() || win.isMinimized()) return
  // The size it goes back to when un-maximised, plus whether it's maximised right now.
  const { x, y, width, height } = win.getNormalBounds()
  try {
    mkdirSync(fireflyPaths().root, { recursive: true })
    const data = JSON.stringify({ x, y, width, height, maximized: win.isMaximized() })
    writeFileSync(`${file()}.tmp`, data)
    renameSync(`${file()}.tmp`, file())
  } catch {
    // Not remembering the window isn't worth bothering anyone about.
  }
}

/** Saves the window's spot whenever it's moved or resized (gently), and when it closes. */
export function rememberWindow(win: BrowserWindow): void {
  let timer: NodeJS.Timeout | undefined
  const later = (): void => {
    clearTimeout(timer)
    timer = setTimeout(() => save(win), 500)
  }
  win.on('resize', later)
  win.on('move', later)
  win.on('maximize', later)
  win.on('unmaximize', later)
  win.on('close', () => {
    clearTimeout(timer)
    save(win)
  })
}

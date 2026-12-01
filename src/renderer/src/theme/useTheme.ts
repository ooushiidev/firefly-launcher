import { useCallback, useEffect, useState } from 'react'
import { DEFAULT_THEME, isThemeId, type ThemeId } from './themes'

const STORAGE_KEY = 'firefly.theme'
const DECEMBER = 11 // JavaScript counts months from 0

interface SavedTheme {
  theme: ThemeId
  /** Switch to Winter by itself every December. */
  autoWinter: boolean
  /** The year Winter last switched itself on, so it only happens once per December. */
  autoWinterYear?: number
  /** The theme to go back to when December is over. */
  beforeWinter?: ThemeId
}

function load(): SavedTheme {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const saved = JSON.parse(raw) as Partial<SavedTheme>
      return {
        theme: isThemeId(saved.theme) ? saved.theme : DEFAULT_THEME,
        autoWinter: saved.autoWinter ?? true,
        autoWinterYear: typeof saved.autoWinterYear === 'number' ? saved.autoWinterYear : undefined,
        beforeWinter: isThemeId(saved.beforeWinter) ? saved.beforeWinter : undefined
      }
    }
  } catch {
    // Saved settings unreadable: just start fresh
  }
  return { theme: DEFAULT_THEME, autoWinter: true }
}

function save(state: SavedTheme): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Not being able to save a theme isn't worth crashing over
  }
}

/**
 * Winter switches itself on once each December. If you pick another theme during
 * December, Firefly leaves it alone. When December ends, it goes back to whatever
 * you had before.
 */
function applySeasons(state: SavedTheme, now = new Date()): SavedTheme {
  if (!state.autoWinter) return state
  const year = now.getFullYear()

  if (now.getMonth() === DECEMBER) {
    if (state.autoWinterYear !== year) {
      return {
        ...state,
        theme: 'winter',
        autoWinterYear: year,
        beforeWinter: state.theme === 'winter' ? state.beforeWinter : state.theme
      }
    }
    return state
  }

  if (state.beforeWinter) {
    // December's over
    return {
      ...state,
      theme: state.theme === 'winter' ? state.beforeWinter : state.theme,
      beforeWinter: undefined
    }
  }
  return state
}

export function useTheme(): {
  theme: ThemeId
  setTheme: (theme: ThemeId) => void
  autoWinter: boolean
  setAutoWinter: (on: boolean) => void
} {
  const [state, setState] = useState<SavedTheme>(() => applySeasons(load()))

  useEffect(() => {
    save(state)
    // Put the theme on the whole page so even the scrollbars follow it
    document.documentElement.dataset.theme = state.theme
  }, [state])

  const setTheme = useCallback((theme: ThemeId) => {
    // Picking a theme yourself always wins, and cancels "go back after December"
    setState((s) => ({ ...s, theme, beforeWinter: undefined }))
  }, [])

  const setAutoWinter = useCallback((autoWinter: boolean) => {
    setState((s) => ({ ...s, autoWinter }))
  }, [])

  return { theme: state.theme, setTheme, autoWinter: state.autoWinter, setAutoWinter }
}

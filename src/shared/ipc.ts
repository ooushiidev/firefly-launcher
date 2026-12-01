import type { NewsFeed } from './news'

// Channel names shared by the main process and the preload bridge.
// Keeping them in one place means a typo can't silently break a button.
export const IPC = {
  windowMinimize: 'window:minimize',
  windowToggleMaximize: 'window:toggle-maximize',
  windowClose: 'window:close',
  windowIsMaximized: 'window:is-maximized',
  windowMaximizedChanged: 'window:maximized-changed',
  newsFetch: 'news:fetch'
} as const

// Everything the Firefly screens are allowed to ask the main process for.
// The renderer never gets raw access to Node or Electron, only this.
export interface FireflyApi {
  window: {
    minimize: () => void
    toggleMaximize: () => void
    close: () => void
    isMaximized: () => Promise<boolean>
    /** Returns a function that stops listening. */
    onMaximizedChange: (callback: (maximized: boolean) => void) => () => void
  }
  news: {
    /** The latest posts from GitHub, or null if they couldn't be fetched (e.g. offline). */
    fetch: () => Promise<NewsFeed | null>
  }
}

import type { GameStatus } from './game'
import type { GameVersion, Instance, InstancePatch, NewInstance } from './instances'
import type { NewsFeed } from './news'

// Channel names shared by the main process and the preload bridge.
// Keeping them in one place means a typo can't silently break a button.
export const IPC = {
  windowMinimize: 'window:minimize',
  windowToggleMaximize: 'window:toggle-maximize',
  windowClose: 'window:close',
  windowIsMaximized: 'window:is-maximized',
  windowMaximizedChanged: 'window:maximized-changed',
  newsFetch: 'news:fetch',
  gameLaunch: 'game:launch',
  gameGetStatus: 'game:get-status',
  gameGetLog: 'game:get-log',
  gameStatus: 'game:status',
  gameLog: 'game:log',
  gameOpenFolder: 'game:open-folder',
  instancesList: 'instances:list',
  instancesCreate: 'instances:create',
  instancesDuplicate: 'instances:duplicate',
  instancesDelete: 'instances:delete',
  instancesOpenFolder: 'instances:open-folder',
  instancesUpdate: 'instances:update',
  instancesBackupWorlds: 'instances:backup-worlds',
  instancesSize: 'instances:size',
  instancesOpenSubfolder: 'instances:open-subfolder',
  systemMemory: 'system:memory',
  versionsList: 'versions:list'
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
  game: {
    /** Downloads what the instance needs (if anything), then launches it. */
    launch: (instanceId: string) => void
    getStatus: () => Promise<GameStatus>
    /** Everything in the game log so far. */
    getLog: () => Promise<string[]>
    /** Returns a function that stops listening. */
    onStatus: (callback: (status: GameStatus) => void) => () => void
    /** New log lines, in small batches. Returns a function that stops listening. */
    onLog: (callback: (lines: string[]) => void) => () => void
    /** Opens Firefly's folder (where the game files live) in File Explorer. */
    openFolder: () => void
  }
  instances: {
    list: () => Promise<Instance[]>
    create: (input: NewInstance) => Promise<Instance>
    duplicate: (id: string) => Promise<Instance>
    /** Sends it to the Recycle Bin. */
    remove: (id: string) => Promise<void>
    openFolder: (id: string) => void
    update: (id: string, patch: InstancePatch) => Promise<Instance>
    /** Copies the worlds into a backups folder. Returns where, or null if there were no worlds. */
    backupWorlds: (id: string) => Promise<string | null>
    /** Size on disk in bytes. */
    size: (id: string) => Promise<number>
    openSubfolder: (id: string, folder: 'mods' | 'resourcepacks' | 'screenshots') => void
  }
  system: {
    /** The PC's memory, and what Firefly picks for "Auto", in MB. */
    memory: () => Promise<{ totalMb: number; autoMb: number }>
  }
  versions: {
    /** Every Minecraft version from Mojang, newest first. Throws if Mojang can't be reached. */
    list: () => Promise<GameVersion[]>
  }
}

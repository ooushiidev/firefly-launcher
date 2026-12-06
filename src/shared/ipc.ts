import type { AccountsState, SignInResult } from './accounts'
import type { CatalogCape } from './capes'
import type { ApplySkin, LibrarySkin, PickSkinResult, SkinsResult } from './skins'
import type { GameStatus } from './game'
import type { GameVersion, Instance, InstancePatch, NewInstance } from './instances'
import type { AddModsResult, InstalledMod, ModSearch, ModSearchResult } from './mods'
import type { LauncherSettings } from './settings'
import type { UpdateState } from './updates'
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
  fabricLatest: 'fabric:latest',
  modsSearch: 'mods:search',
  modsSupported: 'mods:supported',
  modsList: 'mods:list',
  modsAdd: 'mods:add',
  modsSetEnabled: 'mods:set-enabled',
  modsRemove: 'mods:remove',
  openModrinth: 'mods:open-modrinth',
  openDiscord: 'links:open-discord',
  settingsGet: 'settings:get',
  settingsSet: 'settings:set',
  appVersion: 'app:version',
  openLogs: 'app:open-logs',
  updatesGet: 'updates:get',
  updatesCheck: 'updates:check',
  updatesInstall: 'updates:install',
  updatesStatus: 'updates:status',
  accountsGet: 'accounts:get',
  accountsSignIn: 'accounts:sign-in',
  accountsSwitch: 'accounts:switch',
  accountsSignOut: 'accounts:sign-out',
  accountsChanged: 'accounts:changed',
  versionsList: 'versions:list',
  skinsLook: 'skins:look',
  skinsPick: 'skins:pick',
  skinsApply: 'skins:apply',
  skinsReset: 'skins:reset',
  skinsSetCape: 'skins:set-cape',
  skinsLibrary: 'skins:library',
  skinsLibraryRemove: 'skins:library-remove',
  wardrobeCapes: 'wardrobe:capes',
  wardrobeGetTryOn: 'wardrobe:get-try-on',
  wardrobeSetTryOn: 'wardrobe:set-try-on'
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
    openSubfolder: (id: string, folder: 'mods' | 'screenshots') => void
  }
  system: {
    /** The PC's memory, and what Firefly picks for "Auto", in MB. */
    memory: () => Promise<{ totalMb: number; autoMb: number }>
  }
  fabric: {
    /** The newest stable Fabric loader for a Minecraft version, or null if unavailable/offline. */
    latest: (minecraftVersion: string) => Promise<string | null>
  }
  mods: {
    /** Searches Fabric mods on Modrinth. Throws if Modrinth can't be reached. */
    search: (search: ModSearch) => Promise<ModSearchResult>
    /** Every Minecraft version a mod has a Fabric build for. */
    supported: (projectId: string) => Promise<string[]>
    list: (instanceId: string) => Promise<InstalledMod[]>
    /** Adds mods (and anything they need). titles: names to show, keyed by project id. */
    add: (
      instanceId: string,
      projectIds: string[],
      titles: Record<string, string>
    ) => Promise<AddModsResult>
    setEnabled: (instanceId: string, file: string, enabled: boolean) => Promise<void>
    /** Sends a mod to the Recycle Bin. */
    remove: (instanceId: string, file: string) => Promise<void>
    /** Opens a mod's page on modrinth.com in the browser. */
    openPage: (slug: string) => void
  }
  launcher: {
    getSettings: () => Promise<LauncherSettings>
    setSettings: (settings: LauncherSettings) => Promise<LauncherSettings>
    /** Firefly's version, e.g. "0.1.0" */
    version: () => Promise<string>
    /** Opens Firefly's logs folder in File Explorer. */
    openLogs: () => void
  }
  updates: {
    get: () => Promise<UpdateState>
    check: () => void
    /** Restarts Firefly to install a downloaded update. */
    install: () => void
    /** Returns a function that stops listening. */
    onStatus: (callback: (state: UpdateState) => void) => () => void
  }
  accounts: {
    /** Signed-in accounts (names, ids, skins: never tokens) */
    get: () => Promise<AccountsState>
    /** Opens the Microsoft login pop-up and adds the account. */
    signIn: () => Promise<SignInResult>
    switchTo: (id: string) => Promise<void>
    signOut: (id: string) => Promise<void>
    /** Returns a function that stops listening. */
    onChange: (callback: (state: AccountsState) => void) => () => void
  }
  links: {
    /** Opens the community Discord invite in the browser (if one is set). */
    openDiscord: () => void
    /** True if a Discord invite link has been set. */
    hasDiscord: boolean
  }
  skins: {
    /** What you're wearing + the capes you own (needs the internet) */
    look: () => Promise<SkinsResult>
    /** Opens a file picker for a skin PNG and checks it */
    pick: () => Promise<PickSkinResult>
    /** Uploads a skin to Mojang and saves it to the library */
    apply: (skin: ApplySkin) => Promise<SkinsResult>
    /** Back to a default skin */
    reset: () => Promise<SkinsResult>
    /** Wear one of your capes, or none (null) */
    setCape: (capeId: string | null) => Promise<SkinsResult>
    library: () => Promise<LibrarySkin[]>
    removeFromLibrary: (id: string) => Promise<LibrarySkin[]>
  }
  wardrobe: {
    /** The official capes to try on (pictures fetched from Mojang; needs the internet) */
    capes: () => Promise<CatalogCape[]>
    /** The cape you're trying on (its texture id), or null */
    getTryOn: () => Promise<string | null>
    setTryOn: (key: string | null) => Promise<string | null>
  }
  versions: {
    /** Every Minecraft version from Mojang, newest first. Throws if Mojang can't be reached. */
    list: () => Promise<GameVersion[]>
  }
}

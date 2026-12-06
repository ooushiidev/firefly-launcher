import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron'
import type { GameStatus } from '../shared/game'
import type { UpdateState } from '../shared/updates'
import type { AccountsState } from '../shared/accounts'
import { IPC, type FireflyApi } from '../shared/ipc'
import { DISCORD_INVITE, isDiscordInvite } from '../shared/links'

/** Listen to a channel from the main process; returns a function that stops listening. */
function subscribe<T>(channel: string, callback: (value: T) => void): () => void {
  const listener = (_event: IpcRendererEvent, value: T): void => callback(value)
  ipcRenderer.on(channel, listener)
  return () => ipcRenderer.removeListener(channel, listener)
}

// The bridge between Firefly's screens and the main process.
// Only these specific actions are exposed. The screens can't reach anything else.
const firefly: FireflyApi = {
  window: {
    minimize: () => ipcRenderer.send(IPC.windowMinimize),
    toggleMaximize: () => ipcRenderer.send(IPC.windowToggleMaximize),
    close: () => ipcRenderer.send(IPC.windowClose),
    isMaximized: () => ipcRenderer.invoke(IPC.windowIsMaximized),
    onMaximizedChange: (callback) => subscribe<boolean>(IPC.windowMaximizedChanged, callback)
  },
  news: {
    fetch: () => ipcRenderer.invoke(IPC.newsFetch)
  },
  game: {
    launch: (instanceId) => ipcRenderer.send(IPC.gameLaunch, instanceId),
    getStatus: () => ipcRenderer.invoke(IPC.gameGetStatus),
    getLog: () => ipcRenderer.invoke(IPC.gameGetLog),
    onStatus: (callback) => subscribe<GameStatus>(IPC.gameStatus, callback),
    onLog: (callback) => subscribe<string[]>(IPC.gameLog, callback),
    openFolder: () => ipcRenderer.send(IPC.gameOpenFolder)
  },
  instances: {
    list: () => ipcRenderer.invoke(IPC.instancesList),
    create: (input) => ipcRenderer.invoke(IPC.instancesCreate, input),
    duplicate: (id) => ipcRenderer.invoke(IPC.instancesDuplicate, id),
    remove: (id) => ipcRenderer.invoke(IPC.instancesDelete, id),
    openFolder: (id) => ipcRenderer.send(IPC.instancesOpenFolder, id),
    update: (id, patch) => ipcRenderer.invoke(IPC.instancesUpdate, id, patch),
    backupWorlds: (id) => ipcRenderer.invoke(IPC.instancesBackupWorlds, id),
    size: (id) => ipcRenderer.invoke(IPC.instancesSize, id),
    openSubfolder: (id, folder) => ipcRenderer.send(IPC.instancesOpenSubfolder, id, folder)
  },
  system: {
    memory: () => ipcRenderer.invoke(IPC.systemMemory)
  },
  fabric: {
    latest: (version) => ipcRenderer.invoke(IPC.fabricLatest, version)
  },
  mods: {
    search: (search) => ipcRenderer.invoke(IPC.modsSearch, search),
    supported: (projectId) => ipcRenderer.invoke(IPC.modsSupported, projectId),
    list: (instanceId) => ipcRenderer.invoke(IPC.modsList, instanceId),
    add: (instanceId, projectIds, titles) =>
      ipcRenderer.invoke(IPC.modsAdd, instanceId, projectIds, titles),
    setEnabled: (instanceId, file, enabled) =>
      ipcRenderer.invoke(IPC.modsSetEnabled, instanceId, file, enabled),
    remove: (instanceId, file) => ipcRenderer.invoke(IPC.modsRemove, instanceId, file),
    openPage: (slug) => ipcRenderer.send(IPC.openModrinth, slug)
  },
  launcher: {
    getSettings: () => ipcRenderer.invoke(IPC.settingsGet),
    setSettings: (settings) => ipcRenderer.invoke(IPC.settingsSet, settings),
    version: () => ipcRenderer.invoke(IPC.appVersion),
    openLogs: () => ipcRenderer.send(IPC.openLogs)
  },
  updates: {
    get: () => ipcRenderer.invoke(IPC.updatesGet),
    check: () => ipcRenderer.send(IPC.updatesCheck),
    install: () => ipcRenderer.send(IPC.updatesInstall),
    onStatus: (callback) => subscribe<UpdateState>(IPC.updatesStatus, callback)
  },
  accounts: {
    get: () => ipcRenderer.invoke(IPC.accountsGet),
    signIn: () => ipcRenderer.invoke(IPC.accountsSignIn),
    switchTo: (id) => ipcRenderer.invoke(IPC.accountsSwitch, id),
    signOut: (id) => ipcRenderer.invoke(IPC.accountsSignOut, id),
    onChange: (callback) => subscribe<AccountsState>(IPC.accountsChanged, callback)
  },
  links: {
    openDiscord: () => ipcRenderer.send(IPC.openDiscord),
    hasDiscord: isDiscordInvite(DISCORD_INVITE)
  },
  versions: {
    list: () => ipcRenderer.invoke(IPC.versionsList)
  },
  wardrobe: {
    capes: () => ipcRenderer.invoke(IPC.wardrobeCapes),
    getTryOn: () => ipcRenderer.invoke(IPC.wardrobeGetTryOn),
    setTryOn: (key) => ipcRenderer.invoke(IPC.wardrobeSetTryOn, key)
  },
  skins: {
    look: () => ipcRenderer.invoke(IPC.skinsLook),
    pick: () => ipcRenderer.invoke(IPC.skinsPick),
    apply: (skin) => ipcRenderer.invoke(IPC.skinsApply, skin),
    reset: () => ipcRenderer.invoke(IPC.skinsReset),
    setCape: (capeId) => ipcRenderer.invoke(IPC.skinsSetCape, capeId),
    library: () => ipcRenderer.invoke(IPC.skinsLibrary),
    removeFromLibrary: (id) => ipcRenderer.invoke(IPC.skinsLibraryRemove, id)
  }
}

contextBridge.exposeInMainWorld('firefly', firefly)

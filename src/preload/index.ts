import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron'
import type { GameStatus } from '../shared/game'
import { IPC, type FireflyApi } from '../shared/ipc'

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
    testLaunch: () => ipcRenderer.send(IPC.gameTestLaunch),
    getStatus: () => ipcRenderer.invoke(IPC.gameGetStatus),
    getLog: () => ipcRenderer.invoke(IPC.gameGetLog),
    onStatus: (callback) => subscribe<GameStatus>(IPC.gameStatus, callback),
    onLog: (callback) => subscribe<string[]>(IPC.gameLog, callback),
    openFolder: () => ipcRenderer.send(IPC.gameOpenFolder)
  }
}

contextBridge.exposeInMainWorld('firefly', firefly)

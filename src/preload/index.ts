import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron'
import { IPC, type FireflyApi } from '../shared/ipc'

// The bridge between Firefly's screens and the main process.
// Only these specific actions are exposed. The screens can't reach anything else.
const firefly: FireflyApi = {
  window: {
    minimize: () => ipcRenderer.send(IPC.windowMinimize),
    toggleMaximize: () => ipcRenderer.send(IPC.windowToggleMaximize),
    close: () => ipcRenderer.send(IPC.windowClose),
    isMaximized: () => ipcRenderer.invoke(IPC.windowIsMaximized),
    onMaximizedChange: (callback) => {
      const listener = (_event: IpcRendererEvent, maximized: boolean): void => callback(maximized)
      ipcRenderer.on(IPC.windowMaximizedChanged, listener)
      return () => ipcRenderer.removeListener(IPC.windowMaximizedChanged, listener)
    }
  },
  news: {
    fetch: () => ipcRenderer.invoke(IPC.newsFetch)
  }
}

contextBridge.exposeInMainWorld('firefly', firefly)

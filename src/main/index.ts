import {
  app,
  BrowserWindow,
  dialog,
  ipcMain,
  net,
  shell,
  type IpcMainEvent,
  type IpcMainInvokeEvent
} from 'electron'
import icon from '../../resources/icon.png?asset'
import { basename, join } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import { IPC } from '../shared/ipc'
import { cleanFeed, NEWS_URL, type NewsFeed } from '../shared/news'
import { mkdir, readFile, stat } from 'fs/promises'
import { fireflyPaths } from './game/paths'
import { GameSession } from './game/session'
import { latestFabricLoader } from './game/fabric'
import { applySettings, createWithLoader } from './instances/settings'
import { addMods, listMods, removeMod, setModEnabled } from './mods/installed'
import { searchMods, supportedGameVersions } from './mods/modrinth'
import { cleanModSearch, isModFile, isProjectId } from '../shared/mods'
import { DISCORD_INVITE, isDiscordInvite } from '../shared/links'
import { readSettings, writeSettings } from './launcher/settings'
import { cleanSettings } from '../shared/settings'
import { isAccountId } from '../shared/accounts'
import { signIn } from './accounts/service'
import { accountsState, removeAccount, setActiveAccount } from './accounts/store'
import { applySkin, getLook, resetSkin, setCape } from './skins/service'
import { listLibrary, removeFromLibrary } from './skins/library'
import { capeCatalog, getTryOn, setTryOn } from './skins/wardrobe'
import { isOfficialCapeKey } from '../shared/capes'
import {
  cleanSkinName,
  isCapeId,
  isLibraryId,
  isSkinPng,
  isSkinVariant,
  MAX_SKIN_BYTES,
  SKIN_PROBLEMS,
  type SkinsResult
} from '../shared/skins'
import { checkForUpdates, getUpdateState, installUpdate, startUpdater } from './launcher/updater'
import { loadWindowState, MIN_SIZE, rememberWindow } from './launcher/windowState'
import { listGameVersions } from './game/versions'
import { totalmem } from 'os'
import { defaultMemoryMb } from './game/helpers'
import {
  addPlaytime,
  backupWorlds,
  instanceSize,
  isSubfolder,
  openInstanceSubfolder,
  adoptTestLaunch,
  deleteInstance,
  duplicateInstance,
  getInstance,
  listInstances,
  markPlayed,
  openInstanceFolder
} from './instances/store'
import { cleanInstancePatch, cleanNewInstance, isValidId } from '../shared/instances'
import { isBusy } from '../shared/game'

let mainWindow: BrowserWindow | null = null

/** Brings Firefly's window back, even if it was hidden or minimised. */
function showMainWindow(): void {
  if (!mainWindow) return
  if (mainWindow.isMinimized()) mainWindow.restore()
  mainWindow.show()
  mainWindow.focus()
}

// Looks after downloading and launching the game. Firefly hides while you play
// and pops back when the game closes.
const game = new GameSession({
  onStatus: (status) => mainWindow?.webContents.send(IPC.gameStatus, status),
  onLog: (lines) => mainWindow?.webContents.send(IPC.gameLog, lines),
  hideWindow: () => mainWindow?.hide(),
  showWindow: showMainWindow,
  onLaunched: (id) => void markPlayed(id).catch(() => undefined),
  onExited: (id, ms) => void addPlaytime(id, ms).catch(() => undefined)
})

/** True if this instance is being set up or played right now (so it mustn't be moved or deleted). */
function inUse(id: string): boolean {
  const status = game.getStatus()
  return status.instanceId === id && isBusy(status.stage)
}

function createWindow(): void {
  // Opens where you left it: same spot, same size, maximised if it was.
  const saved = loadWindowState()
  mainWindow = new BrowserWindow({
    ...saved.bounds,
    minWidth: MIN_SIZE.width,
    minHeight: MIN_SIZE.height,
    show: false,
    frame: false, // Firefly draws its own cosy title bar
    icon, // the firefly logo in the taskbar
    backgroundColor: '#241F14', // matches the app background, so no white flash on open
    title: 'Firefly Launcher',
    autoHideMenuBar: true,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      spellcheck: false
    }
  })

  mainWindow.on('ready-to-show', () => {
    if (saved.maximized) mainWindow?.maximize()
    mainWindow?.show()
  })
  rememberWindow(mainWindow)

  // Let the title bar know when to swap the maximise / restore icon.
  const sendMaximized = (): void => {
    mainWindow?.webContents.send(IPC.windowMaximizedChanged, mainWindow.isMaximized())
  }
  mainWindow.on('maximize', sendMaximized)
  mainWindow.on('unmaximize', sendMaximized)

  // Links never open inside Firefly. Normal web links open in the browser instead.
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (isSafeExternalUrl(url)) shell.openExternal(url)
    return { action: 'deny' }
  })

  // Firefly's window only ever shows Firefly's own pages.
  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (!isAppUrl(url)) event.preventDefault()
  })

  mainWindow.on('closed', () => {
    mainWindow = null
  })

  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

function isSafeExternalUrl(url: string): boolean {
  try {
    return new URL(url).protocol === 'https:'
  } catch {
    return false
  }
}

function isAppUrl(url: string): boolean {
  const devUrl = process.env['ELECTRON_RENDERER_URL']
  if (is.dev && devUrl && url.startsWith(devUrl)) return true
  return url.startsWith('file://')
}

/** Only accept messages that come from Firefly's own window. */
function fromMainWindow(event: IpcMainEvent | IpcMainInvokeEvent): boolean {
  return mainWindow !== null && event.sender === mainWindow.webContents
}

/**
 * Fetches the "What's new" posts from GitHub. Only ever this one fixed address,
 * with a short time limit, and the result is checked before the screens see it.
 */
async function fetchNews(): Promise<NewsFeed | null> {
  try {
    const response = await net.fetch(NEWS_URL, {
      cache: 'no-store',
      signal: AbortSignal.timeout(8000)
    })
    if (!response.ok) return null
    const text = await response.text()
    if (text.length > 512 * 1024) return null // far bigger than any real news file
    return cleanFeed(JSON.parse(text))
  } catch {
    return null // offline, GitHub down, or a typo in news.json: just show the saved posts
  }
}

function registerIpc(): void {
  ipcMain.on(IPC.windowMinimize, (event) => {
    if (fromMainWindow(event)) mainWindow?.minimize()
  })

  ipcMain.on(IPC.windowToggleMaximize, (event) => {
    if (!fromMainWindow(event) || !mainWindow) return
    if (mainWindow.isMaximized()) mainWindow.unmaximize()
    else mainWindow.maximize()
  })

  ipcMain.on(IPC.windowClose, (event) => {
    if (fromMainWindow(event)) mainWindow?.close()
  })

  ipcMain.handle(IPC.windowIsMaximized, (event) => {
    return fromMainWindow(event) ? (mainWindow?.isMaximized() ?? false) : false
  })

  ipcMain.handle(IPC.newsFetch, (event) => {
    return fromMainWindow(event) ? fetchNews() : null
  })

  ipcMain.on(IPC.gameLaunch, async (event, id: unknown) => {
    if (!fromMainWindow(event) || !isValidId(id)) return
    const instance = await getInstance(id)
    if (instance) void game.launch(instance)
  })

  ipcMain.handle(IPC.instancesList, (event) => (fromMainWindow(event) ? listInstances() : []))

  ipcMain.handle(IPC.instancesCreate, (event, raw: unknown) => {
    if (!fromMainWindow(event)) throw new Error('Not allowed')
    const input = cleanNewInstance(raw)
    if (!input) throw new Error('That instance info looks wrong')
    return createWithLoader(input)
  })

  ipcMain.handle(IPC.instancesDuplicate, (event, id: unknown) => {
    if (!fromMainWindow(event) || !isValidId(id)) throw new Error('Not allowed')
    if (inUse(id)) throw new Error('Close the game before duplicating this instance')
    return duplicateInstance(id)
  })

  ipcMain.handle(IPC.instancesDelete, (event, id: unknown) => {
    if (!fromMainWindow(event) || !isValidId(id)) throw new Error('Not allowed')
    if (inUse(id)) throw new Error('Close the game before deleting this instance')
    return deleteInstance(id)
  })

  ipcMain.on(IPC.instancesOpenFolder, (event, id: unknown) => {
    if (fromMainWindow(event) && isValidId(id)) void openInstanceFolder(id)
  })

  ipcMain.handle(IPC.instancesUpdate, (event, id: unknown, raw: unknown) => {
    if (!fromMainWindow(event) || !isValidId(id)) throw new Error('Not allowed')
    const patch = cleanInstancePatch(raw)
    if (!patch) throw new Error('Those changes look wrong')
    if ((patch.version || patch.loader || patch.updateFabric) && inUse(id)) {
      throw new Error('Close the game before changing version')
    }
    return applySettings(id, patch)
  })

  ipcMain.handle(IPC.instancesBackupWorlds, (event, id: unknown) => {
    if (!fromMainWindow(event) || !isValidId(id)) throw new Error('Not allowed')
    if (inUse(id)) throw new Error('Close the game before backing up')
    return backupWorlds(id)
  })

  ipcMain.handle(IPC.instancesSize, (event, id: unknown) => {
    if (!fromMainWindow(event) || !isValidId(id)) return 0
    return instanceSize(id)
  })

  ipcMain.on(IPC.instancesOpenSubfolder, (event, id: unknown, folder: unknown) => {
    if (fromMainWindow(event) && isValidId(id) && isSubfolder(folder)) {
      void openInstanceSubfolder(id, folder)
    }
  })

  ipcMain.handle(IPC.systemMemory, (event) => {
    const total = totalmem()
    return fromMainWindow(event)
      ? { totalMb: Math.floor(total / 1024 / 1024), autoMb: defaultMemoryMb(total) }
      : { totalMb: 0, autoMb: 0 }
  })

  ipcMain.handle(IPC.fabricLatest, async (event, version: unknown) => {
    if (
      !fromMainWindow(event) ||
      typeof version !== 'string' ||
      !/^[\w.\- ]{1,64}$/.test(version)
    ) {
      return null
    }
    return latestFabricLoader(version).catch(() => null)
  })

  ipcMain.handle(IPC.modsSearch, (event, raw: unknown) => {
    const search = cleanModSearch(raw)
    if (!fromMainWindow(event) || !search) throw new Error('Not allowed')
    return searchMods(search)
  })

  ipcMain.handle(IPC.modsSupported, (event, projectId: unknown) => {
    if (!fromMainWindow(event) || !isProjectId(projectId)) throw new Error('Not allowed')
    return supportedGameVersions(projectId)
  })

  ipcMain.handle(IPC.modsList, (event, id: unknown) => {
    return fromMainWindow(event) && isValidId(id) ? listMods(id) : []
  })

  ipcMain.handle(IPC.modsAdd, async (event, id: unknown, ids: unknown, titles: unknown) => {
    if (!fromMainWindow(event) || !isValidId(id) || !Array.isArray(ids)) {
      throw new Error('Not allowed')
    }
    const instance = await getInstance(id)
    if (!instance) throw new Error('That instance no longer exists')
    const names: Record<string, string> = {}
    if (titles && typeof titles === 'object') {
      for (const [key, value] of Object.entries(titles as Record<string, unknown>)) {
        if (isProjectId(key) && typeof value === 'string') names[key] = value.slice(0, 100)
      }
    }
    return addMods(instance, ids.filter(isProjectId), names)
  })

  ipcMain.handle(IPC.modsSetEnabled, (event, id: unknown, file: unknown, enabled: unknown) => {
    if (
      !fromMainWindow(event) ||
      !isValidId(id) ||
      !isModFile(file) ||
      typeof enabled !== 'boolean'
    ) {
      throw new Error('Not allowed')
    }
    if (inUse(id)) throw new Error('Close the game before switching mods on or off')
    return setModEnabled(id, file, enabled)
  })

  ipcMain.handle(IPC.modsRemove, (event, id: unknown, file: unknown) => {
    if (!fromMainWindow(event) || !isValidId(id) || !isModFile(file)) throw new Error('Not allowed')
    if (inUse(id)) throw new Error('Close the game before removing mods')
    return removeMod(id, file)
  })

  ipcMain.on(IPC.openModrinth, (event, slug: unknown) => {
    if (fromMainWindow(event) && typeof slug === 'string' && /^[\w-]{1,80}$/.test(slug)) {
      void shell.openExternal(`https://modrinth.com/mod/${slug}`)
    }
  })

  ipcMain.on(IPC.openDiscord, (event) => {
    if (fromMainWindow(event) && isDiscordInvite(DISCORD_INVITE)) {
      void shell.openExternal(DISCORD_INVITE)
    }
  })

  ipcMain.handle(IPC.settingsGet, (event) => (fromMainWindow(event) ? readSettings() : {}))
  ipcMain.handle(IPC.settingsSet, (event, raw: unknown) => {
    if (!fromMainWindow(event)) throw new Error('Not allowed')
    return writeSettings(cleanSettings(raw))
  })
  ipcMain.handle(IPC.appVersion, (event) => (fromMainWindow(event) ? app.getVersion() : ''))
  ipcMain.on(IPC.openLogs, async (event) => {
    if (!fromMainWindow(event)) return
    const { logs } = fireflyPaths()
    await mkdir(logs, { recursive: true })
    void shell.openPath(logs)
  })
  ipcMain.handle(IPC.updatesGet, (event) => (fromMainWindow(event) ? getUpdateState() : null))
  ipcMain.on(IPC.updatesCheck, (event) => {
    if (fromMainWindow(event)) checkForUpdates()
  })
  ipcMain.on(IPC.updatesInstall, (event) => {
    if (fromMainWindow(event)) installUpdate()
  })

  const accountsChanged = async (): Promise<void> => {
    mainWindow?.webContents.send(IPC.accountsChanged, await accountsState())
  }
  ipcMain.handle(IPC.accountsGet, (event) =>
    fromMainWindow(event) ? accountsState() : { accounts: [], activeId: null }
  )
  let signingIn = false
  ipcMain.handle(IPC.accountsSignIn, async (event) => {
    if (!fromMainWindow(event)) throw new Error('Not allowed')
    if (signingIn) return { ok: false, cancelled: true }
    signingIn = true
    try {
      const result = await signIn(mainWindow)
      if (result.ok) await accountsChanged()
      return result
    } finally {
      signingIn = false
    }
  })
  ipcMain.handle(IPC.accountsSwitch, async (event, id: unknown) => {
    if (!fromMainWindow(event) || !isAccountId(id)) throw new Error('Not allowed')
    await setActiveAccount(id)
    await accountsChanged()
  })
  ipcMain.handle(IPC.accountsSignOut, async (event, id: unknown) => {
    if (!fromMainWindow(event) || !isAccountId(id)) throw new Error('Not allowed')
    await removeAccount(id)
    await accountsChanged()
  })

  ipcMain.handle(IPC.versionsList, (event) => (fromMainWindow(event) ? listGameVersions() : []))

  // Skins & capes: one change at a time, and the sidebar face follows along.
  let changingLook = false
  const lookChange = async (change: () => Promise<SkinsResult>): Promise<SkinsResult> => {
    if (changingLook) {
      return {
        ok: false,
        error: { title: 'One moment', message: 'Still saving your last change.' }
      }
    }
    changingLook = true
    try {
      const result = await change()
      await accountsChanged()
      return result
    } finally {
      changingLook = false
    }
  }
  ipcMain.handle(IPC.skinsLook, async (event) => {
    if (!fromMainWindow(event)) throw new Error('Not allowed')
    const result = await getLook()
    await accountsChanged()
    return result
  })
  ipcMain.handle(IPC.skinsPick, async (event) => {
    if (!fromMainWindow(event) || !mainWindow) throw new Error('Not allowed')
    const picked = await dialog.showOpenDialog(mainWindow, {
      title: 'Pick a skin',
      filters: [{ name: 'Minecraft skin', extensions: ['png'] }],
      properties: ['openFile']
    })
    const path = picked.filePaths[0]
    if (picked.canceled || !path) return { ok: false, cancelled: true }
    try {
      if ((await stat(path)).size > MAX_SKIN_BYTES) throw new Error('too big')
      const bytes = await readFile(path)
      if (!isSkinPng(bytes)) throw new Error('not a skin')
      return {
        ok: true,
        image: `data:image/png;base64,${bytes.toString('base64')}`,
        name: cleanSkinName(basename(path))
      }
    } catch {
      return { ok: false, error: SKIN_PROBLEMS.notASkin }
    }
  })
  ipcMain.handle(IPC.skinsApply, (event, raw: unknown) => {
    const input = raw as { image?: unknown; variant?: unknown; name?: unknown } | null
    if (!fromMainWindow(event) || !input || !isSkinVariant(input.variant)) {
      throw new Error('Not allowed')
    }
    const { image, variant, name } = input
    return lookChange(() => applySkin({ image: String(image), variant, name: cleanSkinName(name) }))
  })
  ipcMain.handle(IPC.skinsReset, (event) => {
    if (!fromMainWindow(event)) throw new Error('Not allowed')
    return lookChange(resetSkin)
  })
  ipcMain.handle(IPC.skinsSetCape, (event, capeId: unknown) => {
    if (!fromMainWindow(event) || (capeId !== null && !isCapeId(capeId))) {
      throw new Error('Not allowed')
    }
    return lookChange(() => setCape(capeId))
  })
  // Wardrobe: official capes, tried on your own screen only.
  ipcMain.handle(IPC.wardrobeCapes, (event) => (fromMainWindow(event) ? capeCatalog() : []))
  ipcMain.handle(IPC.wardrobeGetTryOn, (event) => (fromMainWindow(event) ? getTryOn() : null))
  ipcMain.handle(IPC.wardrobeSetTryOn, (event, key: unknown) => {
    if (!fromMainWindow(event) || (key !== null && !isOfficialCapeKey(key))) {
      throw new Error('Not allowed')
    }
    return setTryOn(key)
  })
  ipcMain.handle(IPC.skinsLibrary, (event) => (fromMainWindow(event) ? listLibrary() : []))
  ipcMain.handle(IPC.skinsLibraryRemove, async (event, id: unknown) => {
    if (!fromMainWindow(event) || !isLibraryId(id)) throw new Error('Not allowed')
    await removeFromLibrary(id)
    return listLibrary()
  })

  ipcMain.handle(IPC.gameGetStatus, (event) => {
    return fromMainWindow(event) ? game.getStatus() : { stage: 'idle' }
  })

  ipcMain.handle(IPC.gameGetLog, (event) => {
    return fromMainWindow(event) ? game.getLog() : []
  })

  ipcMain.on(IPC.gameOpenFolder, async (event) => {
    if (!fromMainWindow(event)) return
    const { root } = fireflyPaths()
    await mkdir(root, { recursive: true })
    void shell.openPath(root)
  })
}

// Only one Firefly open at a time. Opening it again just brings the existing window forward.
if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  app.on('second-instance', showMainWindow)

  app.whenReady().then(async () => {
    electronApp.setAppUserModelId('com.ooushiidev.firefly')

    // F12 opens DevTools while developing; reload shortcuts are disabled in the real app.
    app.on('browser-window-created', (_, window) => {
      optimizer.watchWindowShortcuts(window)
    })

    registerIpc()
    // Turn the old Test launch world into a real instance (only does anything once).
    await adoptTestLaunch().catch(() => undefined)
    createWindow()
    startUpdater((state) => mainWindow?.webContents.send(IPC.updatesStatus, state))
  })

  app.on('window-all-closed', () => {
    app.quit()
  })
}

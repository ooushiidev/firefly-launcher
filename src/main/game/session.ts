import { createMinecraftProcessWatcher, launch, Version, type ResolvedVersion } from '@xmcl/core'
import { installLibrariesTask, installTask } from '@xmcl/installer'
import type { ChildProcess } from 'child_process'
import { createWriteStream, type WriteStream } from 'fs'
import { mkdir } from 'fs/promises'
import { totalmem } from 'os'
import { join } from 'path'
import { isBusy, type FriendlyError, type GameStage, type GameStatus } from '../../shared/game'
import type { Instance } from '../../shared/instances'
import { instanceFolder, updateInstance } from '../instances/store'
import { crashError, toFriendlyError } from './errors'
import { createLineSplitter, defaultMemoryMb, formatBytes } from './helpers'
import { AuthError } from '../accounts/microsoft'
import { launchAuth } from '../accounts/service'
import { ensureJava } from './java'
import { fireflyPaths } from './paths'
import {
  addFabricApi,
  ensureFabricProfile,
  FABRIC_API_ID,
  fabricVersionId,
  hasFabricApi
} from './fabric'
import { rememberMod } from '../mods/installed'
import { getMojangVersions } from './versions'
import { readSettings } from '../launcher/settings'

const MAX_LOG_LINES = 5000
/** If the game never says its window is open, assume it is after this long. */
const WINDOW_READY_FALLBACK_MS = 30_000

export interface SessionHooks {
  onStatus: (status: GameStatus) => void
  onLog: (lines: string[]) => void
  hideWindow: () => void
  showWindow: () => void
  /** Called once the game has actually started, so "last played" can be updated. */
  onLaunched: (instanceId: string) => void
  /** Called when the game closes, with how long it was open (for playtime). */
  onExited: (instanceId: string, playedMs: number) => void
}

/**
 * Looks after one game at a time: downloading, launching, the game log, and
 * hiding Firefly while you play. The screens only ever see its status and log.
 */
export class GameSession {
  private status: GameStatus = { stage: 'idle' }
  private log: string[] = []
  private pendingLines: string[] = []
  private logTimer: NodeJS.Timeout | undefined
  private logFile: WriteStream | undefined
  private lastProgressSent = 0

  constructor(private readonly hooks: SessionHooks) {}

  getStatus(): GameStatus {
    return this.status
  }

  getLog(): string[] {
    return [...this.log]
  }

  /** Downloads anything the instance's version needs, then launches it. One game at a time. */
  async launch(instance: Instance): Promise<void> {
    if (isBusy(this.status.stage)) return
    const paths = fireflyPaths()
    const base = { instanceId: instance.id, version: instance.version }
    let stage: GameStage = 'preparing'

    this.log = []
    this.pendingLines = []
    this.setStatus({ ...base, stage, detail: 'Getting ready…' })

    try {
      await mkdir(paths.logs, { recursive: true })
      this.logFile = createWriteStream(join(paths.logs, 'game-latest.log'), { flags: 'w' })
      this.note(`Launching "${instance.name}" (${instance.version})`)

      // Sign in first, so a logged-out player finds out straight away (not after a big download).
      this.setStatus({ ...base, stage, detail: 'Signing in…' })
      const player = await launchAuth()
      this.note(
        player.offline
          ? `Couldn't reach Microsoft, playing as ${player.name} (singleplayer only until you're back online)`
          : `Signed in as ${player.name}`
      )

      stage = 'downloading-game'
      this.setStatus({ ...base, stage, progress: 0, detail: 'Checking game files…' })
      let version = await this.installVersion(instance.version, paths.shared, base)
      if (instance.loader === 'fabric') {
        version = await this.installFabric(instance, paths.shared, base)
      }

      stage = 'downloading-java'
      this.setStatus({ ...base, stage, progress: 0, detail: 'Checking Java…' })
      const javaPath = await ensureJava(version, paths.java, (done, total) =>
        this.progress('downloading-java', base, done, total)
      )
      this.note(`Using Java at ${javaPath}`)

      stage = 'launching'
      this.setStatus({ ...base, stage, detail: 'Opening Minecraft…' })
      const gamePath = instanceFolder(instance.id)
      await mkdir(gamePath, { recursive: true })
      const memory =
        instance.memoryMb ?? (await readSettings()).defaultMemoryMb ?? defaultMemoryMb(totalmem())
      this.note(`Starting with ${memory} MB of RAM`)

      const game = await launch({
        gamePath,
        resourcePath: paths.shared,
        javaPath,
        version,
        gameProfile: { name: player.name, id: player.id },
        accessToken: player.accessToken,
        // Microsoft accounts are "msa" (the engine's types are from before Microsoft accounts).
        userType: 'msa' as 'mojang',
        launcherName: 'Firefly',
        launcherBrand: 'Firefly',
        versionType: 'Firefly',
        minMemory: 512,
        maxMemory: memory,
        extraExecOption: { windowsHide: true } // no black console window
      })
      this.hooks.onLaunched(instance.id)
      this.watch(game, base)
    } catch (error) {
      this.note(`Stopped while ${stage}: ${error instanceof Error ? error.message : String(error)}`)
      if (error instanceof AuthError) {
        this.fail(
          {
            title: error.friendly.title,
            message: error.friendly.message,
            details: `While: signing in\n${error.friendly.title}`,
            action: error.needsSignIn ? 'sign-in' : undefined
          },
          base
        )
      } else {
        this.fail(toFriendlyError(error, stage), base)
      }
    }
  }

  /**
   * Sets up Fabric on top of the normal game: Fabric's version file, its libraries, and
   * (once per Minecraft version) Fabric API in the mods folder. Works offline if it's all there.
   */
  private async installFabric(
    instance: Instance,
    shared: string,
    base: Pick<GameStatus, 'instanceId' | 'version'>
  ): Promise<ResolvedVersion> {
    if (!instance.loaderVersion) throw new Error('This instance has no Fabric version saved')
    this.setStatus({
      ...base,
      stage: 'downloading-game',
      progress: 0,
      detail: 'Setting up Fabric…'
    })
    let version: ResolvedVersion
    try {
      const id = await ensureFabricProfile(instance.version, instance.loaderVersion, shared)
      version = await Version.parse(shared, id)
      const libraries = installLibrariesTask(version)
      await libraries.startAndWait({
        onUpdate: () => this.progress('downloading-game', base, libraries.progress, libraries.total)
      })
      this.note(`Fabric ${instance.loaderVersion} ready`)
    } catch (error) {
      try {
        version = await Version.parse(
          shared,
          fabricVersionId(instance.version, instance.loaderVersion)
        )
        this.note("Couldn't check Fabric for updates, using the files already downloaded")
      } catch {
        throw error
      }
    }

    if (instance.autoFabricApi) await this.addFabricApi(instance)
    return version
  }

  /** Adds Fabric API to the mods folder. Never blocks playing if it can't. */
  private async addFabricApi(instance: Instance): Promise<void> {
    const mods = join(instanceFolder(instance.id), 'mods')
    try {
      // Someone added their own already (and Firefly never added one): leave it be.
      if (!instance.fabricApiFile && (await hasFabricApi(mods))) {
        await updateInstance(instance.id, { autoFabricApi: false })
        return
      }
      this.setStatus({
        instanceId: instance.id,
        version: instance.version,
        stage: 'downloading-game',
        detail: 'Adding Fabric API…'
      })
      const file = await addFabricApi(instance.version, mods, instance.fabricApiFile)
      if (file) {
        await updateInstance(instance.id, { autoFabricApi: false, fabricApiFile: file })
        await rememberMod(
          instance.id,
          file,
          { projectId: FABRIC_API_ID, title: 'Fabric API' },
          instance.fabricApiFile
        ).catch(() => undefined)
        this.note(`Added ${file}`)
      } else {
        this.note(`Fabric API isn't out for ${instance.version} yet, so it was skipped`)
      }
    } catch (error) {
      this.note(
        `Couldn't add Fabric API this time (${error instanceof Error ? error.message : 'unknown'}), will try again next launch`
      )
    }
  }

  /**
   * Downloads (or checks) a version's files. If Mojang can't be reached but the version is
   * already downloaded, it carries on with what's there, so you can still play offline.
   */
  private async installVersion(
    id: string,
    minecraft: string,
    base: Pick<GameStatus, 'instanceId' | 'version'>
  ): Promise<ResolvedVersion> {
    try {
      const list = await getMojangVersions()
      const meta = list.versions.find((v) => v.id === id)
      if (!meta) throw new Error(`Version ${id} wasn't in Mojang's list`)
      const install = installTask(meta, minecraft, { prevalidSizeOnly: true })
      const version = await install.startAndWait({
        onUpdate: () => this.progress('downloading-game', base, install.progress, install.total)
      })
      this.note('Game files ready')
      return version
    } catch (error) {
      try {
        const existing = await Version.parse(minecraft, id)
        this.note("Couldn't check for updates, using the files already downloaded")
        return existing
      } catch {
        throw error
      }
    }
  }

  /** Follows the running game: its log, when its window opens, and when it closes. */
  private watch(game: ChildProcess, base: Pick<GameStatus, 'instanceId' | 'version'>): void {
    const out = createLineSplitter((lines) => this.addLog(lines))
    const err = createLineSplitter((lines) => this.addLog(lines))
    game.stdout?.setEncoding('utf8')
    game.stderr?.setEncoding('utf8')
    game.stdout?.on('data', (chunk: string) => out.push(chunk))
    game.stderr?.on('data', (chunk: string) => err.push(chunk))

    let finished = false
    let hidden = false
    const startedAt = Date.now()
    const markRunning = (): void => {
      if (finished || this.status.stage !== 'launching') return
      this.setStatus({ ...base, stage: 'running' })
      if (!hidden) {
        hidden = true
        this.hooks.hideWindow()
      }
    }
    const fallback = setTimeout(markRunning, WINDOW_READY_FALLBACK_MS)

    const finish = (problem?: FriendlyError): void => {
      if (finished) return
      finished = true
      clearTimeout(fallback)
      if (base.instanceId) this.hooks.onExited(base.instanceId, Date.now() - startedAt)
      out.flush()
      err.flush()
      this.hooks.showWindow()
      if (problem) this.fail(problem, base)
      else {
        this.setStatus({ ...base, stage: 'idle' })
        this.closeLogFile()
      }
    }

    const watcher = createMinecraftProcessWatcher(game)
    watcher.on('minecraft-window-ready', markRunning)
    watcher.on('minecraft-exit', ({ code, crashReportLocation }) => {
      this.note(`Minecraft closed (exit code ${code ?? 'unknown'})`)
      finish(code === 0 ? undefined : crashError(code, crashReportLocation || undefined))
    })
    watcher.on('error', (error: unknown) => finish(toFriendlyError(error, 'launching')))
  }

  private progress(
    stage: GameStage,
    base: Pick<GameStatus, 'instanceId' | 'version'>,
    done: number,
    total: number
  ): void {
    if (this.status.stage !== stage) return
    const fraction = total > 0 ? Math.min(1, done / total) : 0
    // Totals grow as files are discovered; never let the bar slide backwards.
    const progress = Math.max(this.status.progress ?? 0, fraction)
    const detail = total > 0 ? `${formatBytes(done)} of ${formatBytes(total)}` : undefined
    this.setStatus({ ...base, stage, progress, detail }, true)
  }

  /** Throttled updates (progress) go out at most ten times a second. */
  private setStatus(next: GameStatus, throttled = false): void {
    this.status = next
    const now = Date.now()
    if (throttled && now - this.lastProgressSent < 100) return
    this.lastProgressSent = now
    this.hooks.onStatus(next)
  }

  private fail(error: FriendlyError, base: Pick<GameStatus, 'instanceId' | 'version'>): void {
    this.addLog([`[Firefly] ${error.title}: ${error.details.split('\n')[0]}`])
    this.setStatus({ ...base, stage: 'error', error })
    this.closeLogFile()
  }

  private note(message: string): void {
    this.addLog([`[Firefly] ${message}`])
  }

  /** Keeps the last few thousand lines, saves them to logs\game-latest.log, and sends them in batches. */
  private addLog(lines: string[]): void {
    this.log.push(...lines)
    if (this.log.length > MAX_LOG_LINES) this.log.splice(0, this.log.length - MAX_LOG_LINES)
    this.logFile?.write(lines.join('\n') + '\n')
    this.pendingLines.push(...lines)
    if (this.logTimer) return
    this.logTimer = setTimeout(() => {
      this.logTimer = undefined
      const batch = this.pendingLines
      this.pendingLines = []
      if (batch.length) this.hooks.onLog(batch)
    }, 150)
  }

  private closeLogFile(): void {
    this.logFile?.end()
    this.logFile = undefined
  }
}

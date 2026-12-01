import { createMinecraftProcessWatcher, launch } from '@xmcl/core'
import { getVersionList, installTask } from '@xmcl/installer'
import type { ChildProcess } from 'child_process'
import { createWriteStream, type WriteStream } from 'fs'
import { mkdir } from 'fs/promises'
import { totalmem } from 'os'
import { join } from 'path'
import { isBusy, type FriendlyError, type GameStage, type GameStatus } from '../../shared/game'
import { crashError, toFriendlyError } from './errors'
import { createLineSplitter, defaultMemoryMb, formatBytes, offlineUuid } from './helpers'
import { ensureJava } from './java'
import { fireflyPaths } from './paths'

/** Used until Microsoft sign-in arrives (step 1e). Offline names only work in singleplayer. */
const TEST_NAME = 'FireflyTester'
const MAX_LOG_LINES = 5000
/** If the game never says its window is open, assume it is after this long. */
const WINDOW_READY_FALLBACK_MS = 30_000

export interface SessionHooks {
  onStatus: (status: GameStatus) => void
  onLog: (lines: string[]) => void
  hideWindow: () => void
  showWindow: () => void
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

  /** Downloads the latest release if needed, then launches it with a test name. */
  async testLaunch(): Promise<void> {
    if (isBusy(this.status.stage)) return
    const paths = fireflyPaths()
    let stage: GameStage = 'preparing'
    let versionId: string | undefined

    this.log = []
    this.pendingLines = []
    this.setStatus({ stage, detail: 'Checking for the latest Minecraft…' })

    try {
      await mkdir(paths.logs, { recursive: true })
      this.logFile = createWriteStream(join(paths.logs, 'game-latest.log'), { flags: 'w' })

      const list = await getVersionList()
      versionId = list.latest.release
      const meta = list.versions.find((v) => v.id === versionId)
      if (!meta) throw new Error(`Version ${versionId} wasn't in Mojang's list`)
      this.note(`Latest release is ${versionId}`)

      stage = 'downloading-game'
      const id = versionId
      this.setStatus({ stage, version: id, progress: 0, detail: 'Checking game files…' })
      const install = installTask(meta, paths.shared, { prevalidSizeOnly: true })
      const version = await install.startAndWait({
        onUpdate: () => this.progress('downloading-game', id, install.progress, install.total)
      })
      this.note('Game files ready')

      stage = 'downloading-java'
      this.setStatus({ stage, version: id, progress: 0, detail: 'Checking Java…' })
      const javaPath = await ensureJava(version, paths.java, (done, total) =>
        this.progress('downloading-java', id, done, total)
      )
      this.note(`Using Java at ${javaPath}`)

      stage = 'launching'
      this.setStatus({ stage, version: id, detail: 'Opening Minecraft…' })
      const gamePath = join(paths.instances, 'test-launch')
      await mkdir(gamePath, { recursive: true })
      const memory = defaultMemoryMb(totalmem())
      this.note(`Starting with ${memory} MB of RAM`)

      const game = await launch({
        gamePath,
        resourcePath: paths.shared,
        javaPath,
        version,
        gameProfile: { name: TEST_NAME, id: offlineUuid(TEST_NAME) },
        accessToken: '0',
        userType: 'legacy',
        launcherName: 'Firefly',
        launcherBrand: 'Firefly',
        versionType: 'Firefly',
        minMemory: 512,
        maxMemory: memory,
        extraExecOption: { windowsHide: true } // no black console window
      })
      this.watch(game, id)
    } catch (error) {
      this.note(`Stopped while ${stage}: ${error instanceof Error ? error.message : String(error)}`)
      this.fail(toFriendlyError(error, stage), versionId)
    }
  }

  /** Follows the running game: its log, when its window opens, and when it closes. */
  private watch(game: ChildProcess, versionId: string): void {
    const out = createLineSplitter((lines) => this.addLog(lines))
    const err = createLineSplitter((lines) => this.addLog(lines))
    game.stdout?.setEncoding('utf8')
    game.stderr?.setEncoding('utf8')
    game.stdout?.on('data', (chunk: string) => out.push(chunk))
    game.stderr?.on('data', (chunk: string) => err.push(chunk))

    let finished = false
    let hidden = false
    const markRunning = (): void => {
      if (finished || this.status.stage !== 'launching') return
      this.setStatus({ stage: 'running', version: versionId })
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
      out.flush()
      err.flush()
      this.hooks.showWindow()
      if (problem) this.fail(problem, versionId)
      else {
        this.setStatus({ stage: 'idle', version: versionId })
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

  private progress(stage: GameStage, version: string, done: number, total: number): void {
    if (this.status.stage !== stage) return
    const fraction = total > 0 ? Math.min(1, done / total) : 0
    // Totals grow as files are discovered; never let the bar slide backwards.
    const progress = Math.max(this.status.progress ?? 0, fraction)
    const detail = total > 0 ? `${formatBytes(done)} of ${formatBytes(total)}` : undefined
    this.setStatus({ stage, version, progress, detail }, true)
  }

  /** Throttled updates (progress) go out at most ten times a second. */
  private setStatus(next: GameStatus, throttled = false): void {
    this.status = next
    const now = Date.now()
    if (throttled && now - this.lastProgressSent < 100) return
    this.lastProgressSent = now
    this.hooks.onStatus(next)
  }

  private fail(error: FriendlyError, version?: string): void {
    this.addLog([`[Firefly] ${error.title}: ${error.details.split('\n')[0]}`])
    this.setStatus({ stage: 'error', version, error })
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

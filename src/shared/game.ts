// Shared between the back end (which downloads and launches the game) and the screens.

export type GameStage =
  'idle' | 'preparing' | 'downloading-game' | 'downloading-java' | 'launching' | 'running' | 'error'

/** An error explained in plain words, plus the techy details for when something needs fixing. */
export interface FriendlyError {
  title: string
  message: string
  details: string
  /** A button that fixes it, e.g. signing in */
  action?: 'sign-in'
}

export interface GameStatus {
  stage: GameStage
  /** 0 to 1 while downloading, missing when we can't tell how far along it is */
  progress?: number
  /** A short line under the progress bar, like "1.2 GB of 1.4 GB" */
  detail?: string
  /** Which instance this is about */
  instanceId?: string
  /** The Minecraft version being set up or played */
  version?: string
  error?: FriendlyError
}

/** True while Firefly is busy setting up or running the game. */
export function isBusy(stage: GameStage): boolean {
  return stage !== 'idle' && stage !== 'error'
}

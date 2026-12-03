// Firefly keeping itself up to date (from GitHub Releases).

export type UpdateState =
  | { state: 'dev' } // running with npm run dev: updates only work in the installed app
  | { state: 'idle' }
  | { state: 'checking' }
  | { state: 'up-to-date' }
  | { state: 'downloading'; version: string; percent: number }
  | { state: 'ready'; version: string }
  | { state: 'error'; message: string }

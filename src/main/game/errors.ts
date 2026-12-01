import type { FriendlyError, GameStage } from '../../shared/game'

// Turns scary errors into plain words. Pure functions with no Electron, so they're easy to test.

const NETWORK_CODES = [
  'ENOTFOUND',
  'EAI_AGAIN',
  'ECONNRESET',
  'ECONNREFUSED',
  'ETIMEDOUT',
  'ENETUNREACH',
  'UND_ERR_CONNECT_TIMEOUT',
  'UND_ERR_SOCKET',
  'UND_ERR_HEADERS_TIMEOUT'
]
const LOCKED_CODES = ['EPERM', 'EACCES', 'EBUSY']

/** Every error hiding inside this one (causes and grouped errors), including itself. */
export function flattenErrors(error: unknown, seen = new Set<unknown>()): unknown[] {
  if (error === null || error === undefined || seen.has(error)) return []
  seen.add(error)
  const found: unknown[] = [error]
  if (typeof error === 'object') {
    const e = error as { cause?: unknown; errors?: unknown }
    found.push(...flattenErrors(e.cause, seen))
    if (Array.isArray(e.errors))
      for (const inner of e.errors) found.push(...flattenErrors(inner, seen))
  }
  return found
}

function codesOf(error: unknown): string[] {
  return flattenErrors(error)
    .map((e) => (typeof e === 'object' && e ? (e as { code?: unknown }).code : undefined))
    .filter((code): code is string => typeof code === 'string')
}

function messagesOf(error: unknown): string {
  return flattenErrors(error)
    .map((e) => (e instanceof Error ? e.message : typeof e === 'string' ? e : ''))
    .join(' ')
    .toLowerCase()
}

const STAGE_NAMES: Partial<Record<GameStage, string>> = {
  preparing: 'checking for the latest version',
  'downloading-game': 'downloading Minecraft',
  'downloading-java': 'downloading Java',
  launching: 'starting Minecraft'
}

/** The techy version, for the "Copy details" button. Capped so it stays pasteable. */
export function errorDetails(error: unknown, stage: GameStage): string {
  const lines = [`While: ${STAGE_NAMES[stage] ?? stage}`]
  for (const e of flattenErrors(error).slice(0, 10)) {
    if (e instanceof Error) {
      const code = (e as { code?: unknown }).code
      lines.push(`${e.name}${code ? ` [${String(code)}]` : ''}: ${e.message}`)
      if (e.stack) lines.push(e.stack.split('\n').slice(1, 6).join('\n'))
    } else {
      lines.push(String(typeof e === 'object' ? JSON.stringify(e) : e))
    }
  }
  return lines.join('\n').slice(0, 4000)
}

export function toFriendlyError(error: unknown, stage: GameStage): FriendlyError {
  const codes = codesOf(error)
  const text = messagesOf(error)
  const details = errorDetails(error, stage)

  if (codes.some((c) => NETWORK_CODES.includes(c)) || text.includes('fetch failed')) {
    return {
      title: "Couldn't reach Mojang",
      message:
        "Firefly couldn't connect to Mojang's servers to download the game. Check your internet and try again.",
      details
    }
  }
  if (codes.includes('ENOSPC')) {
    return {
      title: 'Your drive is full',
      message: 'There isn’t enough space to download Minecraft. Free up a few GB and try again.',
      details
    }
  }
  if (codes.some((c) => LOCKED_CODES.includes(c))) {
    return {
      title: 'Windows blocked a file',
      message:
        'Something is holding on to Firefly’s files, often antivirus or a Minecraft that’s still open. Close it and try again.',
      details
    }
  }
  if (text.includes('checksum') || text.includes('sha1') || text.includes('validation')) {
    return {
      title: 'A download got scrambled',
      message: 'One of the files came through damaged. Try again and Firefly will fetch it fresh.',
      details
    }
  }
  if (stage === 'downloading-java') {
    return {
      title: 'Java didn’t install',
      message: 'Firefly couldn’t set up the Java that Minecraft needs. Try again in a moment.',
      details
    }
  }
  return {
    title: 'Something went wrong',
    message: 'Give it another go. If it keeps happening, copy the details and send them over.',
    details
  }
}

/** For when the game itself closes with an error. */
export function crashError(code: number | null, crashReportLocation?: string): FriendlyError {
  const where = crashReportLocation ? `\nCrash report: ${crashReportLocation}` : ''
  return {
    title: 'Minecraft crashed',
    message: crashReportLocation
      ? 'The game closed with an error. There’s a crash report in the game log.'
      : 'The game closed with an error. The game log below should say why.',
    details: `Minecraft exited with code ${code ?? 'unknown'}${where}`
  }
}

import { createHash } from 'crypto'

// Small pure helpers for launching. No Electron here, so they're easy to test.

/**
 * The same player id the normal launcher uses for offline play
 * (a version 3 UUID made from "OfflinePlayer:<name>"), without dashes.
 */
export function offlineUuid(name: string): string {
  const bytes = createHash('md5').update(`OfflinePlayer:${name}`).digest()
  bytes[6] = (bytes[6] & 0x0f) | 0x30 // version 3
  bytes[8] = (bytes[8] & 0x3f) | 0x80 // standard variant
  return bytes.toString('hex')
}

const MB = 1024 * 1024

/** A sensible amount of RAM for the game: a quarter of the PC's memory, between 2 and 4 GB. */
export function defaultMemoryMb(totalMemoryBytes: number): number {
  const quarter = totalMemoryBytes / 4 / MB
  const rounded = Math.floor(quarter / 512) * 512
  return Math.min(4096, Math.max(2048, rounded))
}

/** "1.2 GB", "340 MB": for download progress. */
export function formatBytes(bytes: number): string {
  if (bytes >= 1024 * MB) return `${(bytes / (1024 * MB)).toFixed(1)} GB`
  return `${Math.max(1, Math.round(bytes / MB))} MB`
}

/** Splits streamed text into whole lines, keeping any half-finished line for next time. */
export function createLineSplitter(onLines: (lines: string[]) => void): {
  push: (chunk: string) => void
  flush: () => void
} {
  let rest = ''
  return {
    push(chunk) {
      const parts = (rest + chunk).split(/\r?\n/)
      rest = parts.pop() ?? ''
      if (parts.length) onLines(parts)
    },
    flush() {
      if (rest) onLines([rest])
      rest = ''
    }
  }
}

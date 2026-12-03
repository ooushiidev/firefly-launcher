// Launcher-wide settings, saved in settings.json in Firefly's folder.

import { MIN_MEMORY_MB } from './instances'

export interface LauncherSettings {
  /** RAM for instances left on "Auto". Missing means Firefly picks (a quarter of the PC, 2–4 GB). */
  defaultMemoryMb?: number
}

export function cleanSettings(raw: unknown): LauncherSettings {
  const settings: LauncherSettings = {}
  if (!raw || typeof raw !== 'object') return settings
  const r = raw as Record<string, unknown>
  if (
    typeof r.defaultMemoryMb === 'number' &&
    Number.isInteger(r.defaultMemoryMb) &&
    r.defaultMemoryMb >= MIN_MEMORY_MB &&
    r.defaultMemoryMb <= 64 * 1024
  ) {
    settings.defaultMemoryMb = r.defaultMemoryMb
  }
  return settings
}

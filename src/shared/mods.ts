// Mods from Modrinth. Shared between the back end (which talks to Modrinth) and the screens.

export type ModSort = 'relevance' | 'downloads' | 'updated'

export interface ModSearch {
  query: string
  /** Only show mods with a Fabric version for this Minecraft version */
  gameVersion?: string
  sort: ModSort
  offset: number
}

export interface ModHit {
  projectId: string
  slug: string
  title: string
  author: string
  description: string
  iconUrl?: string
  downloads: number
}

export interface ModSearchResult {
  hits: ModHit[]
  total: number
  offset: number
}

export interface InstalledMod {
  /** The jar's file name, without ".disabled" */
  file: string
  enabled: boolean
  /** From Modrinth, if it was added through Firefly */
  title?: string
  iconUrl?: string
  projectId?: string
  versionNumber?: string
}

export interface AddModsResult {
  added: string[]
  alreadyHad: string[]
  failed: { title: string; reason: string }[]
}

export const PAGE_SIZE = 20
export const MAX_MODS_PER_ADD = 20

/** Modrinth project ids are 8 letters/numbers, e.g. "P7dR8mSH". */
export function isProjectId(value: unknown): value is string {
  return typeof value === 'string' && /^[A-Za-z0-9]{8}$/.test(value)
}

/**
 * A mod file name that's safe to touch: just a name (no folders), ending in .jar.
 * Mod names can have spaces and brackets, so those are fine.
 */
export function isModFile(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length <= 200 &&
    /\.jar$/i.test(value) &&
    !/[\\/:*?"<>|]/.test(value) &&
    !value.startsWith('.') &&
    !value.includes('..')
  )
}

export function cleanModSearch(raw: unknown): ModSearch | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Record<string, unknown>
  const query = typeof r.query === 'string' ? r.query.slice(0, 100) : ''
  const sort =
    (['relevance', 'downloads', 'updated'] as const).find((s) => s === r.sort) ?? 'relevance'
  const offset =
    typeof r.offset === 'number' &&
    Number.isInteger(r.offset) &&
    r.offset >= 0 &&
    r.offset <= 10_000
      ? r.offset
      : 0
  const gameVersion =
    typeof r.gameVersion === 'string' && /^[\w.\- ]{1,64}$/.test(r.gameVersion)
      ? r.gameVersion
      : undefined
  return { query, sort, offset, gameVersion }
}

/** "1.2M", "34.5K", "812" */
export function formatDownloads(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`
  if (n >= 1_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, '')}K`
  return String(n)
}

/** Only ever show pictures from Modrinth's own image server. */
export function safeIconUrl(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && url.hostname === 'cdn.modrinth.com' ? url.href : undefined
  } catch {
    return undefined
  }
}

/** Turns one result from Modrinth's search into a tidy, checked ModHit (or null if it's odd). */
export function cleanHit(raw: unknown): ModHit | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Record<string, unknown>
  if (!isProjectId(r.project_id) || typeof r.title !== 'string') return null
  const text = (v: unknown, max: number): string => (typeof v === 'string' ? v.slice(0, max) : '')
  return {
    projectId: r.project_id,
    slug: text(r.slug, 80),
    title: text(r.title, 100),
    author: text(r.author, 60),
    description: text(r.description, 300),
    iconUrl: safeIconUrl(r.icon_url),
    downloads: typeof r.downloads === 'number' ? r.downloads : 0
  }
}

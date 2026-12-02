// Instances: each one is its own little Minecraft setup with its own worlds, mods and settings.
// Shared between the back end (which saves them) and the screens.

/** Placeholder icons until the real set is ready. */
export const INSTANCE_ICONS = [
  'grass',
  'campfire',
  'lantern',
  'sword',
  'pickaxe',
  'firefly'
] as const
export type InstanceIcon = (typeof INSTANCE_ICONS)[number]

export const LOADERS = ['vanilla', 'fabric'] as const
export type Loader = (typeof LOADERS)[number]

export interface Instance {
  /** Also the folder name inside instances\, e.g. "my-survival" */
  id: string
  name: string
  icon: InstanceIcon
  version: string
  loader: Loader
  createdAt: number
  lastPlayed?: number
  /** Leave empty to let Firefly pick a sensible amount */
  memoryMb?: number
  /** Total time played, counted since 1 Dec 2026 */
  playtimeMs?: number
  /** Fabric loader version, locked in when Fabric was picked (e.g. "0.16.10") */
  loaderVersion?: string
  /** True until Fabric API has been added for this instance's version */
  autoFabricApi?: boolean
  /** The Fabric API file Firefly added, so it can be swapped when updating */
  fabricApiFile?: string
}

export interface NewInstance {
  name: string
  icon: InstanceIcon
  version: string
  loader: Loader
}

export type VersionType = 'release' | 'snapshot' | 'old_beta' | 'old_alpha'

export interface GameVersion {
  id: string
  type: VersionType
  releaseTime: string
}

export const MAX_NAME_LENGTH = 40

/** When 1.21 came out. Firefly's extras (the client mod) only support versions from here on. */
const EXTRAS_FROM = Date.parse('2024-06-13T08:24:03Z')

/** True for versions older than 1.21, which won't get Firefly's extras. */
export function isBeforeExtras(version: GameVersion): boolean {
  return Date.parse(version.releaseTime) < EXTRAS_FROM
}

/** Fabric only exists for 1.14 and newer. */
const FABRIC_FROM = Date.parse('2019-04-23T14:52:44Z')
export function supportsFabric(version: GameVersion): boolean {
  return Date.parse(version.releaseTime) >= FABRIC_FROM
}

const RESERVED = /^(con|prn|aux|nul|com[0-9]|lpt[0-9])$/

/** A safe folder name from an instance name: "My Survival!" → "my-survival". */
export function slugify(name: string): string {
  const slug = name
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
    .replace(/-+$/g, '')
  if (!slug || RESERVED.test(slug)) return `instance${slug ? `-${slug}` : ''}`
  return slug
}

/** Picks "name", or "name-2", "name-3"… so two instances never share a folder. */
export function uniqueId(base: string, taken: Set<string>): string {
  if (!taken.has(base)) return base
  for (let n = 2; ; n++) {
    const candidate = `${base}-${n}`
    if (!taken.has(candidate)) return candidate
  }
}

/** Folder ids only ever look like this, so a bad message can't point outside the instances folder. */
export function isValidId(id: unknown): id is string {
  return typeof id === 'string' && /^[a-z0-9][a-z0-9-]{0,59}$/.test(id)
}

export function cleanName(name: unknown): string | null {
  if (typeof name !== 'string') return null
  const trimmed = name.replace(/\s+/g, ' ').trim().slice(0, MAX_NAME_LENGTH)
  return trimmed || null
}

/** Checks a request to make an instance before anything gets written. */
export function cleanNewInstance(raw: unknown): NewInstance | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Record<string, unknown>
  const name = cleanName(r.name)
  const icon = INSTANCE_ICONS.find((i) => i === r.icon)
  const loader = LOADERS.find((l) => l === r.loader)
  const version =
    typeof r.version === 'string' && /^[\w.\- ]{1,64}$/.test(r.version) ? r.version : null
  if (!name || !icon || !loader || !version) return null
  return { name, icon, version, loader }
}

/** Reads a saved instance.json, quietly fixing anything odd rather than breaking the list. */
export function cleanSavedInstance(id: string, raw: unknown): Instance | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Record<string, unknown>
  const name = cleanName(r.name)
  const version = typeof r.version === 'string' ? r.version : null
  if (!name || !version) return null
  const number = (v: unknown): number | undefined =>
    typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : undefined
  return {
    id,
    name,
    version,
    icon: INSTANCE_ICONS.find((i) => i === r.icon) ?? 'grass',
    loader: LOADERS.find((l) => l === r.loader) ?? 'vanilla',
    createdAt: number(r.createdAt) ?? Date.now(),
    lastPlayed: number(r.lastPlayed),
    memoryMb: number(r.memoryMb),
    playtimeMs: number(r.playtimeMs),
    loaderVersion: isLoaderVersion(r.loaderVersion) ? r.loaderVersion : undefined,
    autoFabricApi: r.autoFabricApi === true ? true : undefined,
    fabricApiFile:
      typeof r.fabricApiFile === 'string' && /^[\w.+-]+\.jar$/.test(r.fabricApiFile)
        ? r.fabricApiFile
        : undefined
  }
}

/** Last played first, then newest. */
export function sortInstances(list: Instance[]): Instance[] {
  return [...list].sort(
    (a, b) => (b.lastPlayed ?? 0) - (a.lastPlayed ?? 0) || b.createdAt - a.createdAt
  )
}

/** Fabric loader versions look like "0.16.10" or "0.17.0-beta.1". */
export function isLoaderVersion(value: unknown): value is string {
  return typeof value === 'string' && /^[\w.+-]{1,40}$/.test(value)
}

/**
 * Changes from the settings pop-up. memoryMb: null means "back to Auto".
 * updateFabric: true means "move to the newest Fabric loader for this version".
 */
export interface InstancePatch {
  name?: string
  icon?: InstanceIcon
  version?: string
  loader?: Loader
  updateFabric?: true
  memoryMb?: number | null
}

export const MIN_MEMORY_MB = 1024
export const MEMORY_STEP_MB = 512

/** Checks a settings change before anything gets saved. Unknown or bad fields are dropped. */
export function cleanInstancePatch(raw: unknown): InstancePatch | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Record<string, unknown>
  const patch: InstancePatch = {}
  if ('name' in r) {
    const name = cleanName(r.name)
    if (!name) return null
    patch.name = name
  }
  if ('icon' in r) {
    const icon = INSTANCE_ICONS.find((i) => i === r.icon)
    if (!icon) return null
    patch.icon = icon
  }
  if ('version' in r) {
    if (typeof r.version !== 'string' || !/^[\w.\- ]{1,64}$/.test(r.version)) return null
    patch.version = r.version
  }
  if ('loader' in r) {
    const loader = LOADERS.find((l) => l === r.loader)
    if (!loader) return null
    patch.loader = loader
  }
  if ('updateFabric' in r) {
    if (r.updateFabric !== true) return null
    patch.updateFabric = true
  }
  if ('memoryMb' in r) {
    if (r.memoryMb === null) patch.memoryMb = null
    else if (
      typeof r.memoryMb === 'number' &&
      Number.isInteger(r.memoryMb) &&
      r.memoryMb >= MIN_MEMORY_MB &&
      r.memoryMb <= 64 * 1024
    )
      patch.memoryMb = r.memoryMb
    else return null
  }
  return Object.keys(patch).length ? patch : null
}

/** How far the RAM slider goes: from 1 GB up to the PC's memory minus 2 GB for Windows. */
export function memoryRange(totalMb: number): { min: number; max: number } {
  const spare = Math.floor((totalMb - 2048) / MEMORY_STEP_MB) * MEMORY_STEP_MB
  return { min: MIN_MEMORY_MB, max: Math.min(32 * 1024, Math.max(2048, spare)) }
}

/** "3h 20m", "42m", "Less than a minute", or "Not played yet". */
export function formatPlaytime(ms: number | undefined): string {
  if (!ms || ms <= 0) return 'Not played yet'
  const minutes = Math.floor(ms / 60_000)
  if (minutes < 1) return 'Less than a minute'
  const hours = Math.floor(minutes / 60)
  return hours ? `${hours}h ${minutes % 60}m` : `${minutes}m`
}

/** "512 MB", "3 GB", "2.5 GB": for RAM. */
export function formatMemory(mb: number): string {
  if (mb < 1024) return `${mb} MB`
  const gb = mb / 1024
  return `${Number.isInteger(gb) ? gb : gb.toFixed(1)} GB`
}

/** True when moving from one version to an older one (worlds might not open). */
export function isDowngrade(from: GameVersion, to: GameVersion): boolean {
  return Date.parse(to.releaseTime) < Date.parse(from.releaseTime)
}

import { createHash } from 'crypto'
import { mkdir, rename, writeFile } from 'fs/promises'
import { join } from 'path'
import {
  cleanHit,
  isModFile,
  isProjectId,
  PAGE_SIZE,
  safeIconUrl,
  type ModSearch,
  type ModSearchResult
} from '../../shared/mods'

// Everything Firefly asks Modrinth (api.modrinth.com). Downloads only ever come from cdn.modrinth.com.

const API = 'https://api.modrinth.com/v2'
// Modrinth asks every app to say who it is.
export const USER_AGENT = 'ooushiidev/firefly-launcher (github.com/ooushiidev/firefly-launcher)'

export async function modrinthJson(path: string): Promise<unknown> {
  const response = await fetch(`${API}${path}`, {
    headers: { 'User-Agent': USER_AGENT },
    signal: AbortSignal.timeout(20_000)
  })
  if (!response.ok) throw new Error(`Modrinth replied ${response.status}`)
  return response.json()
}

export interface ModrinthFile {
  url: string
  filename: string
  primary?: boolean
  hashes?: { sha1?: string; sha512?: string }
}

export interface ModrinthVersion {
  id: string
  projectId: string
  versionNumber: string
  file: ModrinthFile
  /** Project ids this version needs to work */
  requires: string[]
}

/** Picks a version's main file, only from Modrinth's own download site and with a safe name. */
export function pickPrimaryFile(version: unknown): ModrinthFile | null {
  const files = (version as { files?: unknown })?.files
  if (!Array.isArray(files) || files.length === 0) return null
  const file = (files.find((f) => (f as ModrinthFile).primary) ?? files[0]) as
    ModrinthFile | undefined
  if (!file || typeof file.url !== 'string' || !isModFile(file.filename)) return null
  try {
    const url = new URL(file.url)
    if (url.protocol !== 'https:' || url.hostname !== 'cdn.modrinth.com') return null
  } catch {
    return null
  }
  return file
}

/** Tidies one version from Modrinth's answer (or null if it's odd or has no usable file). */
export function cleanVersion(raw: unknown): ModrinthVersion | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Record<string, unknown>
  const file = pickPrimaryFile(raw)
  if (typeof r.id !== 'string' || !isProjectId(r.project_id) || !file) return null
  const requires = Array.isArray(r.dependencies)
    ? r.dependencies
        .filter((d) => (d as { dependency_type?: unknown }).dependency_type === 'required')
        .map((d) => (d as { project_id?: unknown }).project_id)
        .filter(isProjectId)
    : []
  return {
    id: r.id,
    projectId: r.project_id,
    versionNumber: typeof r.version_number === 'string' ? r.version_number.slice(0, 60) : '',
    file,
    requires
  }
}

/** Newest first, preferring full releases over betas. */
export function pickBestVersion(raw: unknown): ModrinthVersion | null {
  if (!Array.isArray(raw)) return null
  const releases = raw.filter((v) => (v as { version_type?: unknown }).version_type === 'release')
  for (const candidate of [...releases, ...raw]) {
    const version = cleanVersion(candidate)
    if (version) return version
  }
  return null
}

/** Searches Fabric mods on Modrinth. */
export async function searchMods(search: ModSearch): Promise<ModSearchResult> {
  const facets: string[][] = [['project_type:mod'], ['categories:fabric']]
  if (search.gameVersion) facets.push([`versions:${search.gameVersion}`])
  const params = new URLSearchParams({
    query: search.query,
    facets: JSON.stringify(facets),
    index: search.sort === 'updated' ? 'updated' : search.sort,
    offset: String(search.offset),
    limit: String(PAGE_SIZE)
  })
  const raw = (await modrinthJson(`/search?${params}`)) as { hits?: unknown; total_hits?: unknown }
  const hits = Array.isArray(raw.hits) ? raw.hits.map(cleanHit).filter((h) => h !== null) : []
  return {
    hits,
    total: typeof raw.total_hits === 'number' ? raw.total_hits : hits.length,
    offset: search.offset
  }
}

/** The best Fabric version of a mod for this Minecraft version, or null if there isn't one. */
export async function compatibleVersion(
  projectId: string,
  gameVersion: string
): Promise<ModrinthVersion | null> {
  const params = new URLSearchParams({
    loaders: JSON.stringify(['fabric']),
    game_versions: JSON.stringify([gameVersion])
  })
  return pickBestVersion(await modrinthJson(`/project/${projectId}/version?${params}`))
}

/** Every Minecraft version this mod has a Fabric build for. */
export async function supportedGameVersions(projectId: string): Promise<string[]> {
  const params = new URLSearchParams({ loaders: JSON.stringify(['fabric']) })
  const raw = await modrinthJson(`/project/${projectId}/version?${params}`)
  if (!Array.isArray(raw)) return []
  const found = new Set<string>()
  for (const v of raw) {
    const versions = (v as { game_versions?: unknown }).game_versions
    if (Array.isArray(versions)) for (const g of versions) if (typeof g === 'string') found.add(g)
  }
  return [...found]
}

/** A mod's name and icon (used for dependencies, which don't come from a search). */
export async function projectInfo(
  projectId: string
): Promise<{ title: string; iconUrl?: string; slug?: string }> {
  const raw = (await modrinthJson(`/project/${projectId}`)) as Record<string, unknown>
  return {
    title: typeof raw.title === 'string' ? raw.title.slice(0, 100) : projectId,
    iconUrl: safeIconUrl(raw.icon_url),
    slug: typeof raw.slug === 'string' ? raw.slug : undefined
  }
}

/** Downloads a file into a folder, checking it against Modrinth's checksum before saving it. */
export async function downloadFile(file: ModrinthFile, folder: string): Promise<void> {
  const response = await fetch(file.url, {
    headers: { 'User-Agent': USER_AGENT },
    signal: AbortSignal.timeout(120_000)
  })
  if (!response.ok) throw new Error(`Modrinth replied ${response.status} for ${file.filename}`)
  const bytes = Buffer.from(await response.arrayBuffer())
  const expected = file.hashes?.sha512 ?? file.hashes?.sha1
  const algorithm = file.hashes?.sha512 ? 'sha512' : 'sha1'
  if (expected && createHash(algorithm).update(bytes).digest('hex') !== expected) {
    throw new Error(`${file.filename} failed its checksum`)
  }
  await mkdir(folder, { recursive: true })
  const target = join(folder, file.filename)
  await writeFile(`${target}.part`, bytes)
  await rename(`${target}.part`, target)
}

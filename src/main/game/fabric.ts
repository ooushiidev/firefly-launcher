import { existsSync } from 'fs'
import { mkdir, readdir, rename, unlink, writeFile } from 'fs/promises'
import { join } from 'path'
import { isModFile } from '../../shared/mods'
import {
  downloadFile,
  modrinthJson,
  pickPrimaryFile,
  USER_AGENT,
  type ModrinthFile
} from '../mods/modrinth'

// Fabric, straight from Fabric's own servers (meta.fabricmc.net), and Fabric API from Modrinth.

const FABRIC_META = 'https://meta.fabricmc.net/v2'
/** Fabric API's id on Modrinth (modrinth.com/mod/fabric-api). */
export const FABRIC_API_ID = 'P7dR8mSH'

async function getJson(url: string): Promise<unknown> {
  const response = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT },
    signal: AbortSignal.timeout(20_000)
  })
  if (!response.ok) throw new Error(`${new URL(url).host} replied ${response.status}`)
  return response.json()
}

/** Fabric's name for an installed version, e.g. "fabric-loader-0.16.10-1.21.4". */
export function fabricVersionId(minecraft: string, loader: string): string {
  return `fabric-loader-${loader}-${minecraft}`
}

/** Picks the newest stable loader from Fabric's list (falls back to the newest of any kind). */
export function pickLoader(raw: unknown): string | null {
  if (!Array.isArray(raw)) return null
  const loaders = raw
    .map((entry) => (entry as { loader?: { version?: unknown; stable?: unknown } })?.loader)
    .filter((l): l is { version: string; stable?: unknown } => typeof l?.version === 'string')
  return (loaders.find((l) => l.stable === true) ?? loaders[0])?.version ?? null
}

/** The newest stable Fabric loader for a Minecraft version. Throws if Fabric doesn't support it. */
export async function latestFabricLoader(minecraft: string): Promise<string> {
  const list = await getJson(`${FABRIC_META}/versions/loader/${encodeURIComponent(minecraft)}`)
  const loader = pickLoader(list)
  if (!loader) throw new Error(`Fabric doesn't support Minecraft ${minecraft} yet`)
  return loader
}

/**
 * Makes sure Fabric's version file is installed (in shared\versions), and returns its id.
 * Fabric's file "inherits" from the normal game, so the game itself is set up separately.
 */
export async function ensureFabricProfile(
  minecraft: string,
  loader: string,
  sharedRoot: string
): Promise<string> {
  const id = fabricVersionId(minecraft, loader)
  const folder = join(sharedRoot, 'versions', id)
  const file = join(folder, `${id}.json`)
  if (existsSync(file)) return id

  const profile = (await getJson(
    `${FABRIC_META}/versions/loader/${encodeURIComponent(minecraft)}/${encodeURIComponent(loader)}/profile/json`
  )) as { id?: unknown; inheritsFrom?: unknown; libraries?: unknown; mainClass?: unknown }
  if (
    typeof profile.inheritsFrom !== 'string' ||
    !Array.isArray(profile.libraries) ||
    typeof profile.mainClass !== 'string'
  ) {
    throw new Error("Fabric's version file looked wrong")
  }
  profile.id = id
  await mkdir(folder, { recursive: true })
  await writeFile(`${file}.tmp`, JSON.stringify(profile, null, 2))
  await rename(`${file}.tmp`, file)
  return id
}

/** Picks Fabric API's main file from Modrinth's answer (newest version first). */
export function pickFabricApiFile(raw: unknown): ModrinthFile | null {
  if (!Array.isArray(raw) || raw.length === 0) return null
  return pickPrimaryFile(raw[0])
}

/**
 * Downloads the newest Fabric API for this Minecraft version into the instance's mods folder.
 * If Firefly added an older one before (oldFile), that one is removed so there's never two.
 * Returns the new file name, or null if Modrinth has no Fabric API for this version.
 */
export async function addFabricApi(
  minecraft: string,
  modsFolder: string,
  oldFile?: string
): Promise<string | null> {
  const query = new URLSearchParams({
    loaders: JSON.stringify(['fabric']),
    game_versions: JSON.stringify([minecraft])
  })
  const file = pickFabricApiFile(await modrinthJson(`/project/${FABRIC_API_ID}/version?${query}`))
  if (!file) return null

  await mkdir(modsFolder, { recursive: true })
  if (oldFile === file.filename && existsSync(join(modsFolder, file.filename))) return file.filename
  await downloadFile(file, modsFolder)

  // Only ever removes the exact file Firefly itself added earlier.
  if (oldFile && oldFile !== file.filename && isModFile(oldFile)) {
    await unlink(join(modsFolder, oldFile)).catch(() => undefined)
  }
  return file.filename
}

/** True if there's already some Fabric API jar in the mods folder (added by hand, say). */
export async function hasFabricApi(modsFolder: string): Promise<boolean> {
  try {
    return (await readdir(modsFolder)).some((f) => /^fabric-api-.*\.jar$/i.test(f))
  } catch {
    return false
  }
}

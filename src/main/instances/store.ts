import { shell } from 'electron'
import { existsSync } from 'fs'
import { cp, lstat, mkdir, readdir, readFile, rename, stat, writeFile } from 'fs/promises'
import { join } from 'path'
import {
  cleanSavedInstance,
  isValidId,
  slugify,
  sortInstances,
  uniqueId,
  type Instance,
  type NewInstance
} from '../../shared/instances'
import { fireflyPaths } from '../game/paths'

const FILE = 'instance.json'

function instancesRoot(): string {
  return fireflyPaths().instances
}

/** The folder for an id. Only ever inside the instances folder (ids are checked). */
export function instanceFolder(id: string): string {
  if (!isValidId(id)) throw new Error(`Not a valid instance id: ${id}`)
  return join(instancesRoot(), id)
}

async function save(instance: Instance): Promise<void> {
  const folder = instanceFolder(instance.id)
  await mkdir(folder, { recursive: true })
  const { id: _id, ...data } = instance
  // Write to a temp file then swap it in, so a crash mid-save can't leave a broken file.
  const temp = join(folder, `${FILE}.tmp`)
  await writeFile(temp, JSON.stringify(data, null, 2))
  await rename(temp, join(folder, FILE))
}

async function load(id: string): Promise<Instance | null> {
  try {
    const raw = JSON.parse(await readFile(join(instanceFolder(id), FILE), 'utf8'))
    return cleanSavedInstance(id, raw)
  } catch {
    return null
  }
}

async function takenIds(): Promise<Set<string>> {
  try {
    return new Set(await readdir(instancesRoot()))
  } catch {
    return new Set()
  }
}

/** Every instance, last played first. Folders with a broken or missing instance.json are skipped. */
export async function listInstances(): Promise<Instance[]> {
  const found: Instance[] = []
  for (const id of await takenIds()) {
    if (!isValidId(id)) continue
    const instance = await load(id)
    if (instance) found.push(instance)
  }
  return sortInstances(found)
}

export async function getInstance(id: string): Promise<Instance | null> {
  return isValidId(id) ? load(id) : null
}

export async function createInstance(
  input: NewInstance,
  extra: Pick<Instance, 'loaderVersion' | 'autoFabricApi'> = {}
): Promise<Instance> {
  const id = uniqueId(slugify(input.name), await takenIds())
  const instance: Instance = { id, ...input, ...extra, createdAt: Date.now() }
  await save(instance)
  return instance
}

/** Copies everything (worlds, mods, settings) into a new instance called "… (copy)". */
export async function duplicateInstance(id: string): Promise<Instance> {
  const original = await getInstance(id)
  if (!original) throw new Error('That instance no longer exists')
  const name = `${original.name} (copy)`.slice(0, 40)
  const newId = uniqueId(slugify(name), await takenIds())
  await cp(instanceFolder(id), instanceFolder(newId), { recursive: true, errorOnExist: true })
  const copy: Instance = {
    ...original,
    id: newId,
    name,
    createdAt: Date.now(),
    lastPlayed: undefined
  }
  await save(copy)
  return copy
}

/** Sends the whole instance folder to the Recycle Bin, so it can be brought back. */
export async function deleteInstance(id: string): Promise<void> {
  await shell.trashItem(instanceFolder(id))
}

export async function openInstanceFolder(id: string): Promise<void> {
  const folder = instanceFolder(id)
  await mkdir(folder, { recursive: true })
  await shell.openPath(folder)
}

/** Changes to save. memoryMb: null and loaderVersion: null mean "remove it". */
export type InstanceChanges = Partial<
  Pick<Instance, 'name' | 'icon' | 'version' | 'loader' | 'autoFabricApi' | 'fabricApiFile'>
> & { memoryMb?: number | null; loaderVersion?: string | null }

/** Saves changes. The folder name never changes, only what's shown. */
export async function updateInstance(id: string, changes: InstanceChanges): Promise<Instance> {
  const instance = await getInstance(id)
  if (!instance) throw new Error('That instance no longer exists')
  const { memoryMb, loaderVersion, ...rest } = changes
  const updated: Instance = { ...instance, ...rest }
  if (memoryMb === null) delete updated.memoryMb
  else if (memoryMb !== undefined) updated.memoryMb = memoryMb
  if (loaderVersion === null) delete updated.loaderVersion
  else if (loaderVersion !== undefined) updated.loaderVersion = loaderVersion
  if (!updated.autoFabricApi) delete updated.autoFabricApi
  await save(updated)
  return updated
}

/** Adds a finished session to the instance's playtime. */
export async function addPlaytime(id: string, ms: number): Promise<void> {
  const instance = await getInstance(id)
  if (instance && ms > 0) await save({ ...instance, playtimeMs: (instance.playtimeMs ?? 0) + ms })
}

const SUBFOLDERS = ['mods', 'resourcepacks', 'screenshots', 'saves', 'shaderpacks'] as const
export type Subfolder = (typeof SUBFOLDERS)[number]
export function isSubfolder(value: unknown): value is Subfolder {
  return SUBFOLDERS.some((s) => s === value)
}

/** Opens e.g. the instance's mods folder, making it first if it isn't there yet. */
export async function openInstanceSubfolder(id: string, sub: Subfolder): Promise<void> {
  const folder = join(instanceFolder(id), sub)
  await mkdir(folder, { recursive: true })
  await shell.openPath(folder)
}

/**
 * Copies every world into backups\<date and time>\saves inside the instance.
 * Returns the backup folder's name, or null if there were no worlds to back up.
 */
export async function backupWorlds(id: string): Promise<string | null> {
  const saves = join(instanceFolder(id), 'saves')
  if (!existsSync(saves) || (await readdir(saves)).length === 0) return null
  const stamp = new Date().toISOString().slice(0, 16).replace('T', '_').replace(':', '-')
  const name = uniqueId(
    stamp,
    new Set(await readdir(join(instanceFolder(id), 'backups')).catch(() => []))
  )
  await cp(saves, join(instanceFolder(id), 'backups', name, 'saves'), { recursive: true })
  return `backups\\${name}`
}

/** How much space the instance takes up (worlds, mods, etc.), in bytes. */
export async function instanceSize(id: string): Promise<number> {
  let total = 0
  const walk = async (folder: string): Promise<void> => {
    let entries: string[]
    try {
      entries = await readdir(folder)
    } catch {
      return
    }
    for (const entry of entries) {
      const path = join(folder, entry)
      const info = await lstat(path).catch(() => null)
      if (!info || info.isSymbolicLink()) continue
      if (info.isDirectory()) await walk(path)
      else total += info.size
    }
  }
  await walk(instanceFolder(id))
  return total
}

export async function markPlayed(id: string): Promise<void> {
  const instance = await getInstance(id)
  if (instance) await save({ ...instance, lastPlayed: Date.now() })
}

/**
 * One-time tidy-up: the world from the old Test launch button becomes a real instance,
 * so nothing gets lost. Uses the newest downloaded version (that's what Test launch played).
 */
export async function adoptTestLaunch(): Promise<void> {
  const folder = join(instancesRoot(), 'test-launch')
  if (!existsSync(folder) || existsSync(join(folder, FILE))) return
  const versionsDir = join(fireflyPaths().shared, 'versions')
  let newest: { id: string; time: number } | undefined
  try {
    for (const id of await readdir(versionsDir)) {
      const info = await stat(join(versionsDir, id))
      if (info.isDirectory() && (!newest || info.mtimeMs > newest.time)) {
        newest = { id, time: info.mtimeMs }
      }
    }
  } catch {
    return
  }
  if (!newest) return
  await save({
    id: 'test-launch',
    name: 'Test world',
    icon: 'campfire',
    version: newest.id,
    loader: 'vanilla',
    createdAt: Date.now(),
    lastPlayed: Date.now()
  })
}

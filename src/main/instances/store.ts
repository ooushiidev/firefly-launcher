import { shell } from 'electron'
import { existsSync } from 'fs'
import { cp, mkdir, readdir, readFile, rename, stat, writeFile } from 'fs/promises'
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

export async function createInstance(input: NewInstance): Promise<Instance> {
  const id = uniqueId(slugify(input.name), await takenIds())
  const instance: Instance = { id, ...input, createdAt: Date.now() }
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

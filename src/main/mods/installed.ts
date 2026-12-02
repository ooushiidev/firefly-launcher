import { shell } from 'electron'
import { existsSync } from 'fs'
import { mkdir, readdir, readFile, rename, writeFile } from 'fs/promises'
import { join } from 'path'
import type { Instance } from '../../shared/instances'
import {
  isModFile,
  isProjectId,
  MAX_MODS_PER_ADD,
  safeIconUrl,
  type AddModsResult,
  type InstalledMod
} from '../../shared/mods'
import { FABRIC_API_ID, hasFabricApi } from '../game/fabric'
import { instanceFolder } from '../instances/store'
import { compatibleVersion, downloadFile, projectInfo } from './modrinth'

/** What Firefly remembers about mods it added: file name → Modrinth details. */
interface ModIndexEntry {
  projectId: string
  title: string
  iconUrl?: string
  versionNumber?: string
}
type ModIndex = Record<string, ModIndexEntry>

const INDEX_FILE = 'firefly-mods.json'
const DISABLED = '.disabled'

function modsFolder(id: string): string {
  return join(instanceFolder(id), 'mods')
}

async function readIndex(id: string): Promise<ModIndex> {
  try {
    const raw = JSON.parse(await readFile(join(instanceFolder(id), INDEX_FILE), 'utf8'))
    const index: ModIndex = {}
    for (const [file, entry] of Object.entries(raw as Record<string, unknown>)) {
      const e = entry as Record<string, unknown>
      if (!isModFile(file) || !isProjectId(e?.projectId) || typeof e.title !== 'string') continue
      index[file] = {
        projectId: e.projectId,
        title: e.title.slice(0, 100),
        iconUrl: safeIconUrl(e.iconUrl),
        versionNumber:
          typeof e.versionNumber === 'string' ? e.versionNumber.slice(0, 60) : undefined
      }
    }
    return index
  } catch {
    return {}
  }
}

async function writeIndex(id: string, index: ModIndex): Promise<void> {
  const file = join(instanceFolder(id), INDEX_FILE)
  await writeFile(`${file}.tmp`, JSON.stringify(index, null, 2))
  await rename(`${file}.tmp`, file)
}

/** Remembers a mod Firefly added outside the browser (Fabric API), so it shows its proper name. */
export async function rememberMod(
  id: string,
  file: string,
  entry: ModIndexEntry,
  replaces?: string
): Promise<void> {
  const index = await readIndex(id)
  if (replaces && replaces !== file) delete index[replaces]
  index[file] = entry
  await writeIndex(id, index)
}

/** Every mod in the instance's mods folder, on or off, with names/icons where Firefly knows them. */
export async function listMods(id: string): Promise<InstalledMod[]> {
  let files: string[]
  try {
    files = await readdir(modsFolder(id))
  } catch {
    return []
  }
  const index = await readIndex(id)
  const mods: InstalledMod[] = []
  for (const name of files) {
    const enabled = !name.endsWith(DISABLED)
    const file = enabled ? name : name.slice(0, -DISABLED.length)
    if (!isModFile(file)) continue
    const known = index[file]
    mods.push({
      file,
      enabled,
      title: known?.title,
      iconUrl: known?.iconUrl,
      projectId: known?.projectId,
      versionNumber: known?.versionNumber
    })
  }
  return mods.sort((a, b) => (a.title ?? a.file).localeCompare(b.title ?? b.file))
}

/** Turns a mod on or off by renaming it to/from "name.jar.disabled" (the same trick Prism uses). */
export async function setModEnabled(id: string, file: string, enabled: boolean): Promise<void> {
  if (!isModFile(file)) throw new Error('Not a mod file')
  const on = join(modsFolder(id), file)
  const off = `${on}${DISABLED}`
  if (enabled && existsSync(off)) await rename(off, on)
  if (!enabled && existsSync(on)) await rename(on, off)
}

/** Sends a mod to the Recycle Bin. */
export async function removeMod(id: string, file: string): Promise<void> {
  if (!isModFile(file)) throw new Error('Not a mod file')
  const on = join(modsFolder(id), file)
  const path = existsSync(on) ? on : `${on}${DISABLED}`
  await shell.trashItem(path)
  const index = await readIndex(id)
  if (index[file]) {
    delete index[file]
    await writeIndex(id, index)
  }
}

/**
 * Adds mods from Modrinth to a Fabric instance, plus anything they need (dependencies).
 * Picks each mod's best version for the instance's Minecraft version. Mods it already has are skipped.
 */
export async function addMods(
  instance: Instance,
  projectIds: string[],
  titles: Record<string, string> = {}
): Promise<AddModsResult> {
  const result: AddModsResult = { added: [], alreadyHad: [], failed: [] }
  if (instance.loader !== 'fabric') {
    result.failed.push({ title: 'Mods', reason: 'This instance needs Fabric for mods' })
    return result
  }
  const folder = modsFolder(instance.id)
  await mkdir(folder, { recursive: true })
  const index = await readIndex(instance.id)
  const have = new Set(Object.values(index).map((e) => e.projectId))
  if (await hasFabricApi(folder)) have.add(FABRIC_API_ID)

  const queue = projectIds.filter(isProjectId).slice(0, MAX_MODS_PER_ADD)
  const asked = new Set(queue)
  const seen = new Set<string>()
  // Dependencies can have dependencies; cap the total so a weird loop can't run forever.
  while (queue.length && seen.size < 60) {
    const projectId = queue.shift() as string
    if (seen.has(projectId)) continue
    seen.add(projectId)
    let title = titles[projectId] ?? projectId
    if (have.has(projectId)) {
      if (asked.has(projectId)) result.alreadyHad.push(title)
      continue
    }
    try {
      const info = await projectInfo(projectId)
      title = titles[projectId] ?? info.title
      const version = await compatibleVersion(projectId, instance.version)
      if (!version) {
        result.failed.push({ title, reason: `No Fabric version for ${instance.version}` })
        continue
      }
      await downloadFile(version.file, folder)
      index[version.file.filename] = {
        projectId,
        title,
        iconUrl: info.iconUrl,
        versionNumber: version.versionNumber
      }
      await writeIndex(instance.id, index)
      have.add(projectId)
      result.added.push(asked.has(projectId) ? title : `${title} (needed by another mod)`)
      for (const dep of version.requires) if (!have.has(dep)) queue.push(dep)
    } catch (error) {
      result.failed.push({
        title,
        reason: error instanceof Error ? error.message : 'Download failed'
      })
    }
  }
  return result
}

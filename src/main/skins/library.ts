import { createHash } from 'crypto'
import { mkdir, readFile, rename, rm, writeFile } from 'fs/promises'
import { join } from 'path'
import {
  cleanSkinName,
  isLibraryId,
  isSkinPng,
  isSkinVariant,
  MAX_LIBRARY_SKINS,
  type LibrarySkin,
  type SkinVariant
} from '../../shared/skins'
import { fireflyPaths } from '../game/paths'

// The skin library: %APPDATA%\FireflyLauncher\skins\<sha1>.png + library.json.
// Every skin you wear gets saved here, so you can swap back in one click.

interface Entry {
  id: string
  name: string
  variant: SkinVariant
  addedAt: number
  /** Mojang's texture ids for this skin (Mojang re-saves uploads, so the file itself changes) */
  textures?: string[]
}

interface LibraryFile {
  skins: Entry[]
  /** Skins you removed, so Firefly doesn't quietly add them back */
  removed: string[]
}

const dir = (): string => join(fireflyPaths().root, 'skins')
const indexFile = (): string => join(dir(), 'library.json')
const skinFile = (id: string): string => join(dir(), `${id}.png`)

export const skinHash = (bytes: Uint8Array): string =>
  createHash('sha1').update(bytes).digest('hex')

const isTextureKey = (value: unknown): value is string =>
  typeof value === 'string' && /^[0-9a-f]{20,80}$/.test(value)

async function load(): Promise<LibraryFile> {
  try {
    const raw = JSON.parse(await readFile(indexFile(), 'utf8')) as Partial<LibraryFile>
    const skins = (Array.isArray(raw.skins) ? raw.skins : [])
      .filter((e): e is Entry => !!e && isLibraryId(e.id) && isSkinVariant(e.variant))
      .map((e) => ({
        id: e.id,
        name: cleanSkinName(e.name),
        variant: e.variant,
        addedAt: typeof e.addedAt === 'number' ? e.addedAt : 0,
        textures: Array.isArray(e.textures) ? e.textures.filter(isTextureKey).slice(-10) : []
      }))
    const removed = (Array.isArray(raw.removed) ? raw.removed : []).filter(
      (k): k is string => isLibraryId(k) || isTextureKey(k)
    )
    return { skins, removed: removed.slice(-200) }
  } catch {
    return { skins: [], removed: [] }
  }
}

async function save(data: LibraryFile): Promise<void> {
  await mkdir(dir(), { recursive: true })
  await writeFile(`${indexFile()}.tmp`, JSON.stringify(data, null, 2))
  await rename(`${indexFile()}.tmp`, indexFile())
}

const matches = (entry: Entry, hash: string, textureKey?: string): boolean =>
  entry.id === hash || (!!textureKey && !!entry.textures?.includes(textureKey))

/** The library, newest first, with each skin's picture. Missing/broken files are skipped. */
export async function listLibrary(): Promise<LibrarySkin[]> {
  const data = await load()
  const skins = await Promise.all(
    data.skins.map(async (entry): Promise<LibrarySkin | null> => {
      try {
        const bytes = await readFile(skinFile(entry.id))
        if (!isSkinPng(bytes)) return null
        const { id, name, variant, addedAt } = entry
        return { id, name, variant, addedAt, image: dataUrl(bytes) }
      } catch {
        return null
      }
    })
  )
  return skins.filter((s): s is LibrarySkin => !!s).sort((a, b) => b.addedAt - a.addedAt)
}

export const dataUrl = (bytes: Uint8Array): string =>
  `data:image/png;base64,${Buffer.from(bytes).toString('base64')}`

/** Which library skin you're wearing (matched by file or by Mojang's texture id). */
export async function findInLibrary(
  bytes: Uint8Array,
  textureKey?: string
): Promise<string | undefined> {
  const hash = skinHash(bytes)
  return (await load()).skins.find((e) => matches(e, hash, textureKey))?.id
}

/**
 * Saves a skin to the library (or updates the one that's already there).
 * `auto` is for the skin you're already wearing: skipped if you removed it before.
 */
export async function addToLibrary(
  bytes: Uint8Array,
  options: { name: string; variant: SkinVariant; textureKey?: string; auto?: boolean }
): Promise<void> {
  if (!isSkinPng(bytes)) return
  const data = await load()
  const hash = skinHash(bytes)
  const existing = data.skins.find((e) => matches(e, hash, options.textureKey))
  if (existing) {
    if (options.textureKey && !existing.textures?.includes(options.textureKey)) {
      existing.textures = [...(existing.textures ?? []), options.textureKey]
    }
    if (!options.auto) existing.variant = options.variant
    await save(data)
    return
  }
  if (options.auto && data.removed.some((k) => k === hash || k === options.textureKey)) return

  await mkdir(dir(), { recursive: true })
  await writeFile(skinFile(hash), bytes)
  data.skins.push({
    id: hash,
    name: cleanSkinName(options.name),
    variant: options.variant,
    addedAt: Date.now(),
    textures: options.textureKey ? [options.textureKey] : []
  })
  data.removed = data.removed.filter((k) => k !== hash && k !== options.textureKey)
  // Keep it tidy: the oldest skins drop off once the library is full.
  while (data.skins.length > MAX_LIBRARY_SKINS) {
    const oldest = data.skins.reduce((a, b) => (a.addedAt <= b.addedAt ? a : b))
    data.skins = data.skins.filter((e) => e !== oldest)
    await rm(skinFile(oldest.id), { force: true })
  }
  await save(data)
}

export async function removeFromLibrary(id: string): Promise<void> {
  const data = await load()
  const entry = data.skins.find((e) => e.id === id)
  if (!entry) return
  data.skins = data.skins.filter((e) => e !== entry)
  data.removed.push(entry.id, ...(entry.textures ?? []))
  await save(data)
  await rm(skinFile(entry.id), { force: true })
}

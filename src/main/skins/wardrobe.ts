import { mkdir, readFile, rename, writeFile } from 'fs/promises'
import { join } from 'path'
import { isOfficialCapeKey, OFFICIAL_CAPES, type CatalogCape } from '../../shared/capes'
import { fireflyPaths } from '../game/paths'
import { dataUrl } from './library'
import { texture } from './service'

// The Wardrobe's cape try-on: official capes shown on your own 3D player only.
// Your pick is saved in wardrobe.json (so the Wardrobe remembers it).

const file = (): string => join(fireflyPaths().root, 'wardrobe.json')

/** Every official cape whose picture loaded (any that don't load are left out). */
export async function capeCatalog(): Promise<CatalogCape[]> {
  const capes = await Promise.all(
    OFFICIAL_CAPES.map(async (cape): Promise<CatalogCape | null> => {
      const bytes = await texture(`https://textures.minecraft.net/texture/${cape.key}`)
      return bytes ? { ...cape, image: dataUrl(bytes) } : null
    })
  )
  return capes.filter((c): c is CatalogCape => !!c)
}

export async function getTryOn(): Promise<string | null> {
  try {
    const raw = JSON.parse(await readFile(file(), 'utf8')) as { tryOnCape?: unknown }
    return isOfficialCapeKey(raw.tryOnCape) ? raw.tryOnCape : null
  } catch {
    return null
  }
}

export async function setTryOn(key: string | null): Promise<string | null> {
  const tryOnCape = isOfficialCapeKey(key) ? key : null
  await mkdir(fireflyPaths().root, { recursive: true })
  await writeFile(`${file()}.tmp`, JSON.stringify({ tryOnCape }, null, 2))
  await rename(`${file()}.tmp`, file())
  return tryOnCape
}

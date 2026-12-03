import { mkdir, readFile, rename, writeFile } from 'fs/promises'
import { dirname } from 'path'
import { cleanSettings, type LauncherSettings } from '../../shared/settings'
import { fireflyPaths } from '../game/paths'

/** Firefly's own settings (settings.json). Broken or missing files just mean the defaults. */
export async function readSettings(): Promise<LauncherSettings> {
  try {
    return cleanSettings(JSON.parse(await readFile(fireflyPaths().settings, 'utf8')))
  } catch {
    return {}
  }
}

export async function writeSettings(settings: LauncherSettings): Promise<LauncherSettings> {
  const clean = cleanSettings(settings)
  const file = fireflyPaths().settings
  await mkdir(dirname(file), { recursive: true })
  await writeFile(`${file}.tmp`, JSON.stringify(clean, null, 2))
  await rename(`${file}.tmp`, file)
  return clean
}

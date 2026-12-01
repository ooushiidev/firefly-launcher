import type { ResolvedVersion } from '@xmcl/core'
import { fetchJavaRuntimeManifest, installJavaRuntimeTask } from '@xmcl/installer'
import { existsSync } from 'fs'
import { mkdir, writeFile } from 'fs/promises'
import { join } from 'path'

export type ProgressListener = (done: number, total: number) => void

/**
 * Makes sure the exact Java this Minecraft version asks for is installed, straight from Mojang,
 * and returns the path to it. Each Java lives in its own folder (e.g. java\java-runtime-delta),
 * so different game versions can each have the one they need.
 */
export async function ensureJava(
  version: ResolvedVersion,
  javaRoot: string,
  onProgress: ProgressListener
): Promise<string> {
  // Very old versions don't say which Java they want; Mojang's "legacy" one (Java 8) suits them.
  const component = version.javaVersion?.component ?? 'jre-legacy'
  const destination = join(javaRoot, component)
  const executable = join(destination, 'bin', process.platform === 'win32' ? 'java.exe' : 'java')
  const readyMarker = join(destination, '.firefly-ready')

  if (existsSync(executable) && existsSync(readyMarker)) return executable

  await mkdir(destination, { recursive: true })
  const manifest = await fetchJavaRuntimeManifest({ target: component })
  const task = installJavaRuntimeTask({ destination, manifest })
  await task.startAndWait({ onUpdate: () => onProgress(task.progress, task.total) })

  // Only marked ready once everything downloaded, so a cancelled install gets finished next time.
  await writeFile(readyMarker, manifest.version.name)
  return executable
}

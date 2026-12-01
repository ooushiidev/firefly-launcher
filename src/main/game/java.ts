import type { ResolvedVersion } from '@xmcl/core'
import {
  DEFAULT_RUNTIME_ALL_URL,
  installJavaRuntimeTask,
  type JavaRuntimeManifest,
  type JavaRuntimeTarget
} from '@xmcl/installer'
import { existsSync } from 'fs'
import { mkdir, writeFile } from 'fs/promises'
import { join } from 'path'

export type ProgressListener = (done: number, total: number) => void

/** Mojang's name for this computer in its Java list, e.g. "windows-x64". */
export function runtimePlatformKey(platform: NodeJS.Platform, arch: string): string {
  if (platform === 'win32')
    return arch === 'arm64' ? 'windows-arm64' : arch === 'ia32' ? 'windows-x86' : 'windows-x64'
  if (platform === 'darwin') return arch === 'arm64' ? 'mac-os-arm64' : 'mac-os'
  return arch === 'ia32' ? 'linux-i386' : 'linux'
}

async function getJson(url: string): Promise<unknown> {
  const response = await fetch(url, { signal: AbortSignal.timeout(20_000) })
  if (!response.ok) throw new Error(`Mojang replied ${response.status} for ${url}`)
  return response.json()
}

/**
 * Looks up the file list for one Java from Mojang. (Done here rather than by the engine,
 * whose own lookup doesn't work with the current download library.)
 */
async function fetchRuntimeManifest(component: string): Promise<JavaRuntimeManifest> {
  const platformKey = runtimePlatformKey(process.platform, process.arch)
  const all = (await getJson(DEFAULT_RUNTIME_ALL_URL)) as Record<
    string,
    Record<string, JavaRuntimeTarget[] | undefined> | undefined
  >
  const target = all[platformKey]?.[component]?.[0]
  if (!target?.manifest?.url) {
    throw new Error(`Mojang has no ${component} Java for ${platformKey}`)
  }
  const manifest = (await getJson(target.manifest.url)) as { files?: JavaRuntimeManifest['files'] }
  if (!manifest.files || typeof manifest.files !== 'object') {
    throw new Error(`Mojang's file list for ${component} looked wrong`)
  }
  return { target: component, files: manifest.files, version: target.version }
}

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
  const manifest = await fetchRuntimeManifest(component)
  const task = installJavaRuntimeTask({ destination, manifest })
  await task.startAndWait({ onUpdate: () => onProgress(task.progress, task.total) })

  // Only marked ready once everything downloaded, so a cancelled install gets finished next time.
  await writeFile(readyMarker, manifest.version.name)
  return executable
}

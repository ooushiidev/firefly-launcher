import { getVersionList, type MinecraftVersionList } from '@xmcl/installer'
import type { GameVersion, VersionType } from '../../shared/instances'

const KEEP_FOR_MS = 10 * 60 * 1000
let cached: { list: MinecraftVersionList; at: number } | undefined

/** Mojang's list of every version, fetched at most every 10 minutes. */
export async function getMojangVersions(): Promise<MinecraftVersionList> {
  if (cached && Date.now() - cached.at < KEEP_FOR_MS) return cached.list
  const list = await getVersionList()
  cached = { list, at: Date.now() }
  return list
}

const TYPES: VersionType[] = ['release', 'snapshot', 'old_beta', 'old_alpha']

/** The slimmed-down list the screens need, newest first. */
export async function listGameVersions(): Promise<GameVersion[]> {
  const list = await getMojangVersions()
  return list.versions
    .filter((v): v is typeof v & { type: VersionType } => TYPES.includes(v.type as VersionType))
    .map((v) => ({ id: v.id, type: v.type, releaseTime: v.releaseTime }))
}

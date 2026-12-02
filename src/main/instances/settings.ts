import type { Instance, InstancePatch, NewInstance } from '../../shared/instances'
import { latestFabricLoader } from '../game/fabric'
import { createInstance, getInstance, updateInstance, type InstanceChanges } from './store'

/** Makes a new instance. Fabric ones get the newest stable loader locked in, plus Fabric API. */
export async function createWithLoader(input: NewInstance): Promise<Instance> {
  if (input.loader !== 'fabric') return createInstance(input)
  const loaderVersion = await latestFabricLoader(input.version)
  return createInstance(input, { loaderVersion, autoFabricApi: true })
}

/**
 * Applies changes from the settings pop-up. Fabric's loader version only changes when you ask:
 * switching to Fabric, changing Minecraft version (the old loader might not fit), or Update Fabric.
 */
export async function applySettings(id: string, patch: InstancePatch): Promise<Instance> {
  const instance = await getInstance(id)
  if (!instance) throw new Error('That instance no longer exists')
  const { updateFabric, ...plain } = patch
  const changes: InstanceChanges = { ...plain }

  const loader = patch.loader ?? instance.loader
  const version = patch.version ?? instance.version
  const versionChanged = patch.version !== undefined && patch.version !== instance.version
  const switchingToFabric = patch.loader === 'fabric' && instance.loader !== 'fabric'

  if (loader === 'fabric') {
    if (switchingToFabric || versionChanged || updateFabric || !instance.loaderVersion) {
      changes.loaderVersion = await latestFabricLoader(version)
    }
    // A new Minecraft version needs a matching Fabric API too.
    if (switchingToFabric || versionChanged) changes.autoFabricApi = true
  } else if (patch.loader === 'vanilla') {
    changes.loaderVersion = null
    changes.autoFabricApi = false
  }
  return updateInstance(id, changes)
}

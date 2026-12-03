import { useCallback, useEffect, useState } from 'react'
import type { Instance } from '../../../shared/instances'
import type { AddModsResult, InstalledMod, ModHit } from '../../../shared/mods'
import { Lantern, TrashIcon } from '../components/PixelIcons'
import { AddResult } from './AddResult'
import { ModBrowser, ModIcon } from './ModBrowser'

/** Settings → Mods: what's installed (with on/off switches), and a browser to tick and add more. */
export function InstanceModsTab({
  instance,
  locked,
  onSwitchToFabric,
  onBrowsingChange
}: {
  instance: Instance
  locked: boolean
  onSwitchToFabric: () => void
  /** Lets the pop-up grow wider while browsing (two tiles side by side) */
  onBrowsingChange?: (browsing: boolean) => void
}): React.JSX.Element {
  const [view, setView] = useState<'installed' | 'browse'>('installed')
  useEffect(() => {
    onBrowsingChange?.(view === 'browse' && instance.loader === 'fabric')
    return () => onBrowsingChange?.(false)
  }, [view, instance.loader, onBrowsingChange])
  const [mods, setMods] = useState<InstalledMod[] | null>(null)
  const [selected, setSelected] = useState<Map<string, ModHit>>(new Map())
  const [adding, setAdding] = useState(false)
  const [result, setResult] = useState<AddModsResult | null>(null)
  const [problem, setProblem] = useState<string | null>(null)
  // The mod waiting on "Remove?" (asked right in its row)
  const [confirming, setConfirming] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    setMods(await window.firefly.mods.list(instance.id))
  }, [instance.id])
  useEffect(() => {
    void refresh()
  }, [refresh])

  if (instance.loader !== 'fabric') {
    return (
      <div className="settings__soon">
        <Lantern size={52} />
        <p className="settings__soon-title">Mods need Fabric</p>
        <p className="modal__text">
          Switch this instance to Fabric and Firefly sets it up, adds Fabric API, and lets you
          browse mods right here.
        </p>
        <button
          type="button"
          className="play-button play-button--small"
          onClick={onSwitchToFabric}
          disabled={locked}
        >
          Switch to Fabric
        </button>
      </div>
    )
  }

  const installedIds = new Set((mods ?? []).map((m) => m.projectId).filter((p) => !!p))

  const toggleSelected = (hit: ModHit): void =>
    setSelected((current) => {
      const next = new Map(current)
      if (next.has(hit.projectId)) next.delete(hit.projectId)
      else next.set(hit.projectId, hit)
      return next
    })

  const addSelected = async (): Promise<void> => {
    setAdding(true)
    setResult(null)
    const titles = Object.fromEntries([...selected.values()].map((h) => [h.projectId, h.title]))
    try {
      setResult(await window.firefly.mods.add(instance.id, [...selected.keys()], titles))
      setSelected(new Map())
      await refresh()
      setView('installed')
    } catch {
      setProblem('Couldn’t add those mods. Check your internet and try again.')
    }
    setAdding(false)
  }

  const setEnabled = async (mod: InstalledMod, enabled: boolean): Promise<void> => {
    setProblem(null)
    try {
      await window.firefly.mods.setEnabled(instance.id, mod.file, enabled)
    } catch {
      setProblem('Couldn’t change that mod. If the game is open, close it first.')
    }
    await refresh()
  }

  const remove = async (mod: InstalledMod): Promise<void> => {
    setConfirming(null)
    setProblem(null)
    try {
      await window.firefly.mods.remove(instance.id, mod.file)
    } catch {
      setProblem('Couldn’t remove that mod. If the game is open, close it first.')
    }
    await refresh()
  }

  return (
    <div className="settings__stack">
      <div className="segmented">
        <button
          type="button"
          className="segmented__option"
          aria-pressed={view === 'installed'}
          onClick={() => setView('installed')}
        >
          Installed{mods ? ` (${mods.length})` : ''}
        </button>
        <button
          type="button"
          className="segmented__option"
          aria-pressed={view === 'browse'}
          onClick={() => setView('browse')}
        >
          Browse
        </button>
      </div>

      {problem && <p className="soft-note soft-note--problem">{problem}</p>}
      {result && view === 'installed' && <AddResult result={result} />}

      {view === 'installed' && (
        <>
          {mods?.length === 0 && (
            <p className="field__hint">
              No mods yet. Have a look in Browse, or drop .jar files in the mods folder.
            </p>
          )}
          <ul className="mod-list">
            {mods?.map((mod) => (
              <li key={mod.file} className={`mod-row${mod.enabled ? '' : ' mod-row--off'}`}>
                <ModIcon url={mod.iconUrl} />
                <div className="mod-row__text">
                  <p className="mod-row__title">{mod.title ?? mod.file}</p>
                  <p className="mod-row__meta">
                    {mod.title ? (mod.versionNumber ?? mod.file) : 'Added by hand'}
                  </p>
                </div>
                {confirming === mod.file ? (
                  <div className="mod-row__action mod-row__confirm">
                    <span>Remove?</span>
                    <button
                      type="button"
                      className="soft-button"
                      onClick={() => setConfirming(null)}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      className="danger-button danger-button--small"
                      onClick={() => void remove(mod)}
                      autoFocus
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <div className="mod-row__action">
                    <label className="check" title={mod.enabled ? 'Turn off' : 'Turn on'}>
                      <input
                        type="checkbox"
                        checked={mod.enabled}
                        disabled={locked}
                        onChange={(e) => void setEnabled(mod, e.target.checked)}
                        aria-label={`${mod.title ?? mod.file} on or off`}
                      />
                      {mod.enabled ? 'On' : 'Off'}
                    </label>
                    <button
                      type="button"
                      className="icon-button icon-button--danger"
                      onClick={() => setConfirming(mod.file)}
                      disabled={locked}
                      aria-label={`Remove ${mod.title ?? mod.file}`}
                      title="Remove (goes to the Recycle Bin)"
                    >
                      <TrashIcon />
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
          <button
            type="button"
            className="soft-button mod-browser__more"
            onClick={() => window.firefly.instances.openSubfolder(instance.id, 'mods')}
          >
            Open mods folder
          </button>
        </>
      )}

      {view === 'browse' && (
        <>
          <ModBrowser
            columns={2}
            gameVersion={instance.version}
            badge={(hit) => (installedIds.has(hit.projectId) ? 'Installed' : null)}
            action={(hit) =>
              installedIds.has(hit.projectId) ? null : (
                <input
                  type="checkbox"
                  className="tick"
                  checked={selected.has(hit.projectId)}
                  onChange={() => toggleSelected(hit)}
                  aria-label={`Pick ${hit.title}`}
                />
              )
            }
          />
          {selected.size > 0 && (
            <div className="mod-tray">
              <span>
                {selected.size} picked: {[...selected.values()].map((h) => h.title).join(', ')}
              </span>
              <button
                type="button"
                className="play-button play-button--small"
                onClick={addSelected}
                disabled={adding}
              >
                {adding ? 'Adding…' : `Add ${selected.size} mod${selected.size === 1 ? '' : 's'}`}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  )
}

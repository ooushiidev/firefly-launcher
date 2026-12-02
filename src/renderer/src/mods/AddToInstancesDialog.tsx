import { useEffect, useState } from 'react'
import type { Instance } from '../../../shared/instances'
import type { AddModsResult, ModHit } from '../../../shared/mods'
import { Modal } from '../components/Modal'
import { InstanceIconView } from '../instances/InstanceIcons'
import { AddResult } from './AddResult'

/** "Which instance(s)?" for the Mods page. Only Fabric instances the mod supports can be ticked. */
export function AddToInstancesDialog({
  hit,
  instances,
  onClose,
  onAdded
}: {
  hit: ModHit
  instances: Instance[]
  onClose: () => void
  /** Called once the mod is in at least one instance */
  onAdded: (projectId: string) => void
}): React.JSX.Element {
  const [supported, setSupported] = useState<Set<string> | null | 'failed'>(null)
  const [chosen, setChosen] = useState<Set<string>>(new Set())
  const [working, setWorking] = useState(false)
  const [results, setResults] = useState<{ name: string; result: AddModsResult }[] | null>(null)

  useEffect(() => {
    window.firefly.mods
      .supported(hit.projectId)
      .then((versions) => setSupported(new Set(versions)))
      .catch(() => setSupported('failed'))
  }, [hit.projectId])

  const why = (instance: Instance): string | null => {
    if (instance.loader !== 'fabric') return 'Needs Fabric'
    if (supported instanceof Set && !supported.has(instance.version)) {
      return `No version for ${instance.version}`
    }
    return null
  }

  const toggle = (id: string): void =>
    setChosen((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  const add = async (): Promise<void> => {
    setWorking(true)
    const done: { name: string; result: AddModsResult }[] = []
    for (const instance of instances.filter((i) => chosen.has(i.id))) {
      try {
        const result = await window.firefly.mods.add(instance.id, [hit.projectId], {
          [hit.projectId]: hit.title
        })
        done.push({ name: instance.name, result })
      } catch {
        done.push({
          name: instance.name,
          result: {
            added: [],
            alreadyHad: [],
            failed: [{ title: hit.title, reason: 'Download failed' }]
          }
        })
      }
    }
    setResults(done)
    setWorking(false)
    if (done.some(({ result }) => result.added.length > 0 || result.alreadyHad.length > 0)) {
      onAdded(hit.projectId)
    }
  }

  return (
    <Modal title={`Add ${hit.title}`} onClose={onClose}>
      {results ? (
        <>
          {results.map(({ name, result }) => (
            <div key={name} className="add-result__group">
              <p className="field__label">{name}</p>
              <AddResult result={result} />
            </div>
          ))}
          <div className="modal__actions">
            <button type="button" className="play-button play-button--small" onClick={onClose}>
              Done
            </button>
          </div>
        </>
      ) : (
        <>
          <p className="modal__text">Which instances should it go in?</p>
          {supported === null && (
            <p className="field__hint">Checking which versions it supports…</p>
          )}
          {supported === 'failed' && (
            <p className="soft-note soft-note--problem">
              Couldn’t check with Modrinth. You can still try; Firefly will say if it doesn’t fit.
            </p>
          )}
          {instances.length === 0 && (
            <p className="soft-note">Make a Fabric instance first, then come back to add mods.</p>
          )}
          <ul className="pick-list">
            {instances.map((instance) => {
              const blocked = supported === null ? 'Checking…' : why(instance)
              return (
                <li key={instance.id}>
                  <label className={`pick-list__row${blocked ? ' pick-list__row--off' : ''}`}>
                    <input
                      type="checkbox"
                      className="tick"
                      checked={chosen.has(instance.id)}
                      disabled={!!blocked || working}
                      onChange={() => toggle(instance.id)}
                    />
                    <InstanceIconView icon={instance.icon} size={32} />
                    <span className="pick-list__name">
                      {instance.name}
                      <span className="pick-list__meta">
                        {instance.version} · {instance.loader === 'fabric' ? 'Fabric' : 'Vanilla'}
                      </span>
                    </span>
                    {blocked && <span className="pick-list__why">{blocked}</span>}
                  </label>
                </li>
              )
            })}
          </ul>
          <div className="modal__actions">
            <button type="button" className="soft-button" onClick={onClose}>
              Cancel
            </button>
            <button
              type="button"
              className="play-button play-button--small"
              disabled={chosen.size === 0 || working}
              onClick={add}
            >
              {working ? 'Adding…' : chosen.size > 1 ? `Add to ${chosen.size} instances` : 'Add'}
            </button>
          </div>
        </>
      )}
    </Modal>
  )
}

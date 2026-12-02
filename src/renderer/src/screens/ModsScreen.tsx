import { useEffect, useState } from 'react'
import type { ModHit } from '../../../shared/mods'
import { useInstances } from '../instances/useInstances'
import { AddToInstancesDialog } from '../mods/AddToInstancesDialog'
import { ModBrowser } from '../mods/ModBrowser'

/** The sidebar Mods page: browse everything, then choose which instances each mod goes in. */
export function ModsScreen(): React.JSX.Element {
  const { instances } = useInstances()
  const [forInstance, setForInstance] = useState('')
  const [adding, setAdding] = useState<ModHit | null>(null)
  const [installed, setInstalled] = useState<Set<string>>(new Set())
  // Mods added since opening this page, so their tiles can dull out with an "Added" badge.
  const [added, setAdded] = useState<Set<string>>(new Set())

  const fabric = (instances ?? []).filter((i) => i.loader === 'fabric')
  const target = fabric.find((i) => i.id === forInstance)

  // When browsing for one instance, mark the mods it already has.
  useEffect(() => {
    if (!target) {
      setInstalled(new Set())
      return
    }
    void window.firefly.mods
      .list(target.id)
      .then((mods) =>
        setInstalled(new Set(mods.map((m) => m.projectId).filter((p) => !!p) as string[]))
      )
  }, [target, adding])

  return (
    <section className="screen screen--wide" aria-labelledby="mods-title">
      <div className="screen__heading">
        <h1 id="mods-title">Mods</h1>
        <p className="screen__sub">
          Fabric mods from Modrinth. Pick one, then choose where it goes.
        </p>
      </div>

      <div className="mods-page">
        <label className="mods-page__for">
          <span className="field__label">Show mods for</span>
          <select
            className="field__input"
            value={forInstance}
            onChange={(e) => setForInstance(e.target.value)}
          >
            <option value="">Any version</option>
            {fabric.map((i) => (
              <option key={i.id} value={i.id}>
                {i.name} ({i.version})
              </option>
            ))}
          </select>
        </label>

        <ModBrowser
          columns={3}
          gameVersion={target?.version}
          badge={(hit) =>
            installed.has(hit.projectId) ? 'Installed' : added.has(hit.projectId) ? 'Added' : null
          }
          action={(hit) => {
            const done = installed.has(hit.projectId) || added.has(hit.projectId)
            return (
              <button
                type="button"
                className={done ? 'soft-button' : 'play-button play-button--small'}
                onClick={() => setAdding(hit)}
                title={done ? 'Add to another instance' : undefined}
              >
                {done ? 'Add again' : 'Add'}
              </button>
            )
          }}
        />
      </div>

      {adding && (
        <AddToInstancesDialog
          hit={adding}
          instances={instances ?? []}
          onClose={() => setAdding(null)}
          onAdded={(id) => setAdded((current) => new Set(current).add(id))}
        />
      )}
    </section>
  )
}

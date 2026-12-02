import { useCallback, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { isBusy } from '../../../shared/game'
import type { Instance } from '../../../shared/instances'
import { Campfire, PlusIcon } from '../components/PixelIcons'
import { GameActivity } from '../game/GameActivity'
import { useGame } from '../game/useGame'
import { DeleteDialog } from '../instances/DeleteDialog'
import { InstanceCard } from '../instances/InstanceCard'
import { InstanceSettingsDialog } from '../instances/InstanceSettingsDialog'
import { NewInstanceDialog } from '../instances/NewInstanceDialog'
import { useInstances } from '../instances/useInstances'

export function InstancesScreen(): React.JSX.Element {
  const { instances, refresh } = useInstances()
  const { status, log, launch } = useGame()
  const [creating, setCreating] = useState(false)
  const [deleting, setDeleting] = useState<Instance | null>(null)
  const [settingsFor, setSettingsFor] = useState<Instance | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  // Little notes ("Deleted", "Duplicated") fade away by themselves.
  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 2600)
    return () => clearTimeout(timer)
  }, [toast])

  const duplicate = async (instance: Instance): Promise<void> => {
    try {
      await window.firefly.instances.duplicate(instance.id)
      setToast(`Made a copy of “${instance.name}”`)
    } catch {
      setToast('Couldn’t copy it. If the game is open, close it first.')
    }
    await refresh()
  }

  const active = instances?.find((i) => i.id === status.instanceId)

  const onSettingsSaved = useCallback(
    (updated: Instance, message: string) => {
      setSettingsFor(updated)
      setToast(message)
      void refresh()
    },
    [refresh]
  )

  return (
    <section className="screen" aria-labelledby="instances-title">
      <div className="screen__heading">
        <h1 id="instances-title">Your instances</h1>
        <p className="screen__sub">Pick a spot by the trees and settle in.</p>
      </div>

      <div className="instance-grid">
        {instances?.map((instance) => (
          <InstanceCard
            key={instance.id}
            instance={instance}
            status={status}
            onPlay={() => launch(instance.id)}
            onSettings={() => setSettingsFor(instance)}
            onDuplicate={() => void duplicate(instance)}
            onDelete={() => setDeleting(instance)}
          />
        ))}

        {instances?.length === 0 && (
          <div className="empty-note">
            <Campfire size={64} />
            <div>
              <p className="empty-note__title">No instances yet</p>
              <p className="empty-note__text">
                Press the <strong>+</strong> in the corner to make your first one. Name it, pick a
                version, and you’re set.
              </p>
            </div>
          </div>
        )}
      </div>

      <GameActivity
        status={status}
        log={log}
        instanceName={active?.name}
        onRetry={() => status.instanceId && launch(status.instanceId)}
      />

      {/* The little + bubble in the corner, for making a new instance */}
      {createPortal(
        <button
          type="button"
          className="fab"
          onClick={() => setCreating(true)}
          aria-label="New instance"
        >
          <PlusIcon />
          <span className="fab__label">New instance</span>
        </button>,
        document.body
      )}

      {creating && (
        <NewInstanceDialog
          onClose={() => setCreating(false)}
          onCreated={(instance) => {
            setCreating(false)
            setToast(`“${instance.name}” is ready. Press Play when you are!`)
            void refresh()
          }}
        />
      )}

      {settingsFor && (
        <InstanceSettingsDialog
          instance={settingsFor}
          locked={status.instanceId === settingsFor.id && isBusy(status.stage)}
          onClose={() => setSettingsFor(null)}
          onSaved={onSettingsSaved}
        />
      )}

      {deleting && (
        <DeleteDialog
          instance={deleting}
          onClose={() => setDeleting(null)}
          onDeleted={() => {
            setToast(`Deleted “${deleting.name}” (it’s in the Recycle Bin)`)
            setDeleting(null)
            void refresh()
          }}
        />
      )}

      {toast && (
        <div className="toast" role="status" key={toast}>
          {toast}
        </div>
      )}
    </section>
  )
}

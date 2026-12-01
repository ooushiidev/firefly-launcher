import { useEffect, useMemo, useState } from 'react'
import {
  INSTANCE_ICONS,
  isBeforeExtras,
  MAX_NAME_LENGTH,
  type GameVersion,
  type Instance,
  type InstanceIcon
} from '../../../shared/instances'
import { Modal } from '../components/Modal'
import { ICON_LABELS, InstanceIconView } from './InstanceIcons'

type Loading =
  { state: 'loading' } | { state: 'failed' } | { state: 'ready'; versions: GameVersion[] }

export function NewInstanceDialog({
  onClose,
  onCreated
}: {
  onClose: () => void
  onCreated: (instance: Instance) => void
}): React.JSX.Element {
  const [versions, setVersions] = useState<Loading>({ state: 'loading' })
  const [name, setName] = useState('')
  const [icon, setIcon] = useState<InstanceIcon>('grass')
  const [versionId, setVersionId] = useState('')
  const [showSnapshots, setShowSnapshots] = useState(false)
  const [showOld, setShowOld] = useState(false)
  const [saving, setSaving] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)

  const loadVersions = (): void => {
    setVersions({ state: 'loading' })
    window.firefly.versions
      .list()
      .then((list) => setVersions({ state: 'ready', versions: list }))
      .catch(() => setVersions({ state: 'failed' }))
  }
  useEffect(loadVersions, [])

  const shown = useMemo(() => {
    if (versions.state !== 'ready') return []
    return versions.versions.filter(
      (v) =>
        v.type === 'release' ||
        (showSnapshots && v.type === 'snapshot') ||
        (showOld && (v.type === 'old_beta' || v.type === 'old_alpha'))
    )
  }, [versions, showSnapshots, showOld])

  // Default to the newest release, and keep the choice valid when the toggles change.
  useEffect(() => {
    if (shown.length && !shown.some((v) => v.id === versionId)) setVersionId(shown[0].id)
  }, [shown, versionId])

  const chosen = shown.find((v) => v.id === versionId)
  const trimmed = name.trim()
  const canCreate = !!trimmed && !!chosen && !saving

  const create = async (): Promise<void> => {
    if (!canCreate || !chosen) return
    setSaving(true)
    setProblem(null)
    try {
      const instance = await window.firefly.instances.create({
        name: trimmed,
        icon,
        version: chosen.id,
        loader: 'vanilla'
      })
      onCreated(instance)
    } catch {
      setProblem('Couldn’t save that instance. Try again?')
      setSaving(false)
    }
  }

  return (
    <Modal title="New instance" onClose={onClose}>
      <form
        className="new-instance-form"
        onSubmit={(e) => {
          e.preventDefault()
          void create()
        }}
      >
        <label className="field">
          <span className="field__label">Name</span>
          <input
            className="field__input"
            value={name}
            maxLength={MAX_NAME_LENGTH}
            placeholder="Instance name"
            onChange={(e) => setName(e.target.value)}
          />
        </label>

        <fieldset className="field">
          <legend className="field__label">Icon</legend>
          <div className="icon-picker">
            {INSTANCE_ICONS.map((option) => (
              <button
                key={option}
                type="button"
                className="icon-picker__option"
                aria-pressed={icon === option}
                aria-label={ICON_LABELS[option]}
                title={ICON_LABELS[option]}
                onClick={() => setIcon(option)}
              >
                <InstanceIconView icon={option} size={36} />
              </button>
            ))}
          </div>
        </fieldset>

        <div className="field">
          <label className="field__label" htmlFor="new-instance-version">
            Version
          </label>
          {versions.state === 'loading' && <p className="field__hint">Fetching versions…</p>}
          {versions.state === 'failed' && (
            <p className="field__hint">
              Couldn’t reach Mojang for the version list.{' '}
              <button type="button" className="link-button" onClick={loadVersions}>
                Try again
              </button>
            </p>
          )}
          {versions.state === 'ready' && (
            <>
              <select
                id="new-instance-version"
                className="field__input"
                value={versionId}
                onChange={(e) => setVersionId(e.target.value)}
              >
                {shown.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.id}
                    {v.type === 'snapshot'
                      ? ' (snapshot)'
                      : v.type.startsWith('old')
                        ? ' (old)'
                        : ''}
                  </option>
                ))}
              </select>
              <div className="field__toggles">
                <label className="check">
                  <input
                    type="checkbox"
                    checked={showSnapshots}
                    onChange={(e) => setShowSnapshots(e.target.checked)}
                  />
                  Snapshots
                </label>
                <label className="check">
                  <input
                    type="checkbox"
                    checked={showOld}
                    onChange={(e) => setShowOld(e.target.checked)}
                  />
                  Old alpha &amp; beta
                </label>
              </div>
            </>
          )}
          {chosen && isBeforeExtras(chosen) && (
            <p className="soft-note">
              🍂 Firefly’s extras (the Right Ctrl menu, Better Screenshots, capes) are for 1.21 and
              newer. This version still plays normally, just without them.
            </p>
          )}
          {chosen && chosen.type === 'snapshot' && (
            <p className="soft-note">
              🧪 Snapshots are test builds. Firefly’s extras might not support them yet.
            </p>
          )}
        </div>

        <fieldset className="field">
          <legend className="field__label">Loader</legend>
          <div className="segmented">
            <button type="button" className="segmented__option" aria-pressed="true">
              Vanilla
            </button>
            <button
              type="button"
              className="segmented__option"
              disabled
              title="Fabric is coming in the next step"
            >
              Fabric <span className="segmented__soon">soon</span>
            </button>
          </div>
        </fieldset>

        {problem && <p className="soft-note soft-note--problem">{problem}</p>}

        <div className="modal__actions">
          <button type="button" className="soft-button" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="play-button play-button--small" disabled={!canCreate}>
            {saving ? 'Creating…' : 'Create'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

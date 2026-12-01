import { useCallback, useState } from 'react'
import {
  MAX_NAME_LENGTH,
  type GameVersion,
  type Instance,
  type InstanceIcon
} from '../../../shared/instances'
import { Modal } from '../components/Modal'
import { IconPicker } from './IconPicker'
import { useVersions, VersionPicker } from './VersionPicker'

export function NewInstanceDialog({
  onClose,
  onCreated
}: {
  onClose: () => void
  onCreated: (instance: Instance) => void
}): React.JSX.Element {
  const { versions, reload } = useVersions()
  const [name, setName] = useState('')
  const [icon, setIcon] = useState<InstanceIcon>('grass')
  const [version, setVersion] = useState<GameVersion | null>(null)
  const [saving, setSaving] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)
  const pickVersion = useCallback((v: GameVersion) => setVersion(v), [])

  const trimmed = name.trim()
  const canCreate = !!trimmed && !!version && !saving

  const create = async (): Promise<void> => {
    if (!canCreate || !version) return
    setSaving(true)
    setProblem(null)
    try {
      const instance = await window.firefly.instances.create({
        name: trimmed,
        icon,
        version: version.id,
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

        <IconPicker value={icon} onChange={setIcon} />

        <VersionPicker
          versions={versions}
          reload={reload}
          value={version?.id ?? ''}
          onChange={pickVersion}
        />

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

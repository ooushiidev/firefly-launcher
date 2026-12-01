import { useState } from 'react'
import type { Instance } from '../../../shared/instances'
import { Modal } from '../components/Modal'

export function DeleteDialog({
  instance,
  onClose,
  onDeleted
}: {
  instance: Instance
  onClose: () => void
  onDeleted: () => void
}): React.JSX.Element {
  const [working, setWorking] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)

  const remove = async (): Promise<void> => {
    setWorking(true)
    setProblem(null)
    try {
      await window.firefly.instances.remove(instance.id)
      onDeleted()
    } catch {
      setProblem('Couldn’t delete it. If the game is open, close it and try again.')
      setWorking(false)
    }
  }

  return (
    <Modal title={`Delete “${instance.name}”?`} onClose={onClose}>
      <p className="modal__text">
        Its worlds, mods, settings and screenshots go with it. It’ll go to the{' '}
        <strong>Recycle Bin</strong>, so you can bring it back if you change your mind.
      </p>
      {problem && <p className="soft-note soft-note--problem">{problem}</p>}
      <div className="modal__actions">
        <button type="button" className="soft-button" onClick={onClose}>
          Cancel
        </button>
        <button type="button" className="danger-button" onClick={remove} disabled={working}>
          {working ? 'Deleting…' : 'Delete'}
        </button>
      </div>
    </Modal>
  )
}

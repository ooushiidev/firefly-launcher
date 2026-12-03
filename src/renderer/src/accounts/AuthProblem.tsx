import type { FriendlyAuthError } from '../../../shared/accounts'
import { Modal } from '../components/Modal'

/** Explains why sign-in didn't work, with a link that helps fix it if there is one. */
export function AuthProblem({
  problem,
  onClose,
  onRetry
}: {
  problem: FriendlyAuthError
  onClose: () => void
  onRetry: () => void
}): React.JSX.Element {
  return (
    <Modal title={problem.title} onClose={onClose}>
      <p className="modal__text">{problem.message}</p>
      <div className="modal__actions">
        {problem.helpUrl && (
          <a className="soft-button" href={problem.helpUrl} target="_blank" rel="noreferrer">
            Show me how
          </a>
        )}
        <button type="button" className="soft-button" onClick={onClose}>
          Close
        </button>
        <button type="button" className="play-button play-button--small" onClick={onRetry}>
          Try again
        </button>
      </div>
    </Modal>
  )
}

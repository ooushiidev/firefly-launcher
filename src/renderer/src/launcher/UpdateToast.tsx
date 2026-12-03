import { useState } from 'react'
import { useUpdates } from './useUpdates'

/** A cosy note in the corner once a new Firefly has downloaded: restart now, or it installs on close. */
export function UpdateToast(): React.JSX.Element | null {
  const update = useUpdates()
  const [hidden, setHidden] = useState<string | null>(null)
  if (update?.state !== 'ready' || hidden === update.version) return null
  return (
    <div className="update-toast" role="status">
      <span className="update-toast__spark">✨</span>
      <div className="update-toast__text">
        <p className="update-toast__title">Firefly {update.version} is ready</p>
        <p className="update-toast__sub">
          Restart to update, or it’ll install next time you close.
        </p>
      </div>
      <button type="button" className="soft-button" onClick={() => setHidden(update.version)}>
        Later
      </button>
      <button
        type="button"
        className="play-button play-button--small"
        onClick={() => window.firefly.updates.install()}
      >
        Restart
      </button>
    </div>
  )
}

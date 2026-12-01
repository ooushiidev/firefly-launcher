import { useState } from 'react'
import { Campfire, PlusIcon } from '../components/PixelIcons'
import { TestLaunchCard } from '../game/TestLaunchCard'

export function InstancesScreen(): React.JSX.Element {
  const [nudge, setNudge] = useState(false)

  return (
    <section className="screen" aria-labelledby="instances-title">
      <div className="screen__heading">
        <h1 id="instances-title">Your instances</h1>
        <p className="screen__sub">Pick a spot by the trees and settle in.</p>
      </div>

      <TestLaunchCard />

      <div className="instance-grid">
        <button
          type="button"
          className="new-instance"
          onClick={() => setNudge(true)}
          aria-describedby={nudge ? 'new-instance-note' : undefined}
        >
          <span className="new-instance__icon">
            <PlusIcon />
          </span>
          New instance
        </button>

        <div className="empty-note">
          <Campfire size={64} />
          <div>
            <p className="empty-note__title">No instances yet</p>
            <p className="empty-note__text">
              Your worlds will sit here as little wooden plaques. Make your first one to get the
              fire going.
            </p>
            {nudge && (
              <p id="new-instance-note" className="empty-note__soon" role="status">
                🌱 Making instances is coming in the next step. Hang tight!
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

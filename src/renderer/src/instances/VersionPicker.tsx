import { useEffect, useMemo, useState } from 'react'
import { isBeforeExtras, type GameVersion } from '../../../shared/instances'

export type VersionsState =
  { state: 'loading' } | { state: 'failed' } | { state: 'ready'; versions: GameVersion[] }

/** Mojang's version list, with a retry for when it can't be reached. */
export function useVersions(): { versions: VersionsState; reload: () => void } {
  const [versions, setVersions] = useState<VersionsState>({ state: 'loading' })
  const reload = (): void => {
    setVersions({ state: 'loading' })
    window.firefly.versions
      .list()
      .then((list) => setVersions({ state: 'ready', versions: list }))
      .catch(() => setVersions({ state: 'failed' }))
  }
  useEffect(reload, [])
  return { versions, reload }
}

/**
 * The version dropdown with the Snapshots / Old alpha & beta toggles and the soft notes.
 * Used by both the New instance pop-up and instance settings.
 */
export function VersionPicker({
  versions,
  reload,
  value,
  onChange,
  keep
}: {
  versions: VersionsState
  reload: () => void
  value: string
  onChange: (version: GameVersion) => void
  /** A version to always list, even if the toggles would hide it (the instance's current one). */
  keep?: string
}): React.JSX.Element {
  const [showSnapshots, setShowSnapshots] = useState(false)
  const [showOld, setShowOld] = useState(false)

  const shown = useMemo(() => {
    if (versions.state !== 'ready') return []
    return versions.versions.filter(
      (v) =>
        v.id === keep ||
        v.type === 'release' ||
        (showSnapshots && v.type === 'snapshot') ||
        (showOld && (v.type === 'old_beta' || v.type === 'old_alpha'))
    )
  }, [versions, showSnapshots, showOld, keep])

  // Default to the newest release, and keep the choice valid when the toggles change.
  useEffect(() => {
    if (shown.length && !shown.some((v) => v.id === value)) onChange(shown[0])
  }, [shown, value, onChange])

  const chosen = shown.find((v) => v.id === value)

  return (
    <div className="field">
      <label className="field__label" htmlFor="version-picker">
        Version
      </label>
      {versions.state === 'loading' && <p className="field__hint">Fetching versions…</p>}
      {versions.state === 'failed' && (
        <p className="field__hint">
          Couldn’t reach Mojang for the version list.{' '}
          <button type="button" className="link-button" onClick={reload}>
            Try again
          </button>
        </p>
      )}
      {versions.state === 'ready' && (
        <>
          <select
            id="version-picker"
            className="field__input"
            value={value}
            onChange={(e) => {
              const picked = shown.find((v) => v.id === e.target.value)
              if (picked) onChange(picked)
            }}
          >
            {shown.map((v) => (
              <option key={v.id} value={v.id}>
                {v.id}
                {v.type === 'snapshot' ? ' (snapshot)' : v.type.startsWith('old') ? ' (old)' : ''}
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
  )
}

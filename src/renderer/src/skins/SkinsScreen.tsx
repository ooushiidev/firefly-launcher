import { useState } from 'react'
import type { LibrarySkin, OwnedCape } from '../../../shared/skins'
import { AuthProblem } from '../accounts/AuthProblem'
import { useAccounts } from '../accounts/useAccounts'
import { PlayerHead, TrashIcon } from '../components/PixelIcons'
import { CapeFront, SkinFront } from './pixelPreviews'
import { SkinViewer3D } from './SkinViewer3D'
import { useSkins, type Problem } from './useSkins'

/** The Skins page: your official look (skin + capes you own), changed through Mojang. */
export default function SkinsScreen(): React.JSX.Element {
  const accounts = useAccounts()
  const activeId = accounts.state?.activeId
  const skins = useSkins(activeId)
  const { look, pending } = skins
  const [elytra, setElytra] = useState(false)
  const [dragging, setDragging] = useState(false)

  const signedOut = accounts.state !== null && !activeId
  const shown = pending ?? (look?.skin ? { image: look.skin, variant: look.variant } : null)
  const activeCape = look?.capes.find((c) => c.active) ?? null
  const variant = pending?.variant ?? look?.variant ?? 'classic'
  const working = skins.busy !== null

  return (
    <section className="screen screen--wide" aria-labelledby="skins-title">
      <div className="screen__heading">
        <h1 id="skins-title">Skins</h1>
        <p className="screen__sub">
          Your official look. Changes show for everyone, in-game and on servers.
        </p>
      </div>

      {signedOut ? (
        <div className="settings-card skins-signin">
          <PlayerHead size={56} />
          <div>
            <p className="settings-card__title">Sign in to change your skin</p>
            <p className="field__hint">Your skin and capes live on your Minecraft account.</p>
          </div>
          <button
            type="button"
            className="play-button play-button--small"
            onClick={() => void accounts.signIn()}
            disabled={accounts.signingIn}
          >
            {accounts.signingIn ? 'Signing in…' : 'Sign in'}
          </button>
        </div>
      ) : (
        <div className="skins">
          {/* Left: the 3D player. Drop a skin PNG anywhere on it to try it on. */}
          <div
            className={`skin-stage${dragging ? ' skin-stage--drop' : ''}`}
            onDragOver={(e) => {
              e.preventDefault()
              setDragging(true)
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault()
              setDragging(false)
              const file = e.dataTransfer.files[0]
              if (file) void skins.dropFile(file)
            }}
          >
            <SkinViewer3D
              skin={shown?.image ?? null}
              variant={shown?.variant ?? 'classic'}
              cape={activeCape?.image ?? null}
              elytra={elytra}
              name={look?.name ?? ''}
              waveKey={skins.waveKey}
            />

            {skins.loading && <p className="skin-stage__status">Fetching your look…</p>}
            {dragging && <p className="skin-stage__status">Drop to try it on</p>}

            {pending ? (
              <div className="skin-stage__pending" role="status">
                <div>
                  <p className="skin-stage__pending-title">Trying on “{pending.name}”</p>
                  <p className="field__hint">Not on your account yet.</p>
                </div>
                <button
                  type="button"
                  className="soft-button"
                  onClick={skins.cancel}
                  disabled={working}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="play-button play-button--small"
                  onClick={() => void skins.apply()}
                  disabled={working}
                >
                  {skins.busy === 'skin' ? 'Applying…' : 'Apply skin'}
                </button>
              </div>
            ) : (
              <div className="skin-stage__footer">
                <span className="skin-stage__hint">Drag to turn · drop a skin PNG here</span>
                {activeCape && (
                  <div className="segmented" role="group" aria-label="Show on your back">
                    <button
                      type="button"
                      className="segmented__option"
                      aria-pressed={!elytra}
                      onClick={() => setElytra(false)}
                    >
                      Cape
                    </button>
                    <button
                      type="button"
                      className="segmented__option"
                      aria-pressed={elytra}
                      onClick={() => setElytra(true)}
                    >
                      Elytra
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right: skin controls, the library, and your capes */}
          <div className="skins__side">
            {skins.loadProblem && (
              <ProblemNote
                problem={skins.loadProblem}
                onRetry={skins.reload}
                onSignIn={() => void accounts.signIn()}
              />
            )}
            {skins.notice && (
              <ProblemNote
                problem={skins.notice}
                onClose={skins.clearNotice}
                onSignIn={() => void accounts.signIn()}
              />
            )}

            <div className="settings-card">
              <div className="skins__card-head">
                <p className="settings-card__title">Skin</p>
                <ResetButton
                  onReset={() => void skins.reset()}
                  disabled={working || !look}
                  busy={skins.busy === 'reset'}
                />
              </div>
              <div className="skins__row">
                <button
                  type="button"
                  className="soft-button"
                  onClick={() => void skins.pickFile()}
                  disabled={working || !look}
                >
                  Upload skin…
                </button>
                <div className="segmented" role="group" aria-label="Arms">
                  <button
                    type="button"
                    className="segmented__option"
                    aria-pressed={variant === 'classic'}
                    onClick={() => skins.setVariant('classic')}
                    disabled={working || !shown}
                  >
                    Classic arms
                  </button>
                  <button
                    type="button"
                    className="segmented__option"
                    aria-pressed={variant === 'slim'}
                    onClick={() => skins.setVariant('slim')}
                    disabled={working || !shown}
                  >
                    Slim arms
                  </button>
                </div>
              </div>
            </div>

            <div className="settings-card">
              <p className="settings-card__title">Your skin library</p>
              <p className="field__hint">
                Every skin you wear is saved here. Click one to try it on.
              </p>
              {skins.library.length === 0 ? (
                <p className="skins__empty">Skins you upload will show up here.</p>
              ) : (
                <div className="skin-tiles">
                  {skins.library.map((skin) => (
                    <LibraryTile
                      key={skin.id}
                      skin={skin}
                      wearing={skin.id === look?.wornLibraryId}
                      selected={pending?.libraryId === skin.id}
                      disabled={working || !look}
                      onPick={() => skins.tryOn(skin)}
                      onRemove={() => void skins.removeFromLibrary(skin.id)}
                    />
                  ))}
                </div>
              )}
            </div>

            <div className="settings-card">
              <p className="settings-card__title">Capes</p>
              {look && look.capes.length === 0 ? (
                <p className="skins__empty">Your account doesn’t own any capes yet.</p>
              ) : (
                <div className="skin-tiles">
                  <button
                    type="button"
                    className="skin-tile skin-tile--none"
                    aria-pressed={!!look && !activeCape}
                    onClick={() => void skins.setCape(null)}
                    disabled={working || !look || !activeCape}
                  >
                    <span className="skin-tile__art skin-tile__art--none">✕</span>
                    <span className="skin-tile__name">No cape</span>
                  </button>
                  {look?.capes.map((cape) => (
                    <CapeTile
                      key={cape.id}
                      cape={cape}
                      disabled={working}
                      onPick={() => void skins.setCape(cape.id)}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {accounts.problem && (
        <AuthProblem
          problem={accounts.problem}
          onClose={accounts.clearProblem}
          onRetry={() => void accounts.signIn()}
        />
      )}
    </section>
  )
}

function ProblemNote({
  problem,
  onRetry,
  onClose,
  onSignIn
}: {
  problem: Problem
  onRetry?: () => void
  onClose?: () => void
  onSignIn: () => void
}): React.JSX.Element {
  return (
    <div className="skins-note" role="alert">
      <div>
        <p className="settings-card__title">{problem.error.title}</p>
        <p className="field__hint">{problem.error.message}</p>
      </div>
      {problem.signIn && (
        <button type="button" className="play-button play-button--small" onClick={onSignIn}>
          Sign in
        </button>
      )}
      {onRetry && (
        <button type="button" className="soft-button" onClick={onRetry}>
          Try again
        </button>
      )}
      {onClose && (
        <button type="button" className="soft-button" onClick={onClose}>
          OK
        </button>
      )}
    </div>
  )
}

/** "Reset to default" asks first, right where you clicked. */
function ResetButton({
  onReset,
  disabled,
  busy
}: {
  onReset: () => void
  disabled: boolean
  busy: boolean
}): React.JSX.Element {
  const [asking, setAsking] = useState(false)
  if (busy) {
    return (
      <button type="button" className="soft-button" disabled>
        Resetting…
      </button>
    )
  }
  if (asking) {
    return (
      <span className="skins__confirm">
        Back to a default skin?
        <button
          type="button"
          className="soft-button"
          onClick={() => {
            setAsking(false)
            onReset()
          }}
        >
          Yes
        </button>
        <button type="button" className="soft-button" onClick={() => setAsking(false)}>
          No
        </button>
      </span>
    )
  }
  return (
    <button
      type="button"
      className="soft-button skins__reset"
      onClick={() => setAsking(true)}
      disabled={disabled}
    >
      Reset to default
    </button>
  )
}

function LibraryTile({
  skin,
  wearing,
  selected,
  disabled,
  onPick,
  onRemove
}: {
  skin: LibrarySkin
  wearing: boolean
  selected: boolean
  disabled: boolean
  onPick: () => void
  onRemove: () => void
}): React.JSX.Element {
  const [asking, setAsking] = useState(false)
  return (
    <div className="skin-tile-wrap">
      <button
        type="button"
        className="skin-tile"
        aria-pressed={selected}
        data-wearing={wearing || undefined}
        onClick={onPick}
        disabled={disabled}
        title={skin.name}
      >
        <span className="skin-tile__art">
          <SkinFront image={skin.image} variant={skin.variant} />
        </span>
        <span className="skin-tile__name">{skin.name}</span>
        {wearing && <span className="skin-tile__badge">Wearing</span>}
      </button>
      {!wearing &&
        (asking ? (
          <span className="skin-tile__confirm">
            Remove?
            <button
              type="button"
              onClick={() => {
                setAsking(false)
                onRemove()
              }}
            >
              Yes
            </button>
            <button type="button" onClick={() => setAsking(false)}>
              No
            </button>
          </span>
        ) : (
          <button
            type="button"
            className="skin-tile__remove icon-button--danger"
            aria-label={`Remove ${skin.name} from the library`}
            onClick={() => setAsking(true)}
          >
            <TrashIcon size={16} />
          </button>
        ))}
    </div>
  )
}

function CapeTile({
  cape,
  disabled,
  onPick
}: {
  cape: OwnedCape
  disabled: boolean
  onPick: () => void
}): React.JSX.Element {
  return (
    <button
      type="button"
      className="skin-tile"
      aria-pressed={cape.active}
      data-wearing={cape.active || undefined}
      onClick={onPick}
      disabled={disabled || cape.active}
      title={cape.name}
    >
      <span className="skin-tile__art">
        <CapeFront image={cape.image} />
      </span>
      <span className="skin-tile__name">{cape.name}</span>
      {cape.active && <span className="skin-tile__badge">Wearing</span>}
    </button>
  )
}

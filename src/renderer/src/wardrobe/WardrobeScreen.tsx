import { useEffect, useState } from 'react'
import type { CatalogCape } from '../../../shared/capes'
import type { SkinVariant } from '../../../shared/skins'
import { useAccounts } from '../accounts/useAccounts'
import { CapeFront } from '../skins/pixelPreviews'
import { SkinViewer3D } from '../skins/SkinViewer3D'

interface Wearer {
  name: string
  skin: string | null
  variant: SkinVariant
  /** Texture ids of the capes your account really owns */
  owned: string[]
}

/**
 * The Wardrobe: Firefly's own cosmetics. For now, try on any official cape on your own
 * 3D player. Just for you: nothing changes on your account and nobody else sees it.
 */
export default function WardrobeScreen(): React.JSX.Element {
  const accounts = useAccounts()
  const activeId = accounts.state?.activeId
  const [capes, setCapes] = useState<CatalogCape[] | null>(null)
  const [wearer, setWearer] = useState<Wearer | null>(null)
  const [tryOn, setTryOn] = useState<string | null>(null)
  const [elytra, setElytra] = useState(false)

  useEffect(() => {
    void window.firefly.wardrobe.capes().then(setCapes)
    void window.firefly.wardrobe.getTryOn().then(setTryOn)
  }, [])

  // Your own skin on the player: from your account, or your newest library skin if offline.
  useEffect(() => {
    let live = true
    void (async () => {
      const look = activeId ? await window.firefly.skins.look().catch(() => null) : null
      if (!live) return
      if (look?.ok) {
        const { name, skin, variant, capes: mine } = look.profile
        setWearer({ name, skin, variant, owned: mine.flatMap((c) => (c.key ? [c.key] : [])) })
        return
      }
      const [newest] = await window.firefly.skins.library()
      if (live) {
        setWearer({
          name: '',
          skin: newest?.image ?? null,
          variant: newest?.variant ?? 'classic',
          owned: []
        })
      }
    })()
    return () => {
      live = false
    }
  }, [activeId])

  const pick = (key: string | null): void => {
    setTryOn(key)
    void window.firefly.wardrobe.setTryOn(key)
  }

  const wearing = capes?.find((c) => c.key === tryOn) ?? null

  return (
    <section className="screen screen--wide" aria-labelledby="wardrobe-title">
      <div className="screen__heading">
        <h1 id="wardrobe-title">Wardrobe</h1>
        <p className="screen__sub">Firefly’s own cosmetics, on top of your official look.</p>
      </div>

      <div className="skins">
        <div className="skin-stage">
          <SkinViewer3D
            skin={wearer?.skin ?? null}
            variant={wearer?.variant ?? 'classic'}
            cape={wearing?.image ?? null}
            elytra={elytra}
            name={wearer?.name ?? ''}
            waveKey={0}
          />
          {!wearer && <p className="skin-stage__status">Getting your look…</p>}
          <div className="skin-stage__footer">
            <span className="skin-stage__hint">
              {wearing ? `${wearing.name} · only you see this` : 'Drag to turn'}
            </span>
            {wearing && (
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
        </div>

        <div className="skins__side">
          <div className="settings-card">
            <p className="settings-card__title">Try on capes</p>
            <p className="field__hint">
              Just for you: nothing changes on your account and nobody else sees it. Seeing them
              in-game comes with Firefly’s client mod.
            </p>
            {capes === null ? (
              <p className="skins__empty">Fetching capes from Mojang…</p>
            ) : capes.length === 0 ? (
              <p className="skins__empty">Couldn’t reach Mojang for the capes. Try again later.</p>
            ) : (
              <div className="skin-tiles">
                <button
                  type="button"
                  className="skin-tile skin-tile--none rise-in"
                  aria-pressed={!tryOn}
                  onClick={() => pick(null)}
                >
                  <span className="skin-tile__art skin-tile__art--none">✕</span>
                  <span className="skin-tile__name">No cape</span>
                </button>
                {capes.map((cape, index) => {
                  const owned = wearer?.owned.includes(cape.key)
                  return (
                    <button
                      key={cape.key}
                      type="button"
                      className="skin-tile rise-in"
                      style={{ '--i': index + 1 } as React.CSSProperties}
                      aria-pressed={tryOn === cape.key}
                      onClick={() => pick(tryOn === cape.key ? null : cape.key)}
                      title={owned ? `${cape.name} (you own this one)` : cape.name}
                    >
                      <span className="skin-tile__art">
                        <CapeFront image={cape.image} />
                      </span>
                      <span className="skin-tile__name">{cape.name}</span>
                      {owned && <span className="skin-tile__badge">✓ Yours</span>}
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          <div className="settings-card">
            <p className="settings-card__title">✨ Firefly capes</p>
            <p className="field__hint">
              Coming soon: Firefly’s own capes that every Firefly player can see, on the elytra too.
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}

import { useEffect, useRef, useState } from 'react'
import { IdleAnimation, NameTagObject, SkinViewer, WaveAnimation } from 'skinview3d'
import type { SkinVariant } from '../../../shared/skins'

interface SkinViewer3DProps {
  skin: string | null
  variant: SkinVariant
  cape: string | null
  elytra: boolean
  name: string
  /** Bump this to make the player wave (after a new skin is applied) */
  waveKey: number
}

/** Pause the spin while you're dragging, then pick it back up after a little while. */
const RESUME_SPIN_MS = 2500

/**
 * Your player in 3D: spins slowly on its own, drag to turn it. Loaded only on the Skins page,
 * so the 3D library never slows down the rest of Firefly.
 */
export function SkinViewer3D({
  skin,
  variant,
  cape,
  elytra,
  name,
  waveKey
}: SkinViewer3DProps): React.JSX.Element {
  const holder = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [viewer, setViewer] = useState<SkinViewer | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!canvas.current || !holder.current) return
    let created: SkinViewer
    try {
      created = new SkinViewer({
        canvas: canvas.current,
        width: holder.current.clientWidth || 320,
        height: holder.current.clientHeight || 420,
        fov: 40,
        zoom: 0.72,
        animation: new IdleAnimation()
      })
    } catch {
      setFailed(true) // No 3D support on this PC: the page still works without the preview.
      return
    }
    created.autoRotate = true
    created.autoRotateSpeed = 0.55
    created.controls.enableZoom = false
    created.controls.enablePan = false
    created.playerObject.rotation.y = -0.45

    const resize = new ResizeObserver(() => {
      const el = holder.current
      if (el && el.clientWidth > 0) created.setSize(el.clientWidth, el.clientHeight)
    })
    resize.observe(holder.current)

    let resumeTimer: number | undefined
    const grab = (): void => {
      created.autoRotate = false
      window.clearTimeout(resumeTimer)
    }
    const release = (): void => {
      window.clearTimeout(resumeTimer)
      resumeTimer = window.setTimeout(() => (created.autoRotate = true), RESUME_SPIN_MS)
    }
    const el = canvas.current
    el.addEventListener('pointerdown', grab)
    window.addEventListener('pointerup', release)

    setViewer(created)
    return () => {
      window.clearTimeout(resumeTimer)
      el.removeEventListener('pointerdown', grab)
      window.removeEventListener('pointerup', release)
      resize.disconnect()
      created.dispose()
      setViewer(null)
    }
  }, [])

  useEffect(() => {
    if (!viewer) return
    if (skin) void viewer.loadSkin(skin, { model: variant === 'slim' ? 'slim' : 'default' })
    else viewer.loadSkin(null)
  }, [viewer, skin, variant])

  useEffect(() => {
    if (!viewer) return
    if (cape) void viewer.loadCape(cape, { backEquipment: elytra ? 'elytra' : 'cape' })
    else viewer.loadCape(null)
  }, [viewer, cape, elytra])

  useEffect(() => {
    if (!viewer) return
    viewer.nameTag = name
      ? new NameTagObject(name, {
          font: '48px Monocraft',
          textStyle: 'white',
          repaintAfterLoaded: true
        })
      : null
  }, [viewer, name])

  useEffect(() => {
    if (!viewer || waveKey === 0) return
    viewer.animation = new WaveAnimation()
    const timer = window.setTimeout(() => (viewer.animation = new IdleAnimation()), 2600)
    return () => window.clearTimeout(timer)
  }, [viewer, waveKey])

  return (
    <div className="skin-stage__viewer" ref={holder}>
      <canvas ref={canvas} aria-label="Your player in 3D. Drag to turn it." />
      {failed && <p className="skin-stage__no3d">3D preview isn’t available on this PC.</p>}
    </div>
  )
}

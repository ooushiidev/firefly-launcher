import { useEffect, useRef } from 'react'
import type { SkinVariant } from '../../../shared/skins'

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = src
  })
}

/** Draws onto a small canvas once the picture has loaded (crisp, no smoothing). */
function usePixelCanvas(
  src: string,
  draw: (ctx: CanvasRenderingContext2D, img: HTMLImageElement) => void,
  deps: unknown[]
): React.RefObject<HTMLCanvasElement | null> {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    let live = true
    void loadImage(src)
      .then((img) => {
        const ctx = ref.current?.getContext('2d')
        if (!live || !ctx) return
        ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height)
        ctx.imageSmoothingEnabled = false
        draw(ctx, img)
      })
      .catch(() => {})
    return () => {
      live = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src, ...deps])
  return ref
}

/**
 * The front of a player, flat, for the skin library. Built from the skin's parts:
 * head, body, arms and legs, plus the outer layer (hat, jacket, sleeves, trousers).
 */
export function SkinFront({
  image,
  variant,
  scale = 3
}: {
  image: string
  variant: SkinVariant
  scale?: number
}): React.JSX.Element {
  const ref = usePixelCanvas(
    image,
    (ctx, img) => {
      const k = img.naturalWidth / 64
      const modern = img.naturalHeight === img.naturalWidth
      const arm = variant === 'slim' ? 3 : 4
      const part = (sx: number, sy: number, w: number, h: number, dx: number, dy: number): void =>
        ctx.drawImage(
          img,
          sx * k,
          sy * k,
          w * k,
          h * k,
          dx * scale,
          dy * scale,
          w * scale,
          h * scale
        )
      const mirrored = (
        sx: number,
        sy: number,
        w: number,
        h: number,
        dx: number,
        dy: number
      ): void => {
        ctx.save()
        ctx.translate((dx + w) * scale, 0)
        ctx.scale(-1, 1)
        part(sx, sy, w, h, 0, dy)
        ctx.restore()
      }

      // Inner layer
      part(8, 8, 8, 8, 4, 0) // head
      part(20, 20, 8, 12, 4, 8) // body
      part(44, 20, arm, 12, 4 - arm, 8) // right arm (on your left)
      part(4, 20, 4, 12, 4, 20) // right leg
      if (modern) {
        part(36, 52, arm, 12, 12, 8) // left arm
        part(20, 52, 4, 12, 8, 20) // left leg
      } else {
        mirrored(44, 20, arm, 12, 12, 8)
        mirrored(4, 20, 4, 12, 8, 20)
      }

      // Outer layer
      part(40, 8, 8, 8, 4, 0) // hat
      if (modern) {
        part(20, 36, 8, 12, 4, 8) // jacket
        part(44, 36, arm, 12, 4 - arm, 8) // right sleeve
        part(52, 52, arm, 12, 12, 8) // left sleeve
        part(4, 36, 4, 12, 4, 20) // right trouser leg
        part(4, 52, 4, 12, 8, 20) // left trouser leg
      }
    },
    [variant, scale]
  )
  return (
    <canvas
      ref={ref}
      className="pixel-preview"
      width={16 * scale}
      height={32 * scale}
      aria-hidden="true"
    />
  )
}

/** The outside of a cape, flat, for the cape tiles. */
export function CapeFront({
  image,
  scale = 5
}: {
  image: string
  scale?: number
}): React.JSX.Element {
  const ref = usePixelCanvas(
    image,
    (ctx, img) => {
      const k = img.naturalWidth / 64
      ctx.drawImage(img, 1 * k, 1 * k, 10 * k, 16 * k, 0, 0, 10 * scale, 16 * scale)
    },
    [scale]
  )
  return (
    <canvas
      ref={ref}
      className="pixel-preview"
      width={10 * scale}
      height={16 * scale}
      aria-hidden="true"
    />
  )
}

/** Guesses slim arms: slim skins leave the 4th column of the right arm see-through. */
export async function guessVariant(image: string): Promise<SkinVariant> {
  try {
    const img = await loadImage(image)
    if (img.naturalHeight !== img.naturalWidth) return 'classic'
    const canvas = document.createElement('canvas')
    canvas.width = img.naturalWidth
    canvas.height = img.naturalHeight
    const ctx = canvas.getContext('2d')
    if (!ctx) return 'classic'
    ctx.drawImage(img, 0, 0)
    const k = img.naturalWidth / 64
    const alpha = ctx.getImageData(Math.floor(54 * k), Math.floor(25 * k), 1, 1).data[3]
    return alpha === 0 ? 'slim' : 'classic'
  } catch {
    return 'classic'
  }
}

/** Reads a dropped PNG and checks it's skin-shaped (Firefly checks it again before uploading). */
export async function readDroppedSkin(file: File): Promise<string | null> {
  if (file.type !== 'image/png' || file.size > 256 * 1024) return null
  const image = await new Promise<string | null>((resolve) => {
    const reader = new FileReader()
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : null)
    reader.onerror = () => resolve(null)
    reader.readAsDataURL(file)
  })
  if (!image) return null
  try {
    const img = await loadImage(image)
    const ok = img.naturalWidth === 64 && (img.naturalHeight === 64 || img.naturalHeight === 32)
    return ok ? image : null
  } catch {
    return null
  }
}

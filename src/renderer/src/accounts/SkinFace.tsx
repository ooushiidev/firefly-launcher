import { PlayerHead } from '../components/PixelIcons'

/**
 * A player's face from their skin (plus the hat layer), drawn crisp and pixelly.
 * Falls back to the placeholder head when there's no skin.
 */
export function SkinFace({
  skinUrl,
  size = 32
}: {
  skinUrl?: string
  size?: number
}): React.JSX.Element {
  if (!skinUrl) return <PlayerHead />
  // The face is the 8×8 square at (8, 8) of the skin; the hat layer is at (40, 8).
  const scale = size / 8
  return (
    <span
      className="skin-face"
      aria-hidden="true"
      style={{
        width: size,
        height: size,
        backgroundImage: `url("${skinUrl}"), url("${skinUrl}")`,
        backgroundSize: `${64 * scale}px auto, ${64 * scale}px auto`,
        backgroundPosition: `${-40 * scale}px ${-8 * scale}px, ${-8 * scale}px ${-8 * scale}px`
      }}
    />
  )
}

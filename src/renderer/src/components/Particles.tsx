import { useMemo } from 'react'
import type { ParticleKind } from '../theme/themes'

// The little things floating around the window: fireflies, snow, petals, bees or pollen,
// depending on the theme. Purely decoration, and they never get in the way of clicks.

interface Bit {
  left: number
  top: number
  size: number
  delay: number
  duration: number
  driftX: number
  driftY: number
  spin: number
}

const COUNTS: Record<ParticleKind, number> = {
  fireflies: 16,
  snow: 46,
  petals: 22,
  bees: 7,
  pollen: 26
}

function makeBits(kind: ParticleKind): Bit[] {
  const r = Math.random
  return Array.from({ length: COUNTS[kind] }, () => {
    switch (kind) {
      case 'snow':
        return {
          left: r() * 100,
          top: 0,
          size: 2 + Math.round(r() * 3),
          delay: -r() * 14,
          duration: 9 + r() * 9,
          driftX: -40 + r() * 80,
          driftY: 0,
          spin: 0
        }
      case 'petals':
        return {
          left: r() * 100,
          top: 0,
          size: 5 + Math.round(r() * 3),
          delay: -r() * 16,
          duration: 11 + r() * 8,
          driftX: -160 + r() * 120,
          driftY: 0,
          spin: 180 + r() * 360
        }
      case 'pollen':
        return {
          left: r() * 100,
          top: 30 + r() * 70,
          size: 2 + Math.round(r() * 2),
          delay: -r() * 14,
          duration: 10 + r() * 10,
          driftX: -30 + r() * 60,
          driftY: -(120 + r() * 160),
          spin: 0
        }
      case 'bees':
        return {
          left: 5 + r() * 85,
          top: 25 + r() * 65,
          size: 14,
          delay: -r() * 10,
          duration: 7 + r() * 6,
          driftX: -120 + r() * 240,
          driftY: -60 + r() * 120,
          spin: 0
        }
      default:
        return {
          left: r() * 100,
          top: 22 + r() * 74,
          size: 3 + Math.round(r() * 3),
          delay: -r() * 12,
          duration: 6 + r() * 8,
          driftX: -24 + r() * 48,
          driftY: -30 + r() * 20,
          spin: 0
        }
    }
  })
}

function Bee(): React.JSX.Element {
  return (
    <svg className="pixel" width="14" height="12" viewBox="0 0 7 6" shapeRendering="crispEdges">
      <rect x="2" y="0" width="2" height="2" fill="#F4FAFF" opacity="0.8" />
      <rect x="1" y="2" width="5" height="3" fill="#FFC928" />
      <rect x="2" y="2" width="1" height="3" fill="#2A1A06" />
      <rect x="4" y="2" width="1" height="3" fill="#2A1A06" />
      <rect x="6" y="3" width="1" height="1" fill="#2A1A06" />
      <rect x="0" y="3" width="1" height="1" fill="#6B4A12" />
    </svg>
  )
}

export function Particles({ kind }: { kind: ParticleKind }): React.JSX.Element {
  // Picked once per theme, so they don't jump around every time a screen changes
  const bits = useMemo(() => makeBits(kind), [kind])

  return (
    <div className={`particles particles--${kind}`} aria-hidden="true">
      {bits.map((bit, i) => (
        <span
          key={i}
          className="particles__bit"
          style={
            {
              left: `${bit.left}%`,
              top: `${bit.top}%`,
              width: kind === 'bees' ? undefined : bit.size,
              height: kind === 'bees' ? undefined : bit.size,
              animationDelay: `${bit.delay}s`,
              animationDuration: `${bit.duration}s`,
              '--drift-x': `${bit.driftX}px`,
              '--drift-y': `${bit.driftY}px`,
              '--spin': `${bit.spin}deg`
            } as React.CSSProperties
          }
        >
          {kind === 'bees' && <Bee />}
        </span>
      ))}
    </div>
  )
}

import { useMemo } from 'react'

interface Bug {
  left: number
  top: number
  size: number
  delay: number
  duration: number
  driftX: number
  driftY: number
}

/** Glowing fireflies that float gently around the whole window. Purely decoration. */
export function Fireflies({ count = 16 }: { count?: number }): React.JSX.Element {
  // Picked once, so the fireflies don't jump around every time a screen changes.
  const bugs = useMemo<Bug[]>(
    () =>
      Array.from({ length: count }, () => ({
        left: Math.random() * 100,
        top: 22 + Math.random() * 74,
        size: 3 + Math.round(Math.random() * 3),
        delay: Math.random() * -12,
        duration: 6 + Math.random() * 8,
        driftX: -24 + Math.random() * 48,
        driftY: -30 + Math.random() * 20
      })),
    [count]
  )

  return (
    <div className="fireflies" aria-hidden="true">
      {bugs.map((bug, i) => (
        <span
          key={i}
          className="fireflies__bug"
          style={
            {
              left: `${bug.left}%`,
              top: `${bug.top}%`,
              width: bug.size,
              height: bug.size,
              animationDelay: `${bug.delay}s`,
              animationDuration: `${bug.duration}s`,
              '--drift-x': `${bug.driftX}px`,
              '--drift-y': `${bug.driftY}px`
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  )
}

// Little pixel-art icons drawn with squares, so they stay crisp at any size.

interface IconProps {
  size?: number
}

/** The Firefly logo: a tiny bug with a glowing tail. A placeholder until the real logo is made. */
export function FireflyMark({ size = 28 }: IconProps): React.JSX.Element {
  return (
    <svg
      className="pixel firefly-mark"
      width={size}
      height={size}
      viewBox="0 0 10 10"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <rect x="3" y="1" width="2" height="2" fill="#F1DDB4" opacity="0.85" />
      <rect x="5" y="1" width="2" height="2" fill="#F1DDB4" opacity="0.6" />
      <rect x="1" y="4" width="2" height="2" fill="#3E2512" />
      <rect x="3" y="3" width="3" height="3" fill="#6B4423" />
      <rect x="6" y="3" width="3" height="4" fill="#FFD36B" />
      <rect x="7" y="4" width="1" height="2" fill="#FFF4C8" />
      <rect x="3" y="6" width="1" height="2" fill="#3E2512" />
      <rect x="5" y="6" width="1" height="2" fill="#3E2512" />
    </svg>
  )
}

export function PlusIcon({ size = 24 }: IconProps): React.JSX.Element {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}

/** A small pixel campfire, used for friendly empty states. */
export function Campfire({ size = 56 }: IconProps): React.JSX.Element {
  return (
    <svg
      className="pixel"
      width={size}
      height={size}
      viewBox="0 0 12 12"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <g className="flame">
        <rect x="5" y="1" width="2" height="1" fill="#F08A2E" />
        <rect x="4" y="2" width="4" height="2" fill="#F08A2E" />
        <rect x="3" y="4" width="6" height="3" fill="#F08A2E" />
        <rect x="4" y="7" width="4" height="1" fill="#F08A2E" />
        <rect x="5" y="4" width="2" height="3" fill="#FFD36B" />
        <rect x="6" y="3" width="1" height="1" fill="#FFD36B" />
      </g>
      <rect x="3" y="8" width="6" height="1" fill="#4E3018" />
      <rect x="1" y="9" width="10" height="2" fill="#7A4E2A" />
    </svg>
  )
}

/** A pixel lantern, used on the "coming soon" screens. */
export function Lantern({ size = 56 }: IconProps): React.JSX.Element {
  return (
    <svg
      className="pixel"
      width={size}
      height={size}
      viewBox="0 0 12 12"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <rect x="5" y="0" width="2" height="1" fill="#A87C4A" />
      <rect x="3" y="1" width="6" height="1" fill="#5A3820" />
      <rect x="3" y="2" width="1" height="7" fill="#5A3820" />
      <rect x="8" y="2" width="1" height="7" fill="#5A3820" />
      <rect x="4" y="2" width="4" height="7" fill="#FFD36B" className="flicker" />
      <rect x="5" y="4" width="2" height="3" fill="#FFF4C8" />
      <rect x="2" y="9" width="8" height="1" fill="#5A3820" />
      <rect x="3" y="10" width="6" height="1" fill="#3E2512" />
    </svg>
  )
}

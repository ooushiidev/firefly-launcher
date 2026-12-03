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

/* ---------- Sidebar icons (smooth outlines, coloured by the text colour) ---------- */

function Outline({
  size = 20,
  children
}: IconProps & { children: React.ReactNode }): React.JSX.Element {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  )
}

/** Four rounded tiles. */
export function InstancesIcon(props: IconProps): React.JSX.Element {
  return (
    <Outline {...props}>
      <rect x="3.5" y="3.5" width="7" height="7" rx="2" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="2" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="2" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="2" />
    </Outline>
  )
}

/** A blocky player head and shoulders, for Skins. */
export function SkinsIcon(props: IconProps): React.JSX.Element {
  return (
    <Outline {...props}>
      <rect x="7" y="3" width="10" height="10" rx="1.6" />
      <path d="M9.6 7.6h.01M14.4 7.6h.01" strokeWidth="2.4" />
      <path d="M4 21v-2.5A3.5 3.5 0 0 1 7.5 15h9a3.5 3.5 0 0 1 3.5 3.5V21" />
    </Outline>
  )
}

/** A coat hanger, for the Wardrobe (Firefly cosmetics). */
export function WardrobeIcon(props: IconProps): React.JSX.Element {
  return (
    <Outline {...props}>
      <path d="M12 8.5V7.6c0-.6.4-1 .9-1.3a2.3 2.3 0 1 0-3.2-2.1" />
      <path d="M12 8.5 2.9 15.1c-.9.7-.4 2.1.7 2.1h16.8c1.1 0 1.6-1.4.7-2.1Z" />
    </Outline>
  )
}

/** A jigsaw piece, for mods. */
export function ModsIcon(props: IconProps): React.JSX.Element {
  return (
    <Outline {...props}>
      <path d="M10 3.5a2 2 0 0 1 4 0V6h4.5v4.5H16a2 2 0 0 0 0 4h2.5V19a1.5 1.5 0 0 1-1.5 1.5h-4.5V18a2 2 0 0 0-4 0v2.5H5A1.5 1.5 0 0 1 3.5 19v-4.5H6a2 2 0 0 0 0-4H3.5V7.5A1.5 1.5 0 0 1 5 6h5Z" />
    </Outline>
  )
}

/** A bin, for removing things. */
export function TrashIcon(props: IconProps): React.JSX.Element {
  return (
    <Outline {...props}>
      <path d="M4 6.5h16M9.5 6.5V4.5h5v2M6 6.5l1 13a1.5 1.5 0 0 0 1.5 1.5h7a1.5 1.5 0 0 0 1.5-1.5l1-13M10 10.5v6M14 10.5v6" />
    </Outline>
  )
}

/** A chat bubble (stands in until the Discord logo is added). */
export function ChatIcon(props: IconProps): React.JSX.Element {
  return (
    <Outline {...props}>
      <path d="M4.5 5.5h15a1.5 1.5 0 0 1 1.5 1.5v8.5a1.5 1.5 0 0 1-1.5 1.5H10l-4.5 3.5V17H4.5A1.5 1.5 0 0 1 3 15.5V7a1.5 1.5 0 0 1 1.5-1.5Z" />
      <path d="M8 11.25h.01M12 11.25h.01M16 11.25h.01" strokeWidth="2.6" />
    </Outline>
  )
}

/** A paint brush. */
export function ThemesIcon(props: IconProps): React.JSX.Element {
  return (
    <Outline {...props}>
      <path d="M18.6 3.4a1.9 1.9 0 0 1 2.7 2.7l-7.6 7.6-2.7-2.7Z" />
      <path d="M10.3 11.7c-2.2-.3-4.3 1.3-4.6 3.5-.2 1.6-1 2.9-2.4 3.6 1.4 1 3.1 1.5 4.8 1.4 2.8-.2 4.9-2.6 4.8-5.4" />
    </Outline>
  )
}

/** Sparkles, for What's new. */
export function SparklesIcon(props: IconProps): React.JSX.Element {
  return (
    <Outline {...props}>
      <path d="M10 3.5c.6 3.4 2.6 5.4 6 6-3.4.6-5.4 2.6-6 6-.6-3.4-2.6-5.4-6-6 3.4-.6 5.4-2.6 6-6Z" />
      <path d="M18 14.5c.3 1.7 1.3 2.7 3 3-1.7.3-2.7 1.3-3 3-.3-1.7-1.3-2.7-3-3 1.7-.3 2.7-1.3 3-3Z" />
    </Outline>
  )
}

/** A cog wheel. */
export function CogIcon(props: IconProps): React.JSX.Element {
  return (
    <Outline {...props}>
      <path d="M19.09 9.88 21.41 10.09 21.41 13.91 19.09 14.12 18.51 15.52 20 17.3 17.3 20 15.52 18.51 14.12 19.09 13.91 21.41 10.09 21.41 9.88 19.09 8.48 18.51 6.7 20 4 17.3 5.49 15.52 4.91 14.12 2.59 13.91 2.59 10.09 4.91 9.88 5.49 8.48 4 6.7 6.7 4 8.48 5.49 9.88 4.91 10.09 2.59 13.91 2.59 14.12 4.91 15.52 5.49 17.3 4 20 6.7 18.51 8.48Z" />
      <circle cx="12" cy="12" r="3.2" />
    </Outline>
  )
}

/** A generic pixel player head, until we can show the real skin. */
export function PlayerHead({ size = 34 }: IconProps): React.JSX.Element {
  return (
    <svg
      className="pixel player-head"
      width={size}
      height={size}
      viewBox="0 0 8 8"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <rect width="8" height="8" fill="#E8B98F" />
      <rect width="8" height="2" fill="#6B3E22" />
      <rect y="2" width="1" height="2" fill="#6B3E22" />
      <rect x="7" y="2" width="1" height="2" fill="#6B3E22" />
      <rect x="1" y="4" width="2" height="1" fill="#FFFFFF" />
      <rect x="2" y="4" width="1" height="1" fill="#3D6FB4" />
      <rect x="5" y="4" width="2" height="1" fill="#FFFFFF" />
      <rect x="5" y="4" width="1" height="1" fill="#3D6FB4" />
      <rect x="3" y="6" width="2" height="1" fill="#8A4B3A" />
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

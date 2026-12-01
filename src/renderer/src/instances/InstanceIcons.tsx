import type { InstanceIcon } from '../../../shared/instances'
import { Campfire, FireflyMark, Lantern } from '../components/PixelIcons'

// Placeholder instance icons until the real set is ready. Swap any of these out freely:
// only the names in INSTANCE_ICONS (shared/instances.ts) are saved in instance files.

type Px = [x: number, y: number, w: number, h: number, fill: string]

function Pixels({ size, pixels }: { size: number; pixels: Px[] }): React.JSX.Element {
  return (
    <svg
      className="pixel"
      width={size}
      height={size}
      viewBox="0 0 12 12"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {pixels.map(([x, y, w, h, fill], i) => (
        <rect key={i} x={x} y={y} width={w} height={h} fill={fill} />
      ))}
    </svg>
  )
}

function GrassBlock({ size }: { size: number }): React.JSX.Element {
  return (
    <Pixels
      size={size}
      pixels={[
        [1, 1, 10, 10, '#8A5A34'],
        [1, 1, 10, 3, '#5FA845'],
        [1, 4, 2, 1, '#5FA845'],
        [5, 4, 1, 2, '#5FA845'],
        [8, 4, 2, 1, '#5FA845'],
        [2, 2, 2, 1, '#7CC45A'],
        [7, 1, 2, 1, '#7CC45A'],
        [3, 7, 1, 1, '#6E4426'],
        [7, 8, 2, 1, '#6E4426'],
        [5, 9, 1, 1, '#A8754A']
      ]}
    />
  )
}

function Sword({ size }: { size: number }): React.JSX.Element {
  return (
    <Pixels
      size={size}
      pixels={[
        [9, 1, 2, 1, '#E8F4F8'],
        [8, 2, 2, 1, '#CFE6EE'],
        [7, 3, 2, 1, '#CFE6EE'],
        [6, 4, 2, 1, '#A9CCD8'],
        [5, 5, 2, 1, '#A9CCD8'],
        [2, 5, 2, 1, '#6B4A2A'],
        [3, 6, 3, 1, '#6B4A2A'],
        [4, 7, 2, 1, '#8A5A34'],
        [2, 8, 2, 1, '#8A5A34'],
        [1, 9, 2, 2, '#4E3018']
      ]}
    />
  )
}

function Pickaxe({ size }: { size: number }): React.JSX.Element {
  return (
    <Pixels
      size={size}
      pixels={[
        [3, 1, 6, 1, '#9AD6E0'],
        [2, 2, 2, 1, '#9AD6E0'],
        [8, 2, 2, 1, '#9AD6E0'],
        [1, 3, 1, 2, '#6FB8C6'],
        [10, 3, 1, 2, '#6FB8C6'],
        [5, 2, 2, 1, '#6B4A2A'],
        [5, 3, 2, 2, '#8A5A34'],
        [5, 5, 2, 2, '#8A5A34'],
        [5, 7, 2, 2, '#8A5A34'],
        [5, 9, 2, 2, '#6B4A2A']
      ]}
    />
  )
}

export function InstanceIconView({
  icon,
  size = 56
}: {
  icon: InstanceIcon
  size?: number
}): React.JSX.Element {
  switch (icon) {
    case 'campfire':
      return <Campfire size={size} />
    case 'lantern':
      return <Lantern size={size} />
    case 'sword':
      return <Sword size={size} />
    case 'pickaxe':
      return <Pickaxe size={size} />
    case 'firefly':
      return <FireflyMark size={size} />
    default:
      return <GrassBlock size={size} />
  }
}

export const ICON_LABELS: Record<InstanceIcon, string> = {
  grass: 'Grass block',
  campfire: 'Campfire',
  lantern: 'Lantern',
  sword: 'Sword',
  pickaxe: 'Pickaxe',
  firefly: 'Firefly'
}

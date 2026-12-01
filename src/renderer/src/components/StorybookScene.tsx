import { memo, useId } from 'react'

// 📖 Painterly "storybook" scenes, inspired by hand-painted anime film backgrounds.
// Drawn entirely with shapes, so they stay sharp at any size.
//
// How the painted look works:
//  - Big cumulus clouds: a lavender shadow layer underneath, warm sunlit puffs on top.
//  - Trees are clusters of leafy clumps, each with a shadow side, a main colour and
//    sunlit highlights facing the sun, then lots of small leaf strokes over the top.
//  - Far-away things are bluer and hazier (like real distance); near things are richer.
//  - A "brush" filter wobbles every edge so it looks painted, not computer-perfect.
//  - A fine grain over the top gives it a paper / canvas feel.
//
// Everything comes from fixed seeds, so the painting looks the same every time.

const W = 2800 // wide, so big screens show more of the world instead of zooming in
const H = 260

/* ---------------- Tiny seeded random, so the scene never changes between launches ---------------- */

function seeded(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/* ---------------- Clouds ---------------- */

interface CloudColours {
  shadow: string
  body: string
  lit: string
}

/** A towering cumulus cloud, lit from the top right. */
function Cumulus({
  x,
  base,
  width,
  height,
  seed,
  colours
}: {
  x: number
  base: number
  width: number
  height: number
  seed: number
  colours: CloudColours
}): React.JSX.Element {
  const rand = seeded(seed)
  const puffs: { x: number; y: number; r: number }[] = []

  // A flat-ish bottom row
  const baseCount = Math.round(width / (height * 0.28))
  for (let i = 0; i < baseCount; i++) {
    const t = i / Math.max(1, baseCount - 1)
    puffs.push({
      x: x - width / 2 + t * width,
      y: base - height * 0.12,
      r: height * (0.16 + rand() * 0.08)
    })
  }
  // Billowing towers, taller in the middle
  for (let i = 0; i < baseCount * 2.2; i++) {
    const t = rand()
    const dome = Math.sin(t * Math.PI)
    puffs.push({
      x: x - width / 2 + t * width,
      y: base - height * (0.2 + dome * (0.45 + rand() * 0.3)),
      r: height * (0.14 + dome * (0.1 + rand() * 0.12))
    })
  }

  return (
    <g>
      {puffs.map((p, i) => (
        <circle
          key={`s${i}`}
          cx={p.x - p.r * 0.1}
          cy={p.y + p.r * 0.25}
          r={p.r}
          fill={colours.shadow}
        />
      ))}
      {puffs.map((p, i) => (
        <circle
          key={`b${i}`}
          cx={p.x + p.r * 0.05}
          cy={p.y - p.r * 0.05}
          r={p.r * 0.86}
          fill={colours.body}
        />
      ))}
      {puffs
        .filter((p) => p.y < base - height * 0.3)
        .map((p, i) => (
          <circle
            key={`l${i}`}
            cx={p.x + p.r * 0.25}
            cy={p.y - p.r * 0.3}
            r={p.r * 0.55}
            fill={colours.lit}
          />
        ))}
    </g>
  )
}

/* ---------------- Trees ---------------- */

interface TreeColours {
  dark: string
  base: string
  light: string
  glint: string
  trunk: string
}

/** A full, leafy storybook tree. The sun is on the right, so highlights sit up and right. */
function LeafyTree({
  x,
  ground,
  height,
  colours,
  seed,
  detail = 1,
  snow
}: {
  x: number
  ground: number
  height: number
  colours: TreeColours
  seed: number
  detail?: number
  /** Colour of snow resting on the leaves, if any */
  snow?: string
}): React.JSX.Element {
  const rand = seeded(seed)
  const crownY = ground - height * 0.62
  const rx = height * (0.34 + rand() * 0.1)
  const ry = height * 0.36

  // The canopy is made of a few big clumps, each built from smaller blobs
  const clumps = Array.from({ length: 4 + Math.round(detail * 2) }, () => {
    const a = rand() * Math.PI * 2
    const d = Math.sqrt(rand()) * 0.55
    return {
      x: x + Math.cos(a) * rx * d,
      y: crownY + Math.sin(a) * ry * d,
      r: rx * (0.38 + rand() * 0.18)
    }
  })
  const blobs = clumps.flatMap((c) =>
    Array.from({ length: 3 }, () => ({
      x: c.x + (rand() - 0.5) * c.r * 0.9,
      y: c.y + (rand() - 0.5) * c.r * 0.7,
      r: c.r * (0.55 + rand() * 0.25)
    }))
  )

  // Little leaf strokes: lit ones on the sunny side, dark ones tucked into the shadow
  const strokes = Array.from({ length: Math.round(18 * detail) }, () => {
    const a = rand() * Math.PI * 2
    const d = 0.35 + rand() * 0.7
    const sx = x + Math.cos(a) * rx * d
    const sy = crownY + Math.sin(a) * ry * d
    const sunny = Math.cos(a) * 0.7 - Math.sin(a) > 0.1
    return {
      x: sx,
      y: sy,
      rx: (1.4 + rand() * 2.6) * Math.max(0.6, detail * 0.8),
      ry: (0.8 + rand() * 1.4) * Math.max(0.6, detail * 0.8),
      rot: -40 + rand() * 80,
      fill: sunny ? (rand() > 0.6 ? colours.glint : colours.light) : colours.dark
    }
  })

  const tw = Math.max(1.6, height * 0.045)
  const lean = (rand() - 0.5) * height * 0.06

  return (
    <g>
      <path
        d={`M${x - tw} ${ground + 2} C${x - tw * 0.6} ${ground - height * 0.25} ${x + lean - tw * 0.4} ${crownY + ry * 0.4} ${x + lean} ${crownY}
            L${x + lean + tw * 0.5} ${crownY + 2} C${x + tw * 0.4} ${crownY + ry * 0.6} ${x + tw * 0.7} ${ground - height * 0.2} ${x + tw} ${ground + 2} Z`}
        fill={colours.trunk}
      />
      <path
        d={`M${x + tw * 0.2} ${crownY + ry * 0.75} Q${x + rx * 0.3} ${crownY + ry * 0.5} ${x + rx * 0.55} ${crownY + ry * 0.15}`}
        stroke={colours.trunk}
        strokeWidth={tw * 0.5}
        fill="none"
        strokeLinecap="round"
      />
      {/* shadow inside and underneath */}
      {blobs.map((b, i) => (
        <circle
          key={`d${i}`}
          cx={b.x - b.r * 0.15}
          cy={b.y + b.r * 0.25}
          r={b.r * 1.08}
          fill={colours.dark}
        />
      ))}
      {/* main leaves */}
      {blobs.map((b, i) => (
        <circle
          key={`b${i}`}
          cx={b.x + b.r * 0.08}
          cy={b.y - b.r * 0.08}
          r={b.r * 0.84}
          fill={colours.base}
        />
      ))}
      {/* sunlit tops of each clump */}
      {clumps.map((c, i) => (
        <ellipse
          key={`l${i}`}
          cx={c.x + c.r * 0.25}
          cy={c.y - c.r * 0.3}
          rx={c.r * 0.55}
          ry={c.r * 0.38}
          fill={colours.light}
        />
      ))}
      {/* leaf strokes */}
      {strokes.map((s, i) => (
        <ellipse
          key={`s${i}`}
          cx={s.x}
          cy={s.y}
          rx={s.rx}
          ry={s.ry}
          fill={s.fill}
          transform={`rotate(${s.rot} ${s.x} ${s.y})`}
          opacity={0.9}
        />
      ))}
      {/* snow resting on top */}
      {snow &&
        clumps.map((c, i) => (
          <ellipse
            key={`w${i}`}
            cx={c.x + c.r * 0.08}
            cy={c.y - c.r * 0.52}
            rx={c.r * 0.72}
            ry={c.r * 0.3}
            fill={snow}
          />
        ))}
    </g>
  )
}

/** A soft storybook fir, for a bit of evergreen among the autumn colours. */
function Fir({
  x,
  ground,
  height,
  colours,
  snow
}: {
  x: number
  ground: number
  height: number
  colours: TreeColours
  snow?: string
}): React.JSX.Element {
  const tiers = 5
  const w = height * 0.4
  return (
    <g>
      <rect
        x={x - height * 0.022}
        y={ground - height * 0.18}
        width={height * 0.044}
        height={height * 0.2}
        fill={colours.trunk}
      />
      {Array.from({ length: tiers }, (_, i) => {
        const top = ground - height + (i * height * 0.8) / tiers
        const bottom = top + height * 0.32
        const half = (w * (0.4 + (i + 1) / tiers)) / 2
        const mid = top + (bottom - top) * 0.55
        return (
          <g key={i}>
            <path
              d={`M${x} ${top} Q${x - half * 0.35} ${mid} ${x - half} ${bottom} Q${x} ${bottom + 5} ${x + half} ${bottom} Q${x + half * 0.35} ${mid} ${x} ${top} Z`}
              fill={colours.base}
            />
            <path
              d={`M${x + 1} ${top + 3} Q${x + half * 0.35} ${mid} ${x + half * 0.92} ${bottom - 1} Q${x + half * 0.4} ${bottom + 1} ${x + 2} ${bottom - 3} Z`}
              fill={colours.light}
              opacity={0.85}
            />
            <path
              d={`M${x - half} ${bottom} Q${x} ${bottom + 5} ${x + half} ${bottom} Q${x} ${bottom + 1.5} ${x - half} ${bottom} Z`}
              fill={colours.dark}
            />
            {snow && (
              <>
                <ellipse
                  cx={x - half * 0.12}
                  cy={bottom - 2.2}
                  rx={half * 0.8}
                  ry={Math.max(1.6, height * 0.025)}
                  fill={snow}
                />
                <path
                  d={`M${x} ${top} Q${x - half * 0.2} ${top + (bottom - top) * 0.3} ${x - half * 0.35} ${top + (bottom - top) * 0.45} Q${x} ${top + (bottom - top) * 0.35} ${x + half * 0.25} ${top + (bottom - top) * 0.4} Z`}
                  fill={snow}
                />
              </>
            )}
          </g>
        )
      })}
    </g>
  )
}

/** A tiny cottage with a red roof and smoke curling from the chimney. */
function Cottage({
  x,
  ground,
  id,
  snowy,
  night,
  hive
}: {
  x: number
  ground: number
  id: string
  snowy?: boolean
  night?: boolean
  hive?: boolean
}): React.JSX.Element {
  const windowColour = night ? '#ffe28a' : '#ffd27a'
  return (
    <g>
      {night && (
        <circle
          cx={x}
          cy={ground - 8}
          r="22"
          fill="#ffd27a"
          opacity="0.35"
          filter={`url(#${id}-glow)`}
        />
      )}
      <g className="storybook__smoke" filter={`url(#${id}-smoke)`}>
        <circle cx={x + 9} cy={ground - 30} r="3" fill="#f4ecdf" opacity="0.8" />
        <circle cx={x + 11} cy={ground - 37} r="4" fill="#f4ecdf" opacity="0.6" />
        <circle cx={x + 8} cy={ground - 45} r="5" fill="#f4ecdf" opacity="0.45" />
        <circle cx={x + 12} cy={ground - 54} r="6" fill="#f4ecdf" opacity="0.3" />
      </g>
      <rect x={x + 7} y={ground - 27} width="4" height="8" fill="#7a4a35" />
      {/* walls */}
      <rect
        x={x - 12}
        y={ground - 14}
        width="24"
        height="14"
        fill={night ? '#9a8e9e' : '#f1e4cc'}
      />
      <rect x={x + 4} y={ground - 14} width="8" height="14" fill={night ? '#7c7084' : '#d9c7a6'} />
      {/* roof */}
      <path
        d={`M${x - 16} ${ground - 13} L${x - 2} ${ground - 25} L${x + 15} ${ground - 13} Z`}
        fill={night ? '#6e3a40' : '#b5452e'}
      />
      <path
        d={`M${x - 2} ${ground - 25} L${x + 15} ${ground - 13} L${x + 8} ${ground - 13} Z`}
        fill={night ? '#50282e' : '#8f3322'}
      />
      {snowy && (
        <>
          <path
            d={`M${x - 17} ${ground - 12} L${x - 2} ${ground - 26} L${x + 16} ${ground - 12} L${x + 12} ${ground - 15} L${x - 2} ${ground - 22} L${x - 13} ${ground - 14} Z`}
            fill="#f7fbff"
          />
          <rect x={x + 6} y={ground - 29} width="6" height="2.5" rx="1" fill="#f7fbff" />
        </>
      )}
      {/* door and windows */}
      <rect x={x - 3} y={ground - 8} width="4" height="8" fill="#6b3b24" />
      <rect x={x - 9} y={ground - 10} width="4" height="4" fill={windowColour} />
      <rect x={x + 5} y={ground - 10} width="4" height="4" fill={windowColour} />
      {hive && (
        <g>
          <rect x={x + 24} y={ground - 2} width="2" height="2" fill="#6b4a22" />
          <ellipse cx={x + 25} cy={ground - 6} rx="5" ry="4.5" fill="#d9a63c" />
          <ellipse cx={x + 25} cy={ground - 9} rx="3.6" ry="3" fill="#e8bb4e" />
          <ellipse cx={x + 25} cy={ground - 11.5} rx="2" ry="1.6" fill="#f2cc66" />
          <path
            d={`M${x + 20.5} ${ground - 5} q4.5 1.6 9 0 M${x + 21.4} ${ground - 8.2} q3.6 1.2 7.2 0`}
            stroke="#a77a26"
            strokeWidth="0.7"
            fill="none"
          />
          <rect x={x + 24} y={ground - 4} width="2" height="1.6" rx="0.8" fill="#3a2610" />
        </g>
      )}
    </g>
  )
}

/** A storybook sunflower. */
function Sunflower({
  x,
  ground,
  height,
  seed
}: {
  x: number
  ground: number
  height: number
  seed: number
}): React.JSX.Element {
  const rand = seeded(seed)
  const lean = (rand() - 0.3) * height * 0.12
  const hx = x + lean
  const hy = ground - height
  const pr = height * 0.13
  return (
    <g>
      <path
        d={`M${x} ${ground} Q${x + lean * 0.2} ${ground - height * 0.5} ${hx} ${hy}`}
        stroke="#4f7a2a"
        strokeWidth={Math.max(1.2, height * 0.05)}
        fill="none"
      />
      <ellipse
        cx={x - height * 0.08}
        cy={ground - height * 0.45}
        rx={height * 0.1}
        ry={height * 0.045}
        fill="#5f8c32"
        transform={`rotate(-25 ${x - height * 0.08} ${ground - height * 0.45})`}
      />
      <ellipse
        cx={x + height * 0.09}
        cy={ground - height * 0.62}
        rx={height * 0.1}
        ry={height * 0.045}
        fill="#6e9c3a"
        transform={`rotate(25 ${x + height * 0.09} ${ground - height * 0.62})`}
      />
      {Array.from({ length: 11 }, (_, i) => {
        const a = (i / 11) * 360
        return (
          <ellipse
            key={i}
            cx={hx}
            cy={hy - pr * 0.9}
            rx={pr * 0.28}
            ry={pr * 0.62}
            fill={i % 2 ? '#f6c431' : '#ffd84f'}
            transform={`rotate(${a} ${hx} ${hy})`}
          />
        )
      })}
      <circle cx={hx} cy={hy} r={pr * 0.62} fill="#6b3e12" />
      <circle cx={hx + pr * 0.15} cy={hy - pr * 0.15} r={pr * 0.25} fill="#8a5420" />
    </g>
  )
}

/* ================================================================================== */
/*  Each theme's painting is a "recipe": its colours and a few special touches.       */
/*  Tweak a colour here, save, and the painting updates live.                         */
/* ================================================================================== */

interface MixTree {
  colours: TreeColours
  fir?: boolean
}

interface Recipe {
  sky: [number, string][]
  /** The sun (or moon) and the glow around it */
  light: { x: number; y: number; r: number; colour: string; glow: string; moon?: boolean }
  stars?: boolean
  rays?: string
  clouds: CloudColours
  cloudsFar: CloudColours
  mountains: [string, string]
  snowCaps?: boolean
  mist: string
  hills: [string, string]
  hillLine: string
  farTrees: TreeColours
  midTrees: MixTree[]
  nearTrees: [TreeColours, TreeColours]
  /** Snow sitting on trees */
  snow?: string
  meadow: [string, string, string]
  grass: { lit: string; dark: string; count: number }
  flowers: { colours: string[]; count: number }
  sunflowers?: boolean
  cottage: { snowy?: boolean; night?: boolean; hive?: boolean }
  grain: number
}

/* ---------- shared tree colours ---------- */
const T = (
  dark: string,
  base: string,
  light: string,
  glint: string,
  trunk: string
): TreeColours => ({
  dark,
  base,
  light,
  glint,
  trunk
})

const SUMMER_GREEN = T('#2f4a26', '#4f7a33', '#8fb350', '#d4e07c', '#3e2a18')
const OLIVE = T('#4b4e1f', '#7f8a2e', '#b8bf55', '#e6e08a', '#43301a')
const FIR_GREEN = T('#1f3324', '#33503a', '#6f8f5a', '#a9c07a', '#3a2616')
const GOLD = T('#8c661c', '#cfa032', '#f2d063', '#fff0a6', '#54351d')

const RECIPES: Record<StorybookVariant, Recipe> = {
  /* 🍂 Golden hour in autumn */
  autumn: {
    sky: [
      [0, '#4f80bd'],
      [0.35, '#7fa9d3'],
      [0.6, '#bcd0dc'],
      [0.78, '#f2d6ac'],
      [1, '#f5bf8a']
    ],
    light: { x: 1750, y: 146, r: 26, colour: '#fffaec', glow: '#ffe2a8' },
    rays: '#fff4d6',
    clouds: { shadow: '#a9b2d6', body: '#f6ecef', lit: '#fff8ea' },
    cloudsFar: { shadow: '#b9c3e0', body: '#eef0f6', lit: '#fbf6ee' },
    mountains: ['#8e9cc4', '#b8b9cf'],
    mist: '#f6e2c2',
    hills: ['#b7b864', '#8f9548'],
    hillLine: '#d9d37a',
    farTrees: T('#7f8f86', '#a3ab8c', '#c9c79c', '#e0d9a8', '#6f7a6c'),
    midTrees: [
      { colours: SUMMER_GREEN },
      { colours: T('#93421f', '#d1692c', '#f2a24c', '#ffd27e', '#4e2e1c') },
      { colours: GOLD },
      { colours: SUMMER_GREEN },
      { colours: T('#6f241c', '#b0402d', '#e2784b', '#ffb27a', '#4a2a1a') },
      { colours: OLIVE },
      { colours: FIR_GREEN, fir: true },
      { colours: GOLD },
      { colours: SUMMER_GREEN },
      { colours: T('#93421f', '#d1692c', '#f2a24c', '#ffd27e', '#4e2e1c') },
      { colours: OLIVE },
      { colours: FIR_GREEN, fir: true }
    ],
    nearTrees: [T('#93421f', '#d1692c', '#f2a24c', '#ffd27e', '#4e2e1c'), GOLD],
    meadow: ['#b8c05a', '#7f9a3c', '#4d6a2c'],
    grass: { lit: '#d6dc7c', dark: '#4f6e2c', count: 260 },
    flowers: { colours: ['#fff6e6', '#ffd75e', '#f08a6a', '#e9e2ff'], count: 90 },
    cottage: {},
    grain: 0.32
  },

  /* 🌙 A moonlit night, with the cottage glowing warm */
  midnight: {
    sky: [
      [0, '#0a1132'],
      [0.4, '#142256'],
      [0.75, '#24366f'],
      [1, '#3b3d6e']
    ],
    light: { x: 1750, y: 64, r: 22, colour: '#f6f1d8', glow: '#c9d4ff', moon: true },
    stars: true,
    clouds: { shadow: '#1a2350', body: '#36427a', lit: '#8f9dd0' },
    cloudsFar: { shadow: '#18204a', body: '#2c3768', lit: '#6c79b0' },
    mountains: ['#27325f', '#384173'],
    mist: '#5d6aa6',
    hills: ['#1e3248', '#162638'],
    hillLine: '#5b7aa6',
    farTrees: T('#18283a', '#22374a', '#3c5872', '#5d7c9c', '#142230'),
    midTrees: [
      { colours: T('#0e1e28', '#1a3240', '#3b6076', '#7fa3bb', '#0d1820') },
      { colours: T('#0e202e', '#193a4a', '#3c6d80', '#86b3c2', '#0d1820') },
      { colours: T('#0a1620', '#152838', '#34506a', '#5d7f9c', '#0b141c'), fir: true },
      { colours: T('#1c1a30', '#2e2c4c', '#575682', '#9a98c8', '#14121f') },
      { colours: T('#0e1e28', '#1a3240', '#3b6076', '#7fa3bb', '#0d1820') },
      { colours: T('#0a1620', '#152838', '#34506a', '#5d7f9c', '#0b141c'), fir: true }
    ],
    nearTrees: [
      T('#0e202e', '#193a4a', '#3c6d80', '#86b3c2', '#0d1820'),
      T('#0e1e28', '#1a3240', '#3b6076', '#7fa3bb', '#0d1820')
    ],
    meadow: ['#22374a', '#182a38', '#101c26'],
    grass: { lit: '#6f8fb4', dark: '#0f1e28', count: 220 },
    flowers: { colours: ['#dfe8ff', '#fff3b0'], count: 40 },
    cottage: { night: true },
    grain: 0.28
  },

  /* 🌸 Spring, cherry trees in full bloom */
  blossom: {
    sky: [
      [0, '#86afdc'],
      [0.45, '#c6d8ef'],
      [0.75, '#f5dbe6'],
      [1, '#f9c8d6']
    ],
    light: { x: 1750, y: 146, r: 24, colour: '#fff8f4', glow: '#ffe2ec' },
    rays: '#fff0f5',
    clouds: { shadow: '#cdb3d4', body: '#fbeef4', lit: '#fffafc' },
    cloudsFar: { shadow: '#d9c4dc', body: '#f6edf4', lit: '#fffafd' },
    mountains: ['#ada3d2', '#cbc0de'],
    mist: '#f7dde8',
    hills: ['#bcd58a', '#93b866'],
    hillLine: '#e2efa8',
    farTrees: T('#c29db4', '#dab6c8', '#efd3df', '#fae6ee', '#9c8096'),
    midTrees: [
      { colours: T('#b2557f', '#e488ae', '#f8b6ce', '#ffe0ec', '#5a3440') },
      { colours: T('#c47a9a', '#f2a8c3', '#fdcfe0', '#fff0f6', '#5a3440') },
      { colours: T('#c7a3b6', '#f3e2eb', '#fff5f9', '#ffffff', '#5a3440') },
      { colours: T('#3f6a32', '#6a9c45', '#a5cb6a', '#dcee9a', '#3e2a18') },
      { colours: T('#b2557f', '#e488ae', '#f8b6ce', '#ffe0ec', '#5a3440') },
      { colours: T('#2f4a32', '#46704a', '#86a86e', '#c4d89a', '#3a2616'), fir: true },
      { colours: T('#c47a9a', '#f2a8c3', '#fdcfe0', '#fff0f6', '#5a3440') }
    ],
    nearTrees: [
      T('#b2557f', '#e488ae', '#f8b6ce', '#ffe0ec', '#5a3440'),
      T('#c47a9a', '#f2a8c3', '#fdcfe0', '#fff0f6', '#5a3440')
    ],
    meadow: ['#b5d27a', '#86b456', '#5c8a3c'],
    grass: { lit: '#e0ef9e', dark: '#4d7a34', count: 240 },
    flowers: { colours: ['#ffd3e2', '#ffffff', '#ffe27a', '#f59ab9'], count: 130 },
    cottage: {},
    grain: 0.3
  },

  /* ❄️ Snowy hills and frosted firs */
  winter: {
    sky: [
      [0, '#86a5c6'],
      [0.45, '#b7cde1'],
      [0.75, '#dfe7ef'],
      [1, '#f2e8e2']
    ],
    light: { x: 1750, y: 140, r: 22, colour: '#ffffff', glow: '#fff3e4' },
    rays: '#ffffff',
    clouds: { shadow: '#a3b3c9', body: '#eef2f7', lit: '#ffffff' },
    cloudsFar: { shadow: '#b3c1d4', body: '#eef2f7', lit: '#ffffff' },
    mountains: ['#8a9bbd', '#b1bed5'],
    snowCaps: true,
    mist: '#eef3f8',
    hills: ['#eef3f8', '#d3deea'],
    hillLine: '#ffffff',
    farTrees: T('#7d91a5', '#9badbe', '#c6d2dd', '#e8eef4', '#6e7c8a'),
    midTrees: [
      { colours: T('#1d3836', '#2d524d', '#4d786a', '#7fa794', '#2e2418'), fir: true },
      { colours: T('#2b4843', '#3e685c', '#6d9883', '#a7c6b2', '#3a2c20') },
      { colours: T('#1d3836', '#2d524d', '#4d786a', '#7fa794', '#2e2418'), fir: true },
      { colours: T('#8fa3b6', '#cfdbe5', '#f1f6fa', '#ffffff', '#5e5248') },
      { colours: T('#1d3836', '#2d524d', '#4d786a', '#7fa794', '#2e2418'), fir: true },
      { colours: T('#2b4843', '#3e685c', '#6d9883', '#a7c6b2', '#3a2c20') }
    ],
    nearTrees: [
      T('#2b4843', '#3e685c', '#6d9883', '#a7c6b2', '#3a2c20'),
      T('#8fa3b6', '#cfdbe5', '#f1f6fa', '#ffffff', '#5e5248')
    ],
    snow: '#f6faff',
    meadow: ['#eef3f8', '#d6e1ec', '#b8c8da'],
    grass: { lit: '#ffffff', dark: '#9fb2c6', count: 90 },
    flowers: { colours: [], count: 0 },
    cottage: { snowy: true },
    grain: 0.26
  },

  /* 🐝 High summer, sunflowers and a beehive */
  bees: {
    sky: [
      [0, '#5791cf'],
      [0.4, '#8cbce2'],
      [0.7, '#f2e2a8'],
      [1, '#ffcd74']
    ],
    light: { x: 1750, y: 148, r: 26, colour: '#fff8de', glow: '#ffe08a' },
    rays: '#fff2c4',
    clouds: { shadow: '#b6b5cf', body: '#fff6e6', lit: '#ffffff' },
    cloudsFar: { shadow: '#c4c4d8', body: '#fbf3e6', lit: '#ffffff' },
    mountains: ['#90a2c4', '#c3c0c8'],
    mist: '#fbe7b8',
    hills: ['#d9c35a', '#b79a3a'],
    hillLine: '#f4e08a',
    farTrees: T('#96985a', '#b6b46a', '#d6cf88', '#ece4a2', '#7a704e'),
    midTrees: [
      { colours: SUMMER_GREEN },
      { colours: OLIVE },
      { colours: GOLD },
      { colours: SUMMER_GREEN },
      { colours: FIR_GREEN, fir: true },
      { colours: T('#2a4a1e', '#3f6e2c', '#78a446', '#c2da7a', '#3e2a18') }
    ],
    nearTrees: [SUMMER_GREEN, GOLD],
    meadow: ['#c9c457', '#9aa63e', '#6b7e2c'],
    grass: { lit: '#f4e68a', dark: '#5d7a2a', count: 220 },
    flowers: { colours: ['#ffe066', '#ffffff', '#ffa94d'], count: 90 },
    sunflowers: true,
    cottage: { hive: true },
    grain: 0.3
  },

  /* 🌼 A bright summer meadow full of wildflowers */
  meadow: {
    sky: [
      [0, '#4886cf'],
      [0.4, '#83b7e5'],
      [0.72, '#cde5ef'],
      [1, '#f0efd0']
    ],
    light: { x: 1750, y: 140, r: 24, colour: '#fffbea', glow: '#fff1c2' },
    rays: '#fffbe6',
    clouds: { shadow: '#a4b4d6', body: '#f7f7f6', lit: '#ffffff' },
    cloudsFar: { shadow: '#b6c3de', body: '#f3f5f7', lit: '#ffffff' },
    mountains: ['#7c9ac6', '#b1c3dc'],
    mist: '#eef5e6',
    hills: ['#9ccf6a', '#6faf4e'],
    hillLine: '#d4ee96',
    farTrees: T('#6c9876', '#8cb688', '#b6d4a0', '#d8ebb8', '#5f7d62'),
    midTrees: [
      { colours: SUMMER_GREEN },
      { colours: T('#3f7a2c', '#66a83e', '#a8d65e', '#e4f59a', '#3e2a18') },
      { colours: T('#24502a', '#3a7438', '#6ea456', '#b2d27a', '#2e2214') },
      { colours: FIR_GREEN, fir: true },
      { colours: T('#3f7a2c', '#66a83e', '#a8d65e', '#e4f59a', '#3e2a18') },
      { colours: T('#9fa6a0', '#eef0e8', '#ffffff', '#ffffff', '#4a3826') },
      { colours: SUMMER_GREEN }
    ],
    nearTrees: [T('#3f7a2c', '#66a83e', '#a8d65e', '#e4f59a', '#3e2a18'), SUMMER_GREEN],
    meadow: ['#a8d468', '#77b04a', '#4e8a36'],
    grass: { lit: '#e2f59a', dark: '#3f7a2c', count: 280 },
    flowers: { colours: ['#ff8fb1', '#ffe066', '#ffffff', '#c79bff', '#ff6b5e'], count: 220 },
    cottage: {},
    grain: 0.28
  }
}

/* ---------------- Painting it ---------------- */

function Painting({
  recipe: r,
  id,
  lite
}: {
  recipe: Recipe
  id: string
  lite?: boolean
}): React.JSX.Element {
  const rand = seeded(42)
  const L = r.light

  const far = Array.from({ length: lite ? 45 : 90 }, (_, i) => ({
    x: i * (lite ? 64 : 32) + rand() * 16 - 8,
    h: 22 + rand() * 14,
    seed: 100 + i
  }))

  // Trees grow in little groves with meadow between them, not in a neat line
  const mid: { x: number; h: number; ground: number; tree: MixTree; seed: number }[] = []
  for (let gx = 10, n = 0; gx < W;) {
    const size = 2 + Math.floor(rand() * 4)
    for (let k = 0; k < size; k++, n++) {
      mid.push({
        x: gx + k * (20 + rand() * 16),
        h: 52 + rand() * 44,
        ground: 202 + rand() * 7,
        tree: r.midTrees[n % r.midTrees.length],
        seed: 500 + n
      })
    }
    gx += size * 28 + 50 + rand() * 90
  }
  mid.sort((a, b) => a.ground - b.ground) // further back first

  const grass = lite
    ? []
    : Array.from({ length: r.grass.count }, (_, i) => ({
        x: (i * W) / r.grass.count + rand() * 8,
        y: 214 + rand() * 34,
        h: 6 + rand() * 10,
        lean: (rand() - 0.4) * 6,
        lit: rand() > 0.55
      }))

  const flowers = lite
    ? []
    : Array.from({ length: r.flowers.count }, () => ({
        x: rand() * W,
        y: 214 + rand() * 32,
        r: 1 + rand() * 1.5,
        c: r.flowers.colours[Math.floor(rand() * r.flowers.colours.length)]
      }))

  const stars = r.stars
    ? Array.from({ length: lite ? 70 : 170 }, (_, i) => ({
        x: rand() * W,
        y: rand() * 118,
        r: 0.4 + rand() * 1.1,
        twinkle: i % 3 === 0,
        delay: rand() * 4
      }))
    : []

  const sunflowers: { x: number; ground: number; h: number; seed: number }[] = []
  if (r.sunflowers && !lite) {
    for (let px = 40; px < W; px += 260 + rand() * 220) {
      const count = 6 + Math.floor(rand() * 8)
      for (let k = 0; k < count; k++) {
        const ground = 220 + rand() * 30
        sunflowers.push({
          x: px + rand() * 140,
          ground,
          h: 18 + (ground - 220) * 0.7 + rand() * 8,
          seed: px + k
        })
      }
    }
    sunflowers.sort((a, b) => a.ground - b.ground)
  }

  const ref = (name: string): string => `url(#${id}-${name})`
  const MOUNTAINS =
    'M0 140 C60 118 120 104 190 112 C250 119 290 100 350 96 C420 92 470 114 540 118 C610 122 660 102 730 98 C800 94 860 116 930 120 C1000 124 1060 104 1130 100 C1200 97 1250 112 1320 116 C1390 120 1450 106 1520 108 C1560 110 1580 116 1600 120 L1600 260 L0 260 Z'
  const HILLS =
    'M0 158 C110 142 220 150 330 146 C450 142 540 132 640 138 C740 144 820 152 920 148 C1020 144 1100 134 1200 140 C1300 146 1400 152 1500 146 C1550 143 1580 146 1600 148 L1600 260 L0 260 Z'

  return (
    <svg
      className="storybook__svg"
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          {r.sky.map(([o, c]) => (
            <stop key={o} offset={o} stopColor={c} />
          ))}
        </linearGradient>
        <radialGradient
          id={`${id}-sunglow`}
          cx={L.x}
          cy={L.y}
          r={L.moon ? 360 : 520}
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0" stopColor={L.glow} stopOpacity={L.moon ? 0.45 : 0.95} />
          <stop offset="0.22" stopColor={L.glow} stopOpacity={L.moon ? 0.18 : 0.55} />
          <stop offset="1" stopColor={L.glow} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}-mist`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={r.mist} stopOpacity="0" />
          <stop offset="0.5" stopColor={r.mist} stopOpacity={L.moon ? 0.3 : 0.6} />
          <stop offset="1" stopColor={r.mist} stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${id}-mountains`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={r.mountains[0]} />
          <stop offset="1" stopColor={r.mountains[1]} />
        </linearGradient>
        <linearGradient id={`${id}-hills`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={r.hills[0]} />
          <stop offset="1" stopColor={r.hills[1]} />
        </linearGradient>
        <linearGradient id={`${id}-meadow`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={r.meadow[0]} />
          <stop offset="0.45" stopColor={r.meadow[1]} />
          <stop offset="1" stopColor={r.meadow[2]} />
        </linearGradient>
        {r.rays && (
          <linearGradient id={`${id}-ray`} x1="1" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={r.rays} stopOpacity="0.45" />
            <stop offset="1" stopColor={r.rays} stopOpacity="0" />
          </linearGradient>
        )}
        <linearGradient id={`${id}-fade`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: 'var(--ff-bg)' }} stopOpacity="0" />
          <stop offset="0.55" style={{ stopColor: 'var(--ff-bg)' }} stopOpacity="0.75" />
          <stop offset="1" style={{ stopColor: 'var(--ff-bg)' }} stopOpacity="1" />
        </linearGradient>
        <clipPath id={`${id}-peaks`}>
          <rect width="1600" height="106" />
        </clipPath>

        {/* Wobbles edges so shapes look brushed on */}
        <filter id={`${id}-brush`} x="-5%" y="-20%" width="110%" height="140%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.06"
            numOctaves="2"
            seed="7"
            result="noise"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="noise"
            scale="4"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
        <filter id={`${id}-brush-soft`} x="-5%" y="-20%" width="110%" height="140%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.03"
            numOctaves="2"
            seed="3"
            result="noise"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="noise"
            scale="8"
            xChannelSelector="R"
            yChannelSelector="G"
            result="d"
          />
          <feGaussianBlur in="d" stdDeviation="0.5" />
        </filter>
        <filter id={`${id}-cloud`} x="-20%" y="-50%" width="140%" height="200%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.035"
            numOctaves="3"
            seed="11"
            result="noise"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="noise"
            scale="10"
            xChannelSelector="R"
            yChannelSelector="G"
            result="d"
          />
          <feGaussianBlur in="d" stdDeviation="1" />
        </filter>
        <filter id={`${id}-smoke`} x="-100%" y="-100%" width="300%" height="300%">
          <feGaussianBlur stdDeviation="1.6" />
        </filter>
        <filter id={`${id}-glow`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="12" />
        </filter>
        {/* Fine paper grain */}
        <filter id={`${id}-grain`} x="0" y="0" width="100%" height="100%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.85"
            numOctaves="2"
            seed="5"
            stitchTiles="stitch"
          />
          <feColorMatrix
            type="matrix"
            values="0 0 0 0 0.3  0 0 0 0 0.22  0 0 0 0 0.14  0 0 0 0.8 -0.3"
          />
        </filter>
      </defs>

      {/* Sky, stars and the sun or moon */}
      <rect width={W} height={H} fill={ref('sky')} />
      {stars.map((s, i) => (
        <circle
          key={i}
          className={s.twinkle ? 'storybook__star' : undefined}
          cx={s.x}
          cy={s.y}
          r={s.r}
          fill="#fff8e0"
          style={s.twinkle ? { animationDelay: `${s.delay}s` } : undefined}
        />
      ))}
      <rect width={W} height={H} fill={ref('sunglow')} />
      <circle
        cx={L.x}
        cy={L.y}
        r={L.r * 1.9}
        fill={L.glow}
        filter={ref('glow')}
        opacity={L.moon ? 0.7 : 0.95}
      />
      <circle cx={L.x} cy={L.y} r={L.r} fill={L.colour} />
      {L.moon && (
        <g fill="#ddd6b8" opacity="0.7">
          <circle cx={L.x - 7} cy={L.y - 5} r="4" />
          <circle cx={L.x + 8} cy={L.y + 4} r="3" />
          <circle cx={L.x - 2} cy={L.y + 10} r="2" />
        </g>
      )}

      {/* Clouds: far small ones, then big towering ones */}
      <g className="storybook__clouds-far" filter={ref('cloud')} opacity="0.9">
        <Cumulus x={360} base={86} width={220} height={40} seed={21} colours={r.cloudsFar} />
        <Cumulus x={1120} base={70} width={160} height={30} seed={22} colours={r.cloudsFar} />
        <Cumulus x={2240} base={78} width={200} height={34} seed={23} colours={r.cloudsFar} />
        <Cumulus x={2700} base={60} width={150} height={28} seed={24} colours={r.cloudsFar} />
      </g>
      <g className="storybook__clouds" filter={ref('cloud')} opacity={L.moon ? 0.85 : 1}>
        <Cumulus x={820} base={120} width={300} height={110} seed={31} colours={r.clouds} />
        <Cumulus x={1400} base={112} width={420} height={140} seed={32} colours={r.clouds} />
        <Cumulus x={2060} base={116} width={280} height={96} seed={33} colours={r.clouds} />
        <Cumulus x={120} base={110} width={260} height={90} seed={34} colours={r.clouds} />
        <Cumulus x={2560} base={118} width={300} height={104} seed={35} colours={r.clouds} />
      </g>

      {/* Light rays from the sun */}
      {r.rays && (
        <g className="storybook__rays" style={{ mixBlendMode: 'screen' }}>
          <path d={`M${L.x} ${L.y} L${L.x - 570} 0 L${L.x - 440} 0 Z`} fill={ref('ray')} />
          <path d={`M${L.x} ${L.y} L${L.x - 270} 0 L${L.x - 170} 0 Z`} fill={ref('ray')} />
          <path d={`M${L.x} ${L.y} L${L.x + 330} 0 L${L.x + 450} 0 Z`} fill={ref('ray')} />
          <path
            d={`M${L.x} ${L.y} L${L.x + 670} 0 L${L.x + 730} 0 Z`}
            fill={ref('ray')}
            opacity="0.7"
          />
        </g>
      )}

      {/* Mountains far away */}
      <path
        filter={ref('brush-soft')}
        transform="scale(1.75 1)"
        d={MOUNTAINS}
        fill={ref('mountains')}
        opacity="0.85"
      />
      {r.snowCaps && (
        <path
          filter={ref('brush-soft')}
          transform="scale(1.75 1)"
          d={MOUNTAINS}
          fill="#f7fbff"
          opacity="0.9"
          clipPath={ref('peaks')}
        />
      )}
      <rect y="112" width={W} height="40" fill={ref('mist')} />

      {/* Rolling hills, with the cottage on one */}
      <path filter={ref('brush-soft')} transform="scale(1.75 1)" d={HILLS} fill={ref('hills')} />
      <path
        transform="scale(1.75 1)"
        d="M0 160 C110 144 220 152 330 148 C450 144 540 134 640 140 C740 146 820 154 920 150 C1020 146 1100 136 1200 142 C1300 148 1400 154 1500 148"
        stroke={r.hillLine}
        strokeWidth="1.6"
        fill="none"
        opacity="0.6"
      />
      <g filter={ref('brush')}>
        <Cottage x={1560} ground={140} id={id} {...r.cottage} />
      </g>

      {/* Far trees, hazy with distance */}
      <g filter={ref('brush')} opacity="0.9">
        {far.map((t) => (
          <LeafyTree
            key={t.seed}
            x={t.x}
            ground={170}
            height={t.h}
            colours={r.farTrees}
            seed={t.seed}
            detail={0.35}
            snow={r.snow}
          />
        ))}
      </g>
      <rect y="156" width={W} height="30" fill={ref('mist')} opacity="0.55" />

      {/* Meadow */}
      <path
        filter={ref('brush-soft')}
        transform="scale(1.75 1)"
        d="M0 200 C160 188 300 196 460 192 C640 187 780 200 940 196 C1100 192 1260 186 1420 194 C1500 198 1560 196 1600 194 L1600 260 L0 260 Z"
        fill={ref('meadow')}
      />

      {/* Mid trees */}
      <g filter={ref('brush')}>
        {mid.map((t) =>
          t.tree.fir ? (
            <Fir
              key={t.seed}
              x={t.x}
              ground={t.ground}
              height={t.h * 1.15}
              colours={t.tree.colours}
              snow={r.snow}
            />
          ) : (
            <LeafyTree
              key={t.seed}
              x={t.x}
              ground={t.ground}
              height={t.h}
              colours={t.tree.colours}
              seed={t.seed}
              detail={lite ? 0.6 : 1}
              snow={r.snow}
            />
          )
        )}
      </g>

      {/* Meadow grass and wildflowers */}
      <g strokeLinecap="round" fill="none">
        {grass.map((g, i) => (
          <path
            key={i}
            d={`M${g.x} ${g.y} q${g.lean * 0.3} ${-g.h * 0.6} ${g.lean} ${-g.h}`}
            stroke={g.lit ? r.grass.lit : r.grass.dark}
            strokeWidth="1.5"
            opacity="0.85"
          />
        ))}
      </g>
      {flowers.map((f, i) => (
        <circle key={i} cx={f.x} cy={f.y} r={f.r} fill={f.c} />
      ))}
      {sunflowers.length > 0 && (
        <g filter={ref('brush')}>
          {sunflowers.map((s, i) => (
            <Sunflower key={i} x={s.x} ground={s.ground} height={s.h} seed={s.seed} />
          ))}
        </g>
      )}

      {/* A few closer trees for depth */}
      {!lite && (
        <g filter={ref('brush')}>
          <LeafyTree
            x={760}
            ground={262}
            height={120}
            colours={r.nearTrees[0]}
            seed={903}
            detail={1.4}
            snow={r.snow}
          />
          <LeafyTree
            x={2330}
            ground={262}
            height={112}
            colours={r.nearTrees[1]}
            seed={904}
            detail={1.4}
            snow={r.snow}
          />
        </g>
      )}

      {/* Paper grain over everything, then fade into the app */}
      {!lite && <rect width={W} height={H} filter={ref('grain')} opacity={r.grain} />}
      <rect y="178" width={W} height="82" fill={ref('fade')} />
    </svg>
  )
}

export type StorybookVariant = 'autumn' | 'midnight' | 'blossom' | 'winter' | 'bees' | 'meadow'

export const StorybookScene = memo(function StorybookScene({
  variant,
  lite
}: {
  variant: StorybookVariant
  /** A lighter version with less detail, for the small previews on the Themes page */
  lite?: boolean
}): React.JSX.Element {
  // Each copy of the painting needs its own ids, since the Themes page shows several at once
  const id = `sb${useId().replace(/[^a-zA-Z0-9]/g, '')}`

  return (
    <div className="storybook" aria-hidden="true">
      <Painting recipe={RECIPES[variant]} id={id} lite={lite} />
    </div>
  )
})

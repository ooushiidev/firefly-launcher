// The pixel forest at the top of Firefly: golden sky, a pixel sun and three layers of pines.
// Colours come from theme.css, so each theme can paint its own sky.

const PINE = (
  <>
    <rect x="4" y="0" width="1" height="2" />
    <rect x="3" y="2" width="3" height="2" />
    <rect x="2" y="4" width="5" height="2" />
    <rect x="3" y="6" width="3" height="1" />
    <rect x="1" y="7" width="7" height="2" />
    <rect x="2" y="9" width="5" height="1" />
    <rect x="0" y="10" width="9" height="2" />
    <rect x="4" y="12" width="1" height="2" />
  </>
)

const FAR = [0, 10, 22, 31, 44, 55, 66, 78, 88, 100, 111, 122, 134, 146, 158, 170, 182, 194, 206]
const MID = [2, 14, 24, 40, 51, 70, 82, 96, 108, 120, 134, 146, 160]
const NEAR = [0, 20, 45, 62, 88, 104, 120]

function Row({
  xs,
  className,
  transform
}: {
  xs: number[]
  className: string
  transform: string
}): React.JSX.Element {
  // The outer group is what animates; the inner one holds the position and size.
  return (
    <g className={className}>
      <g transform={transform}>
        {xs.map((x) => (
          <g key={x} transform={`translate(${x} 0)`}>
            {PINE}
          </g>
        ))}
      </g>
    </g>
  )
}

export function ForestScene(): React.JSX.Element {
  return (
    <svg
      className="forest"
      viewBox="0 0 320 80"
      preserveAspectRatio="xMidYMax slice"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <rect className="forest__sky1" width="320" height="22" />
      <rect className="forest__sky2" y="22" width="320" height="18" />
      <rect className="forest__sky3" y="40" width="320" height="40" />

      <g className="forest__sun">
        <rect x="236" y="22" width="18" height="2" />
        <rect x="233" y="24" width="24" height="10" />
        <rect x="236" y="34" width="18" height="2" />
      </g>

      <Row xs={FAR} className="forest__far" transform="translate(-6 41) scale(1.6)" />
      <Row xs={MID} className="forest__mid drift" transform="translate(-4 45) scale(2.2)" />
      <Row xs={NEAR} className="forest__near" transform="translate(-10 39) scale(3)" />

      <rect className="forest__ground" y="75" width="320" height="5" />
      <rect className="forest__ground" x="40" y="73" width="30" height="2" />
      <rect className="forest__ground" x="150" y="72" width="44" height="3" />
      <rect className="forest__ground" x="250" y="73" width="36" height="2" />
    </svg>
  )
}

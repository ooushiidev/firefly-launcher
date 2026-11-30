import { Lantern } from '../components/PixelIcons'

interface ComingSoonProps {
  id: string
  title: string
  sub: string
  items: string[]
}

/** A cosy placeholder for screens that aren't built yet. */
export function ComingSoonScreen({ id, title, sub, items }: ComingSoonProps): React.JSX.Element {
  return (
    <section className="screen" aria-labelledby={`${id}-title`}>
      <div className="screen__heading">
        <h1 id={`${id}-title`}>{title}</h1>
        <p className="screen__sub">{sub}</p>
      </div>

      <div className="coming-soon wood">
        <Lantern size={72} />
        <div>
          <p className="coming-soon__title">Coming soon</p>
          <p className="coming-soon__text">Still being carved. This is what's on the way:</p>
          <ul className="coming-soon__list">
            {items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}

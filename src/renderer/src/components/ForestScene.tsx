import { useEffect, useState } from 'react'
import type { ThemeId } from '../theme/themes'
import { StorybookScene } from './StorybookScene'

/** How long the old painting lingers while the new one fades in over it. */
const CROSSFADE_MS = 700

/**
 * The painted scene at the top of Firefly. Each theme has its own painting;
 * the recipes for them live in StorybookScene.tsx. Changing theme crossfades between them.
 */
export function ForestScene({
  theme,
  lite
}: {
  theme: ThemeId
  lite?: boolean
}): React.JSX.Element {
  const [layers, setLayers] = useState<{ theme: ThemeId; id: number }[]>([{ theme, id: 0 }])
  const top = layers[layers.length - 1]

  // A new theme goes on top and fades in; the old one is removed once it's covered.
  if (top.theme !== theme) setLayers([...layers.slice(-1), { theme, id: top.id + 1 }])

  useEffect(() => {
    if (layers.length < 2) return
    const timer = window.setTimeout(() => setLayers((l) => l.slice(-1)), CROSSFADE_MS)
    return () => window.clearTimeout(timer)
  }, [layers])

  return (
    <>
      {layers.map((layer, i) => (
        <div
          key={layer.id}
          className={`scene-layer${i > 0 ? ' scene-layer--in' : ''}`}
          aria-hidden={i < layers.length - 1 || undefined}
        >
          <StorybookScene variant={layer.theme} lite={lite} />
        </div>
      ))}
    </>
  )
}

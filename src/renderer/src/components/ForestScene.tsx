import type { ThemeId } from '../theme/themes'
import { StorybookScene } from './StorybookScene'

/**
 * The painted scene at the top of Firefly. Each theme has its own painting;
 * the recipes for them live in StorybookScene.tsx.
 */
export function ForestScene({
  theme,
  lite
}: {
  theme: ThemeId
  lite?: boolean
}): React.JSX.Element {
  return <StorybookScene variant={theme} lite={lite} />
}

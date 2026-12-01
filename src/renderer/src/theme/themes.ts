// Firefly's themes. The colours for each live in styles/theme.css under the same id.

export type ThemeId = 'autumn' | 'midnight' | 'blossom' | 'winter' | 'bees' | 'meadow'

/** What floats around the window in each theme. */
export type ParticleKind = 'fireflies' | 'snow' | 'petals' | 'bees' | 'pollen'

export interface ThemeInfo {
  id: ThemeId
  name: string
  vibe: string
  particles: ParticleKind
}

export const THEMES: ThemeInfo[] = [
  { id: 'autumn', name: 'Autumn', vibe: 'Golden hour in the pines.', particles: 'fireflies' },
  {
    id: 'midnight',
    name: 'Midnight',
    vibe: 'A warm dark night under the stars.',
    particles: 'fireflies'
  },
  {
    id: 'blossom',
    name: 'Blossom',
    vibe: 'Cherry trees and drifting petals.',
    particles: 'petals'
  },
  { id: 'winter', name: 'Winter', vibe: 'Snowy pines and falling snow.', particles: 'snow' },
  { id: 'bees', name: 'Bees', vibe: 'Honey skies, sunflowers and busy bees.', particles: 'bees' },
  { id: 'meadow', name: 'Meadow', vibe: 'Rolling hills and a soft breeze.', particles: 'pollen' }
]

export const DEFAULT_THEME: ThemeId = 'autumn'

export function getTheme(id: ThemeId): ThemeInfo {
  return THEMES.find((t) => t.id === id) ?? THEMES[0]
}

export function isThemeId(value: unknown): value is ThemeId {
  return THEMES.some((t) => t.id === value)
}

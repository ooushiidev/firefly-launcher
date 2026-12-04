import { ForestScene } from '../components/ForestScene'
import { THEMES, type ThemeId } from '../theme/themes'

interface ThemesScreenProps {
  theme: ThemeId
  onPick: (theme: ThemeId) => void
  autoWinter: boolean
  onAutoWinterChange: (on: boolean) => void
}

export function ThemesScreen({
  theme,
  onPick,
  autoWinter,
  onAutoWinterChange
}: ThemesScreenProps): React.JSX.Element {
  return (
    <section className="screen" aria-labelledby="themes-title">
      <div className="screen__heading">
        <h1 id="themes-title">Themes</h1>
        <p className="screen__sub">Pick the vibe that suits you.</p>
      </div>

      <div className="theme-grid">
        {THEMES.map((t, index) => (
          <button
            key={t.id}
            type="button"
            className="theme-card rise-in"
            style={{ '--i': index } as React.CSSProperties}
            aria-pressed={theme === t.id}
            onClick={() => onPick(t.id)}
          >
            {/* The preview wears its own theme's colours, whatever theme is on */}
            <span className="theme-card__preview" data-theme={t.id}>
              <ForestScene theme={t.id} lite />
            </span>
            <span className="theme-card__body">
              <span className="theme-card__top">
                <span className="theme-card__name">{t.name}</span>
                {theme === t.id && <span className="theme-card__badge">In use</span>}
              </span>
              <span className="theme-card__vibe">{t.vibe}</span>
            </span>
          </button>
        ))}
      </div>

      <div className="toggle-row glass">
        <span className="toggle-row__label">
          <span className="toggle-row__title" id="auto-winter-label">
            Winter in December ❄️
          </span>
          <span className="toggle-row__hint">
            Switches to Winter every December, then back to your theme in January.
          </span>
        </span>
        <button
          type="button"
          role="switch"
          className="switch"
          aria-checked={autoWinter}
          aria-labelledby="auto-winter-label"
          onClick={() => onAutoWinterChange(!autoWinter)}
        />
      </div>
    </section>
  )
}

import { lazy, Suspense, useEffect, useState } from 'react'
import { Sidebar, type ScreenId } from './components/Sidebar'
import { TitleBar } from './components/TitleBar'
import { ForestScene } from './components/ForestScene'
import { Particles } from './components/Particles'
import { InstancesScreen } from './screens/InstancesScreen'
import { ModsScreen } from './screens/ModsScreen'
import { ThemesScreen } from './screens/ThemesScreen'
import { WhatsNewScreen } from './screens/WhatsNewScreen'
import { useNews } from './news/useNews'
import { ComingSoonScreen } from './screens/ComingSoonScreen'
import { SettingsScreen } from './screens/SettingsScreen'
import { UpdateToast } from './launcher/UpdateToast'
import { useTheme } from './theme/useTheme'
import { getTheme } from './theme/themes'
import './styles/app.css'

// The Skins page carries the 3D player, so it's only loaded the first time you open it.
const SkinsScreen = lazy(() => import('./skins/SkinsScreen'))

function App(): React.JSX.Element {
  const [screen, setScreen] = useState<ScreenId>('instances')
  const { theme, setTheme, autoWinter, setAutoWinter } = useTheme()
  const news = useNews()
  const { markSeen } = news

  // Opening What's new counts as having seen the latest post
  useEffect(() => {
    if (screen === 'news') markSeen()
  }, [screen, markSeen])

  return (
    <div className="app" data-theme={theme}>
      {/* The scene sits behind everything, so the see-through panels show it */}
      <div className="app__backdrop">
        <ForestScene theme={theme} />
      </div>

      <Sidebar screen={screen} onNavigate={setScreen} newsUnread={news.hasUnread} />

      <div className="app__main">
        <div className="app__header">
          <TitleBar />
        </div>

        <main className="app__content">
          {screen === 'instances' && <InstancesScreen />}
          {screen === 'mods' && <ModsScreen />}
          {screen === 'skins' && (
            <Suspense fallback={null}>
              <SkinsScreen />
            </Suspense>
          )}
          {screen === 'wardrobe' && (
            <ComingSoonScreen
              id="wardrobe"
              title="Wardrobe"
              sub="Firefly’s own cosmetics, on top of your official look."
              items={[
                'Firefly capes that every Firefly player can see',
                'Your Firefly cape on the elytra too',
                'Try on official capes, just for your own screen',
                'More cosmetics later on'
              ]}
            />
          )}
          {screen === 'themes' && (
            <ThemesScreen
              theme={theme}
              onPick={setTheme}
              autoWinter={autoWinter}
              onAutoWinterChange={setAutoWinter}
            />
          )}
          {screen === 'news' && <WhatsNewScreen feed={news.feed} source={news.source} />}
          {screen === 'settings' && <SettingsScreen onOpenThemes={() => setScreen('themes')} />}
        </main>
      </div>

      <Particles kind={getTheme(theme).particles} />
      <UpdateToast />
    </div>
  )
}

export default App

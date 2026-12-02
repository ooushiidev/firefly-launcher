import { useEffect, useState } from 'react'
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
import { useTheme } from './theme/useTheme'
import { getTheme } from './theme/themes'
import './styles/app.css'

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
          {screen === 'wardrobe' && (
            <ComingSoonScreen
              id="wardrobe"
              title="Wardrobe"
              sub="Get your look sorted before you jump in."
              items={[
                'Change your skin',
                'Swap between capes you own',
                'Try on capes, just for your own screen',
                'Firefly capes for you and your mates'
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
          {screen === 'settings' && (
            <ComingSoonScreen
              id="settings"
              title="Settings"
              sub="Kept small, on purpose."
              items={['Default RAM', 'Game resolution', 'Game folder']}
            />
          )}
        </main>
      </div>

      <Particles kind={getTheme(theme).particles} />
    </div>
  )
}

export default App

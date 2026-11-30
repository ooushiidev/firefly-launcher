import { useState } from 'react'
import { TitleBar, type ScreenId } from './components/TitleBar'
import { ForestScene } from './components/ForestScene'
import { Fireflies } from './components/Fireflies'
import { InstancesScreen } from './screens/InstancesScreen'
import { ComingSoonScreen } from './screens/ComingSoonScreen'
import './styles/app.css'

function App(): React.JSX.Element {
  const [screen, setScreen] = useState<ScreenId>('instances')

  return (
    <div className="app" data-theme="autumn">
      <div className="app__header">
        <ForestScene />
        <TitleBar screen={screen} onNavigate={setScreen} />
      </div>

      <main className="app__content">
        {screen === 'instances' && <InstancesScreen />}
        {screen === 'themes' && (
          <ComingSoonScreen
            id="themes"
            title="Themes"
            sub="Pick the vibe that suits you."
            items={[
              'A handful of cosy themes to choose from',
              'Hover a theme to see its little charm drop out and swing',
              'Winter switches itself on in December'
            ]}
          />
        )}
        {screen === 'settings' && (
          <ComingSoonScreen
            id="settings"
            title="Settings"
            sub="Kept small, on purpose."
            items={['Default RAM', 'Game resolution', 'Game folder']}
          />
        )}
      </main>

      <Fireflies />
    </div>
  )
}

export default App

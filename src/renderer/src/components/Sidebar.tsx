import {
  ChatIcon,
  CogIcon,
  InstancesIcon,
  ModsIcon,
  SkinsIcon,
  SparklesIcon,
  ThemesIcon,
  WardrobeIcon
} from './PixelIcons'

import logo from '../assets/logo.png'
import { AccountButton } from '../accounts/AccountButton'

export type ScreenId = 'instances' | 'mods' | 'skins' | 'wardrobe' | 'themes' | 'news' | 'settings'

const NAV: { id: ScreenId; label: string; icon: React.JSX.Element }[] = [
  { id: 'instances', label: 'Instances', icon: <InstancesIcon /> },
  { id: 'mods', label: 'Mods', icon: <ModsIcon /> },
  { id: 'skins', label: 'Skins', icon: <SkinsIcon /> },
  { id: 'wardrobe', label: 'Wardrobe', icon: <WardrobeIcon /> },
  { id: 'themes', label: 'Themes', icon: <ThemesIcon /> },
  { id: 'news', label: "What's new", icon: <SparklesIcon /> }
]

interface SidebarProps {
  screen: ScreenId
  onNavigate: (screen: ScreenId) => void
  /** Show a little dot on What's new when there's a post you haven't seen */
  newsUnread?: boolean
}

export function Sidebar({ screen, onNavigate, newsUnread }: SidebarProps): React.JSX.Element {
  return (
    <aside className="sidebar">
      {/* The logo area doubles as a handle for dragging the window around */}
      <div className="sidebar__brand" onDoubleClick={() => window.firefly.window.toggleMaximize()}>
        <span className="sidebar__badge">
          <img className="sidebar__logo" src={logo} alt="" draggable={false} />
        </span>
        <span className="sidebar__name">Firefly</span>
      </div>

      <nav className="sidebar__nav" aria-label="Main">
        {NAV.map((item) => (
          <button
            key={item.id}
            type="button"
            className="sidebar__item"
            aria-current={screen === item.id ? 'page' : undefined}
            onClick={() => onNavigate(item.id)}
          >
            <span className="sidebar__icon">{item.icon}</span>
            {item.label}
            {item.id === 'news' && newsUnread && (
              <span className="sidebar__dot" role="status" aria-label="New posts" />
            )}
          </button>
        ))}
      </nav>

      <CommunityLink />

      <div className="sidebar__footer">
        <AccountButton />

        <button
          type="button"
          className="footer-btn"
          aria-label="Settings"
          aria-current={screen === 'settings' ? 'page' : undefined}
          onClick={() => onNavigate('settings')}
        >
          <CogIcon />
        </button>
      </div>
    </aside>
  )
}

// The Discord logo isn't bundled with Firefly: drop the official one from discord.com/branding
// into src/renderer/src/assets/discord.svg (or .png) and it's picked up automatically.
const discordLogo = Object.values(
  import.meta.glob<string>('../assets/discord.{svg,png}', {
    eager: true,
    query: '?url',
    import: 'default'
  })
)[0]

/** "Join our Discord": soft and see-through, brightens on hover, opens the invite. */
function CommunityLink(): React.JSX.Element {
  const ready = window.firefly.links.hasDiscord
  return (
    <button
      type="button"
      className="community"
      onClick={() => window.firefly.links.openDiscord()}
      aria-disabled={!ready}
      title={ready ? 'Opens our Discord in your browser' : 'Discord invite coming soon'}
    >
      <span className="community__logo">
        {discordLogo ? <img src={discordLogo} alt="" draggable={false} /> : <ChatIcon />}
      </span>
      Join our Discord
    </button>
  )
}

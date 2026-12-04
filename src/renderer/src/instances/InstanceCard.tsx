import { useEffect, useRef, useState } from 'react'
import { isBusy, type GameStatus } from '../../../shared/game'
import type { Instance } from '../../../shared/instances'
import { InstanceIconView } from './InstanceIcons'

const WORKING_LABELS: Partial<Record<GameStatus['stage'], string>> = {
  preparing: 'Getting ready',
  'downloading-game': 'Downloading',
  'downloading-java': 'Getting Java',
  launching: 'Opening'
}

export function InstanceCard({
  instance,
  index = 0,
  onHover,
  status,
  onPlay,
  onSettings,
  onDuplicate,
  onDelete
}: {
  instance: Instance
  /** Position in the grid, so the cards ripple in one after another */
  index?: number
  /** For Ctrl+S: tells the page which card your mouse is over */
  onHover?: (over: boolean) => void
  status: GameStatus
  onPlay: () => void
  onSettings: () => void
  onDuplicate: () => void
  onDelete: () => void
}): React.JSX.Element {
  const mine = status.instanceId === instance.id
  const anyBusy = isBusy(status.stage)
  const working = mine && anyBusy && status.stage !== 'running'
  const playing = mine && status.stage === 'running'
  const failed = mine && status.stage === 'error'
  const percent = status.progress === undefined ? undefined : Math.round(status.progress * 100)

  return (
    <article
      className={`instance-card${playing ? ' instance-card--playing' : ''}${working ? ' instance-card--working' : ''}`}
      aria-label={`${instance.name}, Minecraft ${instance.version}`}
      data-instance-id={instance.id}
      style={{ '--i': Math.min(index, 12) } as React.CSSProperties}
      onMouseEnter={() => onHover?.(true)}
      onMouseLeave={() => onHover?.(false)}
    >
      <div className="instance-card__icon">
        <InstanceIconView icon={instance.icon} size={64} />
      </div>
      <p className="instance-card__name" title={instance.name}>
        {instance.name}
      </p>
      <p className="instance-card__version">
        {instance.version}
        <span className="instance-card__loader">
          {instance.loader === 'fabric' ? 'Fabric' : 'Vanilla'}
        </span>
      </p>

      {playing && <span className="instance-card__badge">Playing</span>}
      {failed && (
        <span className="instance-card__badge instance-card__badge--problem">Didn’t start</span>
      )}

      {working ? (
        <div className="instance-card__progress" role="status" aria-live="polite">
          <span>
            {WORKING_LABELS[status.stage]}
            {percent !== undefined ? ` ${percent}%` : '…'}
          </span>
          <div className={`progress${percent === undefined ? ' progress--waiting' : ''}`}>
            <span className="progress__fill" style={{ width: `${percent ?? 100}%` }} />
          </div>
        </div>
      ) : (
        <div className="instance-card__hover">
          <button
            type="button"
            className="play-button play-button--card"
            onClick={onPlay}
            disabled={anyBusy}
            aria-label={`Play ${instance.name}`}
          >
            ▶ Play
          </button>
          <CardMenu
            name={instance.name}
            disabled={mine && anyBusy}
            onSettings={onSettings}
            onOpenFolder={() => window.firefly.instances.openFolder(instance.id)}
            onDuplicate={onDuplicate}
            onDelete={onDelete}
          />
        </div>
      )}
    </article>
  )
}

function CardMenu({
  name,
  disabled,
  onSettings,
  onOpenFolder,
  onDuplicate,
  onDelete
}: {
  name: string
  disabled: boolean
  onSettings: () => void
  onOpenFolder: () => void
  onDuplicate: () => void
  onDelete: () => void
}): React.JSX.Element {
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)

  // Close when clicking anywhere else or pressing Escape.
  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent): void => {
      if (!box.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const pick = (action: () => void) => () => {
    setOpen(false)
    action()
  }

  return (
    <div className="card-menu" ref={box}>
      <button
        type="button"
        className="card-menu__button"
        aria-label={`More options for ${name}`}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        ⋯
      </button>
      {open && (
        <div className="card-menu__list" role="menu">
          <button type="button" role="menuitem" onClick={pick(onSettings)}>
            Settings
            <kbd className="card-menu__key">Ctrl+S</kbd>
          </button>
          <button type="button" role="menuitem" onClick={pick(onOpenFolder)}>
            Open folder
          </button>
          <button type="button" role="menuitem" onClick={pick(onDuplicate)} disabled={disabled}>
            Duplicate
          </button>
          <button
            type="button"
            role="menuitem"
            className="card-menu__danger"
            onClick={pick(onDelete)}
            disabled={disabled}
          >
            Delete
          </button>
        </div>
      )}
    </div>
  )
}

import { useCallback, useEffect, useState } from 'react'
import {
  formatMemory,
  formatPlaytime,
  isBeforeExtras,
  isDowngrade,
  MAX_NAME_LENGTH,
  MEMORY_STEP_MB,
  memoryRange,
  type GameVersion,
  type Instance,
  type InstanceIcon,
  type InstancePatch
} from '../../../shared/instances'
import { Modal } from '../components/Modal'
import { Lantern } from '../components/PixelIcons'
import { IconPicker } from './IconPicker'
import { LoaderPicker } from './LoaderPicker'
import { InstanceModsTab } from '../mods/InstanceModsTab'
import { useVersions, VersionPicker } from './VersionPicker'

type Tab = 'general' | 'version' | 'mods' | 'resourcepacks' | 'screenshots'

const TABS: { id: Tab; label: string }[] = [
  { id: 'general', label: 'General' },
  { id: 'version', label: 'Version' },
  { id: 'mods', label: 'Mods' },
  { id: 'resourcepacks', label: 'Resource packs' },
  { id: 'screenshots', label: 'Screenshots' }
]

/** The big settings pop-up, opened from a card's ⋯ menu. */
export function InstanceSettingsDialog({
  instance,
  locked,
  onClose,
  onSaved
}: {
  instance: Instance
  /** True while this instance is being set up or played, so some changes have to wait. */
  locked: boolean
  onClose: () => void
  onSaved: (instance: Instance, message: string) => void
}): React.JSX.Element {
  const [tab, setTab] = useState<Tab>('general')

  const save = useCallback(
    async (patch: InstancePatch, message: string): Promise<boolean> => {
      try {
        onSaved(await window.firefly.instances.update(instance.id, patch), message)
        return true
      } catch {
        return false
      }
    },
    [instance.id, onSaved]
  )

  return (
    <Modal title={instance.name} onClose={onClose} wide>
      <div className="settings">
        <nav className="settings__tabs" aria-label="Instance settings">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              className="settings__tab"
              aria-current={tab === t.id ? 'page' : undefined}
              onClick={() => setTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </nav>
        <div className="settings__panel">
          {tab === 'general' && <GeneralTab instance={instance} save={save} />}
          {tab === 'version' && <VersionTab instance={instance} locked={locked} save={save} />}
          {tab === 'mods' && (
            <InstanceModsTab
              instance={instance}
              locked={locked}
              onSwitchToFabric={() => void save({ loader: 'fabric' }, 'Switched to Fabric 🧵')}
            />
          )}
          {tab === 'resourcepacks' && (
            <ComingSoon
              instance={instance}
              folder="resourcepacks"
              text="Pick resource packs for just this instance, with Firefly Picks at the top."
            />
          )}
          {tab === 'screenshots' && (
            <ComingSoon
              instance={instance}
              folder="screenshots"
              text="A gallery of this instance's screenshots, with the editor for cropping and drawing."
            />
          )}
        </div>
      </div>
    </Modal>
  )
}

type Save = (patch: InstancePatch, message: string) => Promise<boolean>

function GeneralTab({ instance, save }: { instance: Instance; save: Save }): React.JSX.Element {
  const [name, setName] = useState(instance.name)
  const [icon, setIcon] = useState<InstanceIcon>(instance.icon)
  const [memory, setMemory] = useState<{ totalMb: number; autoMb: number } | null>(null)
  const [size, setSize] = useState<number | null>(null)
  const [saving, setSaving] = useState(false)
  const [problem, setProblem] = useState(false)

  useEffect(() => {
    void window.firefly.system.memory().then(setMemory)
    void window.firefly.instances.size(instance.id).then(setSize)
  }, [instance.id])

  const dirty = name.trim() !== instance.name || icon !== instance.icon

  const saveLooks = async (): Promise<void> => {
    if (!name.trim()) return
    setSaving(true)
    setProblem(false)
    const ok = await save({ name: name.trim(), icon }, 'Saved ✓')
    setProblem(!ok)
    setSaving(false)
  }

  return (
    <div className="settings__stack">
      <form
        className="settings__stack"
        onSubmit={(e) => {
          e.preventDefault()
          void saveLooks()
        }}
      >
        <label className="field">
          <span className="field__label">Name</span>
          <input
            className="field__input"
            value={name}
            maxLength={MAX_NAME_LENGTH}
            placeholder="Instance name"
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <IconPicker value={icon} onChange={setIcon} />
        {dirty && (
          <div className="settings__save">
            {problem && <span className="field__hint">Couldn’t save. Try again?</span>}
            <button
              type="submit"
              className="play-button play-button--small"
              disabled={saving || !name.trim()}
            >
              {saving ? 'Saving…' : 'Save changes'}
            </button>
          </div>
        )}
      </form>

      <dl className="info-grid">
        <Info label="Version" value={instance.version} />
        <Info
          label="Loader"
          value={
            instance.loader === 'fabric'
              ? `Fabric ${instance.loaderVersion ?? ''}`.trim()
              : 'Vanilla'
          }
        />
        <Info label="Playtime" value={formatPlaytime(instance.playtimeMs)} />
        <Info
          label="Last played"
          value={instance.lastPlayed ? formatDate(instance.lastPlayed) : 'Not yet'}
        />
        <Info label="Created" value={formatDate(instance.createdAt)} />
        <Info label="Size on disk" value={size === null ? 'Measuring…' : formatSize(size)} />
      </dl>

      {memory && <MemoryPicker instance={instance} memory={memory} save={save} />}
    </div>
  )
}

function MemoryPicker({
  instance,
  memory,
  save
}: {
  instance: Instance
  memory: { totalMb: number; autoMb: number }
  save: Save
}): React.JSX.Element {
  const range = memoryRange(memory.totalMb)
  const [custom, setCustom] = useState(instance.memoryMb !== undefined)
  const [value, setValue] = useState(instance.memoryMb ?? memory.autoMb)
  const tooMuch = custom && value > memory.totalMb / 2

  // Save a moment after the slider stops moving, rather than on every tiny nudge.
  useEffect(() => {
    const wanted = custom ? value : undefined
    if (wanted === instance.memoryMb) return
    const timer = setTimeout(() => {
      void save(
        { memoryMb: custom ? value : null },
        `RAM set to ${custom ? formatMemory(value) : 'Auto'}`
      )
    }, 500)
    return () => clearTimeout(timer)
  }, [custom, value, instance.memoryMb, save])

  return (
    <div className="field">
      <span className="field__label">RAM</span>
      <div className="field__toggles">
        <label className="check">
          <input type="checkbox" checked={!custom} onChange={(e) => setCustom(!e.target.checked)} />
          Auto ({formatMemory(memory.autoMb)})
        </label>
      </div>
      {custom && (
        <div className="ram">
          <input
            type="range"
            className="ram__slider"
            min={range.min}
            max={range.max}
            step={MEMORY_STEP_MB}
            value={Math.min(Math.max(value, range.min), range.max)}
            onChange={(e) => setValue(Number(e.target.value))}
            aria-label="RAM for this instance"
            aria-valuetext={formatMemory(value)}
          />
          <span className="ram__value">{formatMemory(value)}</span>
        </div>
      )}
      <p className="field__hint">
        Your PC has {formatMemory(Math.round(memory.totalMb / 512) * 512)}. Vanilla is happy with
        2–4 GB; big modpacks like more.
      </p>
      {tooMuch && (
        <p className="soft-note">
          🔥 That’s more than half your PC’s memory. Windows and other apps might get sluggish.
        </p>
      )}
    </div>
  )
}

function VersionTab({
  instance,
  locked,
  save
}: {
  instance: Instance
  locked: boolean
  save: Save
}): React.JSX.Element {
  const { versions, reload } = useVersions()
  const [picked, setPicked] = useState<GameVersion | null>(null)
  const [backup, setBackup] = useState<'idle' | 'working' | 'none' | 'failed' | string>('idle')
  const [saving, setSaving] = useState(false)
  const pick = useCallback((v: GameVersion) => setPicked(v), [])

  const current =
    versions.state === 'ready'
      ? versions.versions.find((v) => v.id === instance.version)
      : undefined
  const changed = !!picked && picked.id !== instance.version
  const goingBack = changed && !!current && !!picked && isDowngrade(current, picked)

  const backUp = async (): Promise<void> => {
    setBackup('working')
    try {
      const where = await window.firefly.instances.backupWorlds(instance.id)
      setBackup(where ?? 'none')
    } catch {
      setBackup('failed')
    }
  }

  const [failed, setFailed] = useState(false)
  const change = async (): Promise<void> => {
    if (!picked) return
    setSaving(true)
    setFailed(false)
    setFailed(!(await save({ version: picked.id }, `Switched to ${picked.id}`)))
    setSaving(false)
  }

  return (
    <div className="settings__stack">
      <p className="modal__text">
        Currently on <strong>{instance.version}</strong>
        {current && isBeforeExtras(current) ? ' (no Firefly extras on this version)' : ''}. Changing
        version downloads what’s needed next time you press Play.
      </p>

      <VersionPicker
        versions={versions}
        reload={reload}
        value={picked?.id ?? instance.version}
        onChange={pick}
        keep={instance.version}
      />

      {goingBack && (
        <div className="soft-note soft-note--warn">
          <p>
            ⚠️ <strong>Going back to an older version.</strong> Older versions can’t open worlds
            saved in newer ones, and they might get damaged. Back up your worlds first?
          </p>
          <div className="settings__save settings__save--left">
            <button
              type="button"
              className="soft-button"
              onClick={backUp}
              disabled={backup === 'working' || locked}
            >
              {backup === 'working' ? 'Backing up…' : 'Back up worlds'}
            </button>
            {backup === 'none' && <span className="field__hint">No worlds to back up yet.</span>}
            {backup === 'failed' && (
              <span className="field__hint">Backup didn’t work. Try again?</span>
            )}
            {backup.startsWith('backups') && (
              <span className="field__hint">Backed up to {backup} ✓</span>
            )}
          </div>
        </div>
      )}

      <LoaderSection instance={instance} locked={locked} current={current} save={save} />

      {locked && <p className="soft-note">Close the game before changing version.</p>}

      {failed && (
        <p className="soft-note soft-note--problem">
          {instance.loader === 'fabric'
            ? 'Couldn’t switch. Fabric might not support that version yet, or the internet’s down.'
            : 'Couldn’t switch version. Try again?'}
        </p>
      )}

      {changed && (
        <div className="settings__save">
          <button
            type="button"
            className="play-button play-button--small"
            onClick={change}
            disabled={saving || locked}
          >
            {saving ? 'Switching…' : `Switch to ${picked?.id}`}
          </button>
        </div>
      )}
    </div>
  )
}

function LoaderSection({
  instance,
  locked,
  current,
  save
}: {
  instance: Instance
  locked: boolean
  current?: GameVersion
  save: Save
}): React.JSX.Element {
  const [working, setWorking] = useState(false)
  const [problem, setProblem] = useState(false)
  const [latest, setLatest] = useState<string | null | 'checking'>('checking')

  // Look up the newest Fabric so the Update button only shows when there's something newer.
  useEffect(() => {
    if (instance.loader !== 'fabric') return
    setLatest('checking')
    void window.firefly.fabric.latest(instance.version).then(setLatest)
  }, [instance.loader, instance.version])

  const run = async (patch: InstancePatch, message: string): Promise<void> => {
    setWorking(true)
    setProblem(false)
    setProblem(!(await save(patch, message)))
    setWorking(false)
  }

  const newer =
    instance.loader === 'fabric' &&
    typeof latest === 'string' &&
    latest !== 'checking' &&
    latest !== instance.loaderVersion

  return (
    <div className="settings__stack">
      <LoaderPicker
        value={instance.loader}
        version={current}
        onChange={(loader) => {
          if (loader === instance.loader || working || locked) return
          void run(
            { loader },
            loader === 'fabric' ? 'Switched to Fabric 🧵' : 'Switched to Vanilla'
          )
        }}
      />
      {instance.loader === 'vanilla' && (
        <p className="field__hint">Heads up: mods only load on Fabric.</p>
      )}
      {instance.loader === 'fabric' && (
        <div className="soft-note">
          <p>
            Fabric <strong>{instance.loaderVersion ?? 'unknown'}</strong>
            {latest === 'checking' && ' · checking for updates…'}
            {latest === null && ' · couldn’t check for updates'}
            {typeof latest === 'string' && latest !== 'checking' && !newer && ' · up to date ✓'}
          </p>
          {newer && (
            <div className="settings__save settings__save--left">
              <button
                type="button"
                className="play-button play-button--small"
                disabled={working || locked}
                onClick={() => void run({ updateFabric: true }, `Fabric updated to ${latest}`)}
              >
                {working ? 'Updating…' : `Update Fabric to ${latest}`}
              </button>
            </div>
          )}
        </div>
      )}
      {problem && (
        <p className="soft-note soft-note--problem">
          Couldn’t reach Fabric just now. Check your internet and try again.
        </p>
      )}
    </div>
  )
}

function ComingSoon({
  instance,
  folder,
  text
}: {
  instance: Instance
  folder: 'mods' | 'resourcepacks' | 'screenshots'
  text: string
}): React.JSX.Element {
  return (
    <div className="settings__soon">
      <Lantern size={52} />
      <p className="settings__soon-title">Coming soon</p>
      <p className="modal__text">{text}</p>
      <button
        type="button"
        className="soft-button"
        onClick={() => window.firefly.instances.openSubfolder(instance.id, folder)}
      >
        Open folder
      </button>
    </div>
  )
}

function Info({ label, value }: { label: string; value: string }): React.JSX.Element {
  return (
    <div className="info-grid__item">
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  )
}

function formatDate(ms: number): string {
  return new Date(ms).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  })
}

function formatSize(bytes: number): string {
  const mb = bytes / 1024 / 1024
  if (mb < 1) return 'Under 1 MB'
  if (mb < 1024) return `${Math.round(mb)} MB`
  return `${(mb / 1024).toFixed(1)} GB`
}

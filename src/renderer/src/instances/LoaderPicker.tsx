import { supportsFabric, type GameVersion, type Loader } from '../../../shared/instances'

/** Vanilla or Fabric. Fabric is greyed out for versions older than 1.14 (where it doesn't exist). */
export function LoaderPicker({
  value,
  onChange,
  version
}: {
  value: Loader
  onChange: (loader: Loader) => void
  version?: GameVersion
}): React.JSX.Element {
  const fabricOk = !version || supportsFabric(version)
  return (
    <fieldset className="field">
      <legend className="field__label">Loader</legend>
      <div className="segmented">
        <button
          type="button"
          className="segmented__option"
          aria-pressed={value === 'vanilla'}
          onClick={() => onChange('vanilla')}
        >
          Vanilla
        </button>
        <button
          type="button"
          className="segmented__option"
          aria-pressed={value === 'fabric'}
          disabled={!fabricOk}
          onClick={() => onChange('fabric')}
        >
          Fabric
        </button>
      </div>
      {!fabricOk && <p className="field__hint">Fabric starts at Minecraft 1.14.</p>}
      {fabricOk && value === 'fabric' && (
        <p className="field__hint">
          🧵 Firefly adds the newest stable Fabric and Fabric API for you. Drop other mods in the
          mods folder.
        </p>
      )}
    </fieldset>
  )
}

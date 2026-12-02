import type { AddModsResult } from '../../../shared/mods'

/** A friendly summary after adding mods: what went in, what was already there, what didn't work. */
export function AddResult({ result }: { result: AddModsResult }): React.JSX.Element {
  return (
    <div className="add-result">
      {result.added.length > 0 && (
        <p>
          ✅ Added <strong>{result.added.join(', ')}</strong>
        </p>
      )}
      {result.alreadyHad.length > 0 && <p>👌 Already had {result.alreadyHad.join(', ')}</p>}
      {result.failed.map((f) => (
        <p key={f.title} className="add-result__failed">
          ⚠️ {f.title}: {f.reason}
        </p>
      ))}
    </div>
  )
}

import { useCallback, useEffect, useState } from 'react'
import type { FriendlyAuthError } from '../../../shared/accounts'
import type { LibrarySkin, SkinProfile, SkinsResult, SkinVariant } from '../../../shared/skins'
import { SKIN_PROBLEMS } from '../../../shared/skins'
import { guessVariant, readDroppedSkin } from './pixelPreviews'

/** A skin being tried on in the 3D preview, not sent to Mojang until you press Apply. */
export interface PendingSkin {
  image: string
  variant: SkinVariant
  name: string
  libraryId?: string
}

export type Busy = 'skin' | 'reset' | 'cape' | null

export interface Problem {
  error: FriendlyAuthError
  signIn?: boolean
}

/** Everything the Skins page needs: what you're wearing, the library, and the actions. */
export function useSkins(activeId: string | null | undefined): {
  look: SkinProfile | null
  loading: boolean
  /** Couldn't load your look at all */
  loadProblem: Problem | null
  /** Something you tried didn't work (shown as a note, the page stays usable) */
  notice: Problem | null
  clearNotice: () => void
  library: LibrarySkin[]
  pending: PendingSkin | null
  busy: Busy
  waveKey: number
  reload: () => void
  pickFile: () => Promise<void>
  dropFile: (file: File) => Promise<void>
  tryOn: (skin: LibrarySkin) => void
  setVariant: (variant: SkinVariant) => void
  cancel: () => void
  apply: () => Promise<void>
  reset: () => Promise<void>
  setCape: (capeId: string | null) => Promise<void>
  removeFromLibrary: (id: string) => Promise<void>
} {
  const [look, setLook] = useState<SkinProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadProblem, setLoadProblem] = useState<Problem | null>(null)
  const [notice, setNotice] = useState<Problem | null>(null)
  const [library, setLibrary] = useState<LibrarySkin[]>([])
  const [pending, setPending] = useState<PendingSkin | null>(null)
  const [busy, setBusy] = useState<Busy>(null)
  const [waveKey, setWaveKey] = useState(0)

  const refreshLibrary = useCallback(async () => {
    setLibrary(await window.firefly.skins.library())
  }, [])

  const load = useCallback(async () => {
    setLoading(true)
    setLoadProblem(null)
    try {
      const result = await window.firefly.skins.look()
      if (result.ok) setLook(result.profile)
      else setLoadProblem({ error: result.error, signIn: result.signIn })
    } catch {
      setLoadProblem({ error: SKIN_PROBLEMS.offline })
    } finally {
      setLoading(false)
      void refreshLibrary()
    }
  }, [refreshLibrary])

  // Load when the page opens, and again whenever you switch accounts.
  useEffect(() => {
    setPending(null)
    setNotice(null)
    if (!activeId) {
      setLook(null)
      setLoading(false)
      void refreshLibrary()
      return
    }
    void load()
  }, [activeId, load, refreshLibrary])

  /** Runs a change, keeps the page in step, and turns problems into a friendly note. */
  const change = useCallback(
    async (kind: Busy, action: () => Promise<SkinsResult>): Promise<boolean> => {
      setBusy(kind)
      setNotice(null)
      try {
        const result = await action()
        if (!result.ok) {
          setNotice({ error: result.error, signIn: result.signIn })
          return false
        }
        setLook(result.profile)
        void refreshLibrary()
        return true
      } catch {
        setNotice({ error: SKIN_PROBLEMS.offline })
        return false
      } finally {
        setBusy(null)
      }
    },
    [refreshLibrary]
  )

  const pickFile = useCallback(async () => {
    const picked = await window.firefly.skins.pick()
    if (picked.ok) {
      setNotice(null)
      setPending({
        image: picked.image,
        name: picked.name,
        variant: await guessVariant(picked.image)
      })
    } else if ('error' in picked) {
      setNotice({ error: picked.error })
    }
  }, [])

  const dropFile = useCallback(async (file: File) => {
    const image = await readDroppedSkin(file)
    if (!image) {
      setNotice({ error: SKIN_PROBLEMS.notASkin })
      return
    }
    setNotice(null)
    setPending({ image, name: file.name, variant: await guessVariant(image) })
  }, [])

  const tryOn = useCallback(
    (skin: LibrarySkin) => {
      setNotice(null)
      const wearing = skin.id === look?.wornLibraryId && skin.variant === look?.variant
      setPending(
        wearing
          ? null
          : { image: skin.image, variant: skin.variant, name: skin.name, libraryId: skin.id }
      )
    },
    [look]
  )

  // Switching arms on the skin you're already wearing re-uploads it with the new arms.
  const setVariant = useCallback(
    (variant: SkinVariant) => {
      const base: PendingSkin | null =
        pending ??
        (look?.skin
          ? {
              image: look.skin,
              variant: look.variant,
              name: library.find((s) => s.id === look.wornLibraryId)?.name ?? 'My skin',
              libraryId: look.wornLibraryId
            }
          : null)
      if (!base) return
      const backToWorn = base.image === look?.skin && variant === look?.variant
      setPending(backToWorn ? null : { ...base, variant })
    },
    [pending, look, library]
  )

  const apply = useCallback(async () => {
    if (!pending) return
    const { image, variant, name } = pending
    const ok = await change('skin', () => window.firefly.skins.apply({ image, variant, name }))
    if (ok) {
      setPending(null)
      setWaveKey((k) => k + 1)
    }
  }, [pending, change])

  const reset = useCallback(async () => {
    const ok = await change('reset', () => window.firefly.skins.reset())
    if (ok) setPending(null)
  }, [change])

  const setCape = useCallback(
    async (capeId: string | null) => {
      await change('cape', () => window.firefly.skins.setCape(capeId))
    },
    [change]
  )

  const removeFromLibrary = useCallback(async (id: string) => {
    setLibrary(await window.firefly.skins.removeFromLibrary(id))
    setPending((p) => (p?.libraryId === id ? null : p))
  }, [])

  return {
    look,
    loading,
    loadProblem,
    notice,
    clearNotice: () => setNotice(null),
    library,
    pending,
    busy,
    waveKey,
    reload: () => void load(),
    pickFile,
    dropFile,
    tryOn,
    setVariant,
    cancel: () => setPending(null),
    apply,
    reset,
    setCape,
    removeFromLibrary
  }
}

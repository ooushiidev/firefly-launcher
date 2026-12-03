import { useEffect, useRef, useState } from 'react'
import { AuthProblem } from './AuthProblem'
import { SkinFace } from './SkinFace'
import { useAccounts } from './useAccounts'

/**
 * Bottom of the sidebar: who you're playing as. Not signed in → click to sign in.
 * Signed in → a little menu to switch accounts, add another, or sign out.
 */
export function AccountButton(): React.JSX.Element {
  const { state, signingIn, problem, clearProblem, signIn } = useAccounts()
  const [open, setOpen] = useState(false)
  const [confirmOut, setConfirmOut] = useState(false)
  const box = useRef<HTMLDivElement>(null)

  const accounts = state?.accounts ?? []
  const active = accounts.find((a) => a.id === state?.activeId)

  // Close the menu when clicking elsewhere or pressing Escape.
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

  useEffect(() => {
    if (!open) setConfirmOut(false)
  }, [open])

  const addAccount = async (): Promise<void> => {
    setOpen(false)
    await signIn()
  }

  return (
    <div className="account-wrap" ref={box}>
      <button
        type="button"
        className={`account${active ? '' : ' account--out'}`}
        onClick={() => (active ? setOpen((v) => !v) : void signIn())}
        aria-haspopup={active ? 'menu' : undefined}
        aria-expanded={active ? open : undefined}
        disabled={signingIn}
      >
        <SkinFace skinUrl={active?.skinUrl} />
        <span className="account__text">
          <span className="account__name">
            {signingIn ? 'Signing in…' : (active?.name ?? 'Sign in')}
          </span>
          <span className="account__status">{active ? 'Signed in' : 'to play'}</span>
        </span>
      </button>

      {open && active && (
        <div className="account-menu" role="menu">
          <p className="account-menu__label">Accounts</p>
          {accounts.map((account) => (
            <button
              key={account.id}
              type="button"
              role="menuitemradio"
              aria-checked={account.id === active.id}
              className="account-menu__row"
              onClick={() => {
                void window.firefly.accounts.switchTo(account.id)
                setOpen(false)
              }}
            >
              <SkinFace skinUrl={account.skinUrl} size={24} />
              <span className="account-menu__name">{account.name}</span>
              {account.id === active.id && <span className="account-menu__tick">✓</span>}
            </button>
          ))}
          <div className="account-menu__divider" />
          <button type="button" role="menuitem" className="account-menu__row" onClick={addAccount}>
            <span className="account-menu__plus">+</span>
            <span className="account-menu__name">Add account</span>
          </button>
          {confirmOut ? (
            <div className="account-menu__confirm">
              <span>Sign out {active.name}?</span>
              <button type="button" className="soft-button" onClick={() => setConfirmOut(false)}>
                No
              </button>
              <button
                type="button"
                className="danger-button danger-button--small"
                onClick={() => {
                  void window.firefly.accounts.signOut(active.id)
                  setOpen(false)
                }}
              >
                Sign out
              </button>
            </div>
          ) : (
            <button
              type="button"
              role="menuitem"
              className="account-menu__row account-menu__out"
              onClick={() => setConfirmOut(true)}
            >
              <span className="account-menu__plus">↩</span>
              <span className="account-menu__name">Sign out</span>
            </button>
          )}
        </div>
      )}

      {problem && (
        <AuthProblem
          problem={problem}
          onClose={clearProblem}
          onRetry={() => {
            clearProblem()
            void signIn()
          }}
        />
      )}
    </div>
  )
}

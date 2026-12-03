import { useCallback, useEffect, useState } from 'react'
import type { AccountsState, FriendlyAuthError } from '../../../shared/accounts'

/** Signed-in accounts plus a sign-in helper that remembers what went wrong (if anything). */
export function useAccounts(): {
  state: AccountsState | null
  signingIn: boolean
  problem: FriendlyAuthError | null
  clearProblem: () => void
  signIn: () => Promise<boolean>
} {
  const [state, setState] = useState<AccountsState | null>(null)
  const [signingIn, setSigningIn] = useState(false)
  const [problem, setProblem] = useState<FriendlyAuthError | null>(null)

  useEffect(() => {
    void window.firefly.accounts.get().then(setState)
    return window.firefly.accounts.onChange(setState)
  }, [])

  const signIn = useCallback(async () => {
    setSigningIn(true)
    setProblem(null)
    try {
      const result = await window.firefly.accounts.signIn()
      if (!result.ok && result.error) setProblem(result.error)
      return result.ok
    } catch {
      setProblem({
        title: 'Sign-in didn’t work',
        message: 'Something unexpected happened. Try again?'
      })
      return false
    } finally {
      setSigningIn(false)
    }
  }, [])

  return { state, signingIn, problem, clearProblem: () => setProblem(null), signIn }
}

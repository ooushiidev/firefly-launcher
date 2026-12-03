import { createHash, randomBytes } from 'crypto'
import type { FriendlyAuthError } from '../../shared/accounts'

// The pure bits of signing in (no network), so they're easy to test.

/** Firefly's Azure app (Microsoft Entra). Not a secret: it just says "this is Firefly". */
export const CLIENT_ID = '59f7b825-fb2e-4717-bbb5-2d4ad6ab897e'
export const REDIRECT_URI = 'http://localhost'
export const SCOPE = 'XboxLive.signin offline_access'
export const AUTHORITY = 'https://login.microsoftonline.com/consumers/oauth2/v2.0'

const base64url = (bytes: Buffer): string => bytes.toString('base64url')

/** PKCE: a one-time secret so only Firefly can swap the login code for tokens. */
export function createPkce(): { verifier: string; challenge: string; state: string } {
  const verifier = base64url(randomBytes(32))
  const challenge = base64url(createHash('sha256').update(verifier).digest())
  return { verifier, challenge, state: base64url(randomBytes(16)) }
}

export function authorizeUrl(challenge: string, state: string): string {
  const params = new URLSearchParams({
    client_id: CLIENT_ID,
    response_type: 'code',
    redirect_uri: REDIRECT_URI,
    scope: SCOPE,
    code_challenge: challenge,
    code_challenge_method: 'S256',
    state,
    // Always show the account picker, so adding a second account doesn't reuse the first.
    prompt: 'select_account'
  })
  return `${AUTHORITY}/authorize?${params}`
}

export type RedirectOutcome =
  | { kind: 'code'; code: string }
  | { kind: 'cancelled' }
  | { kind: 'error'; message: string }
  | { kind: 'not-ours' }

/** Reads where Microsoft sent the login window back to (http://localhost?code=…). */
export function readRedirect(url: string, expectedState: string): RedirectOutcome {
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    return { kind: 'not-ours' }
  }
  if (parsed.origin !== new URL(REDIRECT_URI).origin) return { kind: 'not-ours' }
  const params = parsed.searchParams
  if (params.get('state') !== expectedState)
    return { kind: 'error', message: 'Login state mismatch' }
  const error = params.get('error')
  if (error === 'access_denied') return { kind: 'cancelled' }
  if (error) return { kind: 'error', message: params.get('error_description') ?? error }
  const code = params.get('code')
  return code ? { kind: 'code', code } : { kind: 'error', message: 'No login code came back' }
}

/** Xbox's "XErr" numbers, in plain words. */
export function xboxError(xerr: number | undefined): FriendlyAuthError {
  switch (xerr) {
    case 2148916233:
      return {
        title: 'This account needs an Xbox profile',
        message:
          'Minecraft uses Xbox profiles. Make one (it’s free and quick), then sign in again.',
        helpUrl: 'https://www.xbox.com/live'
      }
    case 2148916235:
      return {
        title: 'Xbox isn’t available in your region',
        message: 'Xbox Live isn’t available in this account’s country, so Minecraft can’t sign in.'
      }
    case 2148916236:
    case 2148916237:
      return {
        title: 'This account needs age verification',
        message: 'Finish the age check on xbox.com, then sign in again.',
        helpUrl: 'https://www.xbox.com'
      }
    case 2148916238:
      return {
        title: 'A parent needs to say yes',
        message:
          'This is a child account. An adult needs to add it to a Microsoft family and allow multiplayer and Xbox access.',
        helpUrl: 'https://account.microsoft.com/family'
      }
    default:
      return {
        title: 'Xbox sign-in didn’t work',
        message: 'Something went wrong talking to Xbox. Try again in a moment.'
      }
  }
}

export const NO_MINECRAFT: FriendlyAuthError = {
  title: 'No Minecraft on this account',
  message:
    'This Microsoft account doesn’t own Minecraft: Java Edition (or hasn’t picked a player name yet). Try another account, or set up your profile at minecraft.net.',
  helpUrl: 'https://www.minecraft.net/en-us/msaprofile/mygames/editprofile'
}

export const NETWORK: FriendlyAuthError = {
  title: 'Couldn’t reach Microsoft',
  message: 'Check your internet and try again.'
}

/** True if a token saved with this expiry time still has at least 10 minutes left. */
export function stillFresh(expiresAt: number | undefined, now = Date.now()): boolean {
  return typeof expiresAt === 'number' && expiresAt - now > 10 * 60 * 1000
}

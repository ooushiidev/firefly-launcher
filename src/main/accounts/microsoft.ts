import { net } from 'electron'
import { safeSkinUrl, type FriendlyAuthError } from '../../shared/accounts'
import {
  AUTHORITY,
  CLIENT_ID,
  NETWORK,
  NO_MINECRAFT,
  REDIRECT_URI,
  SCOPE,
  xboxError
} from './oauth'

// Microsoft login → Xbox Live → XSTS → Minecraft. Every step talks only to Microsoft / Mojang.

/** A sign-in problem with a friendly explanation attached. */
export class AuthError extends Error {
  constructor(
    readonly friendly: FriendlyAuthError,
    /** True if the saved login is no longer valid and you need to sign in again */
    readonly needsSignIn = false
  ) {
    super(friendly.title)
  }
}

async function post(
  url: string,
  body: Record<string, unknown> | URLSearchParams
): Promise<Response> {
  const form = body instanceof URLSearchParams
  try {
    return await net.fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': form ? 'application/x-www-form-urlencoded' : 'application/json',
        Accept: 'application/json'
      },
      body: form ? body.toString() : JSON.stringify(body)
    })
  } catch {
    throw new AuthError(NETWORK)
  }
}

export interface MicrosoftTokens {
  accessToken: string
  refreshToken: string
}

async function tokenRequest(params: Record<string, string>): Promise<MicrosoftTokens> {
  const response = await post(
    `${AUTHORITY}/token`,
    new URLSearchParams({ client_id: CLIENT_ID, scope: SCOPE, ...params })
  )
  const data = (await response.json().catch(() => ({}))) as Record<string, unknown>
  if (
    !response.ok ||
    typeof data.access_token !== 'string' ||
    typeof data.refresh_token !== 'string'
  ) {
    const expired = data.error === 'invalid_grant'
    throw new AuthError(
      expired
        ? { title: 'Please sign in again', message: 'Your saved Microsoft login has expired.' }
        : { title: 'Microsoft sign-in didn’t work', message: 'Try again in a moment.' },
      expired
    )
  }
  return { accessToken: data.access_token, refreshToken: data.refresh_token }
}

/** Swaps the one-time login code for tokens (PKCE proves it's Firefly asking). */
export function exchangeCode(code: string, verifier: string): Promise<MicrosoftTokens> {
  return tokenRequest({
    grant_type: 'authorization_code',
    code,
    redirect_uri: REDIRECT_URI,
    code_verifier: verifier
  })
}

/** Gets fresh tokens from a saved refresh token (no window needed). */
export function refreshMicrosoft(refreshToken: string): Promise<MicrosoftTokens> {
  return tokenRequest({ grant_type: 'refresh_token', refresh_token: refreshToken })
}

export interface MinecraftLogin {
  accessToken: string
  expiresAt: number
  profile: { id: string; name: string; skinUrl?: string }
}

/** Microsoft token → Xbox → XSTS → Minecraft token + the player's profile. */
export async function minecraftLogin(microsoftAccessToken: string): Promise<MinecraftLogin> {
  // 1. Xbox Live
  const xbl = await post('https://user.auth.xboxlive.com/user/authenticate', {
    Properties: {
      AuthMethod: 'RPS',
      SiteName: 'user.auth.xboxlive.com',
      RpsTicket: `d=${microsoftAccessToken}`
    },
    RelyingParty: 'http://auth.xboxlive.com',
    TokenType: 'JWT'
  })
  const xblData = (await xbl.json().catch(() => ({}))) as {
    Token?: string
    DisplayClaims?: { xui?: { uhs?: string }[] }
  }
  const userHash = xblData.DisplayClaims?.xui?.[0]?.uhs
  if (!xbl.ok || !xblData.Token || !userHash) throw new AuthError(xboxError(undefined))

  // 2. XSTS (permission to use Minecraft's services)
  const xsts = await post('https://xsts.auth.xboxlive.com/xsts/authorize', {
    Properties: { SandboxId: 'RETAIL', UserTokens: [xblData.Token] },
    RelyingParty: 'rp://api.minecraftservices.com/',
    TokenType: 'JWT'
  })
  const xstsData = (await xsts.json().catch(() => ({}))) as { Token?: string; XErr?: number }
  if (!xsts.ok || !xstsData.Token) throw new AuthError(xboxError(xstsData.XErr))

  // 3. Minecraft
  const mc = await post('https://api.minecraftservices.com/authentication/login_with_xbox', {
    identityToken: `XBL3.0 x=${userHash};${xstsData.Token}`
  })
  const mcData = (await mc.json().catch(() => ({}))) as {
    access_token?: string
    expires_in?: number
  }
  if (!mc.ok || !mcData.access_token) {
    throw new AuthError({
      title: 'Minecraft sign-in didn’t work',
      message:
        mc.status === 403
          ? 'Mojang hasn’t switched Firefly on yet. Give it a little while and try again.'
          : 'Try again in a moment.'
    })
  }

  // 4. Profile (name, id, skin). No profile means the account doesn't own Java Edition.
  let profileResponse: Response
  try {
    profileResponse = await net.fetch('https://api.minecraftservices.com/minecraft/profile', {
      headers: { Authorization: `Bearer ${mcData.access_token}` }
    })
  } catch {
    throw new AuthError(NETWORK)
  }
  if (profileResponse.status === 404) throw new AuthError(NO_MINECRAFT)
  const profile = (await profileResponse.json().catch(() => ({}))) as {
    id?: string
    name?: string
    skins?: { state?: string; url?: string }[]
  }
  if (!profileResponse.ok || typeof profile.id !== 'string' || typeof profile.name !== 'string') {
    throw new AuthError(NO_MINECRAFT)
  }
  const skin = profile.skins?.find((s) => s.state === 'ACTIVE') ?? profile.skins?.[0]
  return {
    accessToken: mcData.access_token,
    expiresAt: Date.now() + (mcData.expires_in ?? 86_400) * 1000,
    profile: {
      id: profile.id.replace(/-/g, '').toLowerCase(),
      name: profile.name.slice(0, 32),
      skinUrl: safeSkinUrl(skin?.url)
    }
  }
}

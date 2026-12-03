// Microsoft / Minecraft accounts. Shared between the back end (which signs in) and the screens.

export interface AccountSummary {
  /** Minecraft player id (no dashes) */
  id: string
  name: string
  /** The player's skin from Mojang's texture server, for drawing their face */
  skinUrl?: string
}

export interface AccountsState {
  accounts: AccountSummary[]
  activeId: string | null
}

export interface FriendlyAuthError {
  title: string
  message: string
  /** A page that helps fix it (e.g. making an Xbox profile) */
  helpUrl?: string
}

export type SignInResult =
  | { ok: true; account: AccountSummary }
  | { ok: false; cancelled?: boolean; error?: FriendlyAuthError }

/** Only ever load skins from Mojang's own texture server. */
export function safeSkinUrl(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined
  try {
    const url = new URL(value.replace(/^http:\/\//, 'https://'))
    return url.hostname === 'textures.minecraft.net' ? url.href : undefined
  } catch {
    return undefined
  }
}

export function isAccountId(value: unknown): value is string {
  return typeof value === 'string' && /^[0-9a-f]{32}$/.test(value)
}

// Skins & capes: your official Minecraft look, changed through Mojang (everyone sees it).
// Shared between the back end (which talks to Mojang) and the Skins screen.

import type { FriendlyAuthError } from './accounts'

/** Classic = 4-pixel arms (Steve), slim = 3-pixel arms (Alex). */
export type SkinVariant = 'classic' | 'slim'

export interface OwnedCape {
  id: string
  /** Mojang's name for it, e.g. "Migrator" */
  name: string
  /** Mojang's texture id (matches the Wardrobe's cape list) */
  key?: string
  /** The cape texture as a data URL (fetched by Firefly from Mojang's texture server) */
  image: string
  active: boolean
}

/** What you're wearing right now, plus the capes your account owns. */
export interface SkinProfile {
  name: string
  /** Your skin as a data URL (null if Mojang didn't send one) */
  skin: string | null
  variant: SkinVariant
  capes: OwnedCape[]
  /** The library entry that matches the skin you're wearing, if any */
  wornLibraryId?: string
}

/** A skin saved in Firefly's skin library, so you can swap back in one click. */
export interface LibrarySkin {
  id: string
  name: string
  variant: SkinVariant
  /** Data URL */
  image: string
  addedAt: number
}

export type SkinsResult =
  { ok: true; profile: SkinProfile } | { ok: false; error: FriendlyAuthError; signIn?: boolean }

export type PickSkinResult =
  | { ok: true; image: string; name: string }
  | { ok: false; error: FriendlyAuthError }
  | { ok: false; cancelled: true }

export interface ApplySkin {
  /** data:image/png;base64,… */
  image: string
  variant: SkinVariant
  name?: string
}

/** Skins are tiny (a few KB); anything bigger than this isn't a skin. */
export const MAX_SKIN_BYTES = 256 * 1024
export const MAX_LIBRARY_SKINS = 100

export const isSkinVariant = (value: unknown): value is SkinVariant =>
  value === 'classic' || value === 'slim'

/** Mojang cape ids are UUIDs. */
export const isCapeId = (value: unknown): value is string =>
  typeof value === 'string' &&
  /^[0-9a-f]{8}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{12}$/i.test(value)

/** Library ids are the skin file's SHA-1, so the same skin is never saved twice. */
export const isLibraryId = (value: unknown): value is string =>
  typeof value === 'string' && /^[0-9a-f]{40}$/.test(value)

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]

/** Reads a PNG's width and height from its header, or null if it isn't a PNG. */
export function pngSize(bytes: Uint8Array): { width: number; height: number } | null {
  if (bytes.length < 24) return null
  if (!PNG_SIGNATURE.every((b, i) => bytes[i] === b)) return null
  // The first chunk must be IHDR, which starts with width and height (big-endian).
  const ihdr = String.fromCharCode(bytes[12], bytes[13], bytes[14], bytes[15])
  if (ihdr !== 'IHDR') return null
  const read = (at: number): number =>
    ((bytes[at] << 24) | (bytes[at + 1] << 16) | (bytes[at + 2] << 8) | bytes[at + 3]) >>> 0
  return { width: read(16), height: read(20) }
}

/** Minecraft skins are 64×64 (modern) or 64×32 (old style). */
export function isSkinPng(bytes: Uint8Array): boolean {
  if (bytes.length > MAX_SKIN_BYTES) return false
  const size = pngSize(bytes)
  return !!size && size.width === 64 && (size.height === 64 || size.height === 32)
}

/** A tidy name for the library from a file name: no extension, no odd characters, not too long. */
export function cleanSkinName(value: unknown): string {
  if (typeof value !== 'string') return 'Skin'
  const name = value
    .replace(/\.png$/i, '')
    .replace(/[^\p{L}\p{N} _\-'().]/gu, ' ')
    .replace(/[_\s]+/g, ' ')
    .trim()
    .slice(0, 32)
  return name || 'Skin'
}

export const SKIN_PROBLEMS = {
  notASkin: {
    title: 'That isn’t a Minecraft skin',
    message: 'Pick a 64×64 (or old-style 64×32) skin PNG, like the ones from NameMC or Skindex.'
  },
  slowDown: {
    title: 'Mojang says slow down',
    message: 'You can only change your look a few times a minute. Give it a moment and try again.'
  },
  rejected: {
    title: 'Mojang didn’t accept that',
    message: 'Mojang turned that change down. Try again in a moment, or try a different skin.'
  },
  offline: {
    title: 'Can’t reach Mojang',
    message: 'Changing your skin needs the internet. Check your connection and try again.'
  }
} satisfies Record<string, FriendlyAuthError>

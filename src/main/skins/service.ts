import { randomBytes } from 'crypto'
import { net } from 'electron'
import { safeSkinUrl, type FriendlyAuthError } from '../../shared/accounts'
import {
  cleanSkinName,
  isSkinPng,
  MAX_SKIN_BYTES,
  pngSize,
  SKIN_PROBLEMS,
  type ApplySkin,
  type OwnedCape,
  type SkinProfile,
  type SkinsResult,
  type SkinVariant
} from '../../shared/skins'
import { AuthError } from '../accounts/microsoft'
import { freshToken } from '../accounts/service'
import { updateSkinUrl } from '../accounts/store'
import { addToLibrary, dataUrl, findInLibrary } from './library'

// Your official look, through Mojang's API. Changes show for everyone, in-game and on servers.
// Only ever talks to api.minecraftservices.com (with your token) and textures.minecraft.net.

const API = 'https://api.minecraftservices.com/minecraft/profile'

class SkinsProblem extends Error {
  constructor(
    readonly friendly: FriendlyAuthError,
    readonly signIn = false
  ) {
    super(friendly.title)
  }
}

interface RawProfile {
  name?: string
  skins?: { state?: string; url?: string; variant?: string }[]
  capes?: { id?: string; state?: string; url?: string; alias?: string }[]
}

type Body = { json: unknown } | { multipart: Buffer; boundary: string }

/** One call to Mojang. A rejected saved token gets one quiet refresh and retry. */
async function mojang(method: string, path = '', body?: Body, retry = true): Promise<RawProfile> {
  let token: { id: string; accessToken: string }
  try {
    token = await freshToken(!retry)
  } catch (error) {
    if (error instanceof AuthError) throw new SkinsProblem(error.friendly, error.needsSignIn)
    throw new SkinsProblem(SKIN_PROBLEMS.offline)
  }

  const headers: Record<string, string> = {
    Authorization: `Bearer ${token.accessToken}`,
    Accept: 'application/json'
  }
  let payload: string | Uint8Array<ArrayBuffer> | undefined
  if (body && 'json' in body) {
    headers['Content-Type'] = 'application/json'
    payload = JSON.stringify(body.json)
  } else if (body) {
    headers['Content-Type'] = `multipart/form-data; boundary=${body.boundary}`
    payload = new Uint8Array(body.multipart)
  }

  let response: Response
  try {
    response = await net.fetch(`${API}${path}`, { method, headers, body: payload })
  } catch {
    throw new SkinsProblem(SKIN_PROBLEMS.offline)
  }
  if (response.status === 401 && retry) return mojang(method, path, body, false)
  if (response.status === 429) throw new SkinsProblem(SKIN_PROBLEMS.slowDown)
  if (response.status === 401) {
    throw new SkinsProblem(
      { title: 'Please sign in again', message: 'Mojang didn’t accept your saved login.' },
      true
    )
  }
  if (!response.ok) throw new SkinsProblem(SKIN_PROBLEMS.rejected)

  const data = (await response.json().catch(() => null)) as RawProfile | null
  // Changes normally answer with your updated profile; if not, just ask for it.
  if (!data || !Array.isArray(data.skins)) return method === 'GET' ? {} : mojang('GET')
  return data
}

// Textures never change at the same address, so they're kept for the session.
const textures = new Map<string, Buffer>()

/** A texture from Mojang's texture server (checked, cached for the session), or null. */
export async function texture(url: unknown): Promise<Buffer | null> {
  const safe = safeSkinUrl(url)
  if (!safe) return null
  const cached = textures.get(safe)
  if (cached) return cached
  try {
    const response = await net.fetch(safe)
    if (!response.ok) return null
    const bytes = Buffer.from(await response.arrayBuffer())
    if (bytes.length > MAX_SKIN_BYTES || !pngSize(bytes)) return null
    textures.set(safe, bytes)
    return bytes
  } catch {
    return null
  }
}

/** The texture id at the end of a textures.minecraft.net address. */
export const textureKey = (url: unknown): string | undefined =>
  safeSkinUrl(url)
    ?.split('/')
    .pop()
    ?.match(/^[0-9a-f]{20,80}$/)?.[0]

const variantOf = (value: unknown): SkinVariant =>
  typeof value === 'string' && value.toLowerCase() === 'slim' ? 'slim' : 'classic'

async function toProfile(
  raw: RawProfile,
  accountId: string,
  remember: { name: string; auto: boolean } | null
): Promise<SkinProfile> {
  const worn = activeSkin(raw)
  const variant = variantOf(worn?.variant)
  const skinBytes = await texture(worn?.url)
  const key = textureKey(worn?.url)

  // Keep the sidebar face in step, and save what you're wearing to the library.
  await updateSkinUrl(accountId, safeSkinUrl(worn?.url))
  if (skinBytes && remember) {
    await addToLibrary(skinBytes, { ...remember, variant, textureKey: key })
  }

  const capes = (
    await Promise.all(
      (raw.capes ?? []).map(async (cape): Promise<OwnedCape | null> => {
        const bytes = await texture(cape.url)
        if (!bytes || typeof cape.id !== 'string') return null
        return {
          id: cape.id,
          key: textureKey(cape.url),
          name: typeof cape.alias === 'string' ? cape.alias.slice(0, 40) : 'Cape',
          image: dataUrl(bytes),
          active: cape.state === 'ACTIVE'
        }
      })
    )
  ).filter((c): c is OwnedCape => !!c)

  return {
    name: typeof raw.name === 'string' ? raw.name.slice(0, 32) : '',
    skin: skinBytes ? dataUrl(skinBytes) : null,
    variant,
    capes,
    wornLibraryId: skinBytes ? await findInLibrary(skinBytes, key) : undefined
  }
}

const activeSkin = (raw: RawProfile): NonNullable<RawProfile['skins']>[number] | undefined =>
  raw.skins?.find((s) => s.state === 'ACTIVE') ?? raw.skins?.[0]

async function run(
  action: () => Promise<RawProfile>,
  remember: { name: string; auto: boolean } | null,
  after?: (raw: RawProfile) => Promise<void>
): Promise<SkinsResult> {
  try {
    const raw = await action()
    await after?.(raw)
    const { id } = await freshToken()
    return { ok: true, profile: await toProfile(raw, id, remember) }
  } catch (error) {
    if (error instanceof SkinsProblem) {
      return { ok: false, error: error.friendly, signIn: error.signIn || undefined }
    }
    return {
      ok: false,
      error: { title: 'That didn’t work', message: 'Something unexpected happened. Try again?' }
    }
  }
}

const today = (): string =>
  new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })

/** What you're wearing + the capes you own. The skin you're wearing is saved to the library. */
export function getLook(): Promise<SkinsResult> {
  return run(() => mojang('GET'), { name: `My skin (${today()})`, auto: true })
}

/** Turns a data URL from the screen back into a checked skin PNG. */
export function skinBytesFrom(image: unknown): Buffer | null {
  if (typeof image !== 'string' || !image.startsWith('data:image/png;base64,')) return null
  if (image.length > MAX_SKIN_BYTES * 1.4) return null
  const bytes = Buffer.from(image.slice('data:image/png;base64,'.length), 'base64')
  return isSkinPng(bytes) ? bytes : null
}

/** Uploads a skin to Mojang (and saves it to the library). */
export async function applySkin(input: ApplySkin): Promise<SkinsResult> {
  const bytes = skinBytesFrom(input.image)
  if (!bytes) return { ok: false, error: SKIN_PROBLEMS.notASkin }
  const boundary = `----FireflySkin${randomBytes(12).toString('hex')}`
  const multipart = Buffer.concat([
    Buffer.from(
      `--${boundary}\r\nContent-Disposition: form-data; name="variant"\r\n\r\n${input.variant}\r\n` +
        `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="skin.png"\r\n` +
        'Content-Type: image/png\r\n\r\n'
    ),
    bytes,
    Buffer.from(`\r\n--${boundary}--\r\n`)
  ])
  // Saved under both the file you picked and Mojang's copy, so it's recognised either way.
  return run(
    () => mojang('POST', '/skins', { multipart, boundary }),
    null,
    (raw) =>
      addToLibrary(bytes, {
        name: cleanSkinName(input.name),
        variant: input.variant,
        textureKey: textureKey(activeSkin(raw)?.url)
      })
  )
}

/** Back to a default skin (Mojang picks Steve, Alex or one of the others). */
export function resetSkin(): Promise<SkinsResult> {
  return run(() => mojang('DELETE', '/skins/active'), null)
}

/** Wear one of your capes, or none. */
export function setCape(capeId: string | null): Promise<SkinsResult> {
  return run(
    () =>
      capeId
        ? mojang('PUT', '/capes/active', { json: { capeId } })
        : mojang('DELETE', '/capes/active'),
    null
  )
}

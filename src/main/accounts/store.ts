import { safeStorage } from 'electron'
import { mkdir, readFile, rename, writeFile } from 'fs/promises'
import { join } from 'path'
import {
  isAccountId,
  safeSkinUrl,
  type AccountsState,
  type AccountSummary
} from '../../shared/accounts'
import { fireflyPaths } from '../game/paths'

// accounts.json: who's signed in. Tokens are encrypted by Windows (only this PC user can read them)
// and are never written to logs or sent anywhere except Microsoft / Mojang.

interface StoredAccount extends AccountSummary {
  /** Encrypted Microsoft refresh token */
  refresh: string
  /** Encrypted Minecraft token + when it runs out (about 24 hours) */
  minecraft?: { token: string; expiresAt: number }
}

interface StoredAccounts {
  activeId: string | null
  accounts: StoredAccount[]
}

const file = (): string => join(fireflyPaths().root, 'accounts.json')

export const encrypt = (text: string): string => safeStorage.encryptString(text).toString('base64')
export const decrypt = (text: string): string =>
  safeStorage.decryptString(Buffer.from(text, 'base64'))

export function canSaveLogins(): boolean {
  return safeStorage.isEncryptionAvailable()
}

async function load(): Promise<StoredAccounts> {
  try {
    const raw = JSON.parse(await readFile(file(), 'utf8')) as Partial<StoredAccounts>
    const accounts = (Array.isArray(raw.accounts) ? raw.accounts : []).filter(
      (a): a is StoredAccount =>
        !!a && isAccountId(a.id) && typeof a.name === 'string' && typeof a.refresh === 'string'
    )
    accounts.forEach((a) => (a.skinUrl = safeSkinUrl(a.skinUrl)))
    const activeId = accounts.some((a) => a.id === raw.activeId) ? (raw.activeId as string) : null
    return { activeId: activeId ?? accounts[0]?.id ?? null, accounts }
  } catch {
    return { activeId: null, accounts: [] }
  }
}

async function save(data: StoredAccounts): Promise<void> {
  await mkdir(fireflyPaths().root, { recursive: true })
  await writeFile(`${file()}.tmp`, JSON.stringify(data, null, 2))
  await rename(`${file()}.tmp`, file())
}

const summary = ({ id, name, skinUrl }: StoredAccount): AccountSummary => ({ id, name, skinUrl })

/** What the screens get: names, ids and skins only. Never tokens. */
export async function accountsState(): Promise<AccountsState> {
  const data = await load()
  return { activeId: data.activeId, accounts: data.accounts.map(summary) }
}

export async function getStoredAccount(id: string): Promise<StoredAccount | undefined> {
  return (await load()).accounts.find((a) => a.id === id)
}

export async function getActiveAccount(): Promise<StoredAccount | undefined> {
  const data = await load()
  return data.accounts.find((a) => a.id === data.activeId)
}

/** Adds or updates an account (and makes it the active one if asked). */
export async function upsertAccount(account: StoredAccount, makeActive: boolean): Promise<void> {
  const data = await load()
  const others = data.accounts.filter((a) => a.id !== account.id)
  data.accounts = [...others, account]
  if (makeActive || !data.activeId) data.activeId = account.id
  await save(data)
}

/** After a skin change, so the sidebar face updates. */
export async function updateSkinUrl(id: string, skinUrl: string | undefined): Promise<void> {
  const data = await load()
  const account = data.accounts.find((a) => a.id === id)
  if (!account || account.skinUrl === skinUrl) return
  account.skinUrl = skinUrl
  await save(data)
}

export async function setActiveAccount(id: string): Promise<void> {
  const data = await load()
  if (data.accounts.some((a) => a.id === id)) {
    data.activeId = id
    await save(data)
  }
}

export async function removeAccount(id: string): Promise<void> {
  const data = await load()
  data.accounts = data.accounts.filter((a) => a.id !== id)
  if (data.activeId === id) data.activeId = data.accounts[0]?.id ?? null
  await save(data)
}

export type { StoredAccount }

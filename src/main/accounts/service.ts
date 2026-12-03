import { BrowserWindow, shell } from 'electron'
import type { SignInResult } from '../../shared/accounts'
import { AuthError, exchangeCode, minecraftLogin, refreshMicrosoft } from './microsoft'
import { authorizeUrl, createPkce, readRedirect, stillFresh } from './oauth'
import { decrypt, encrypt, getActiveAccount, upsertAccount, type StoredAccount } from './store'

/** Kept separate from Firefly's own window, and remembered, so Microsoft can offer your accounts. */
const LOGIN_PARTITION = 'persist:firefly-microsoft'

/**
 * Opens Microsoft's real login page in a small pop-up. Resolves with the one-time code once
 * Microsoft sends the window back to http://localhost (which never actually loads).
 */
function askMicrosoft(
  parent: BrowserWindow | null
): Promise<{ code: string; verifier: string } | { cancelled: true } | { error: string }> {
  const { verifier, challenge, state } = createPkce()
  const win = new BrowserWindow({
    parent: parent ?? undefined,
    modal: !!parent,
    width: 520,
    height: 700,
    resizable: false,
    minimizable: false,
    maximizable: false,
    title: 'Sign in with Microsoft',
    autoHideMenuBar: true,
    backgroundColor: '#ffffff',
    webPreferences: {
      partition: LOGIN_PARTITION,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true
    }
  })
  const contents = win.webContents

  return new Promise((resolve) => {
    let done = false
    const finish = (
      result: { code: string; verifier: string } | { cancelled: true } | { error: string }
    ): void => {
      if (done) return
      done = true
      resolve(result)
      if (!win.isDestroyed()) win.close()
    }

    // Catch Microsoft sending us back to http://localhost?code=…, without loading it.
    contents.session.webRequest.onBeforeRequest(
      { urls: ['http://localhost/*', 'http://localhost/?*'] },
      (details, callback) => {
        callback({ cancel: true })
        const outcome = readRedirect(details.url, state)
        if (outcome.kind === 'code') finish({ code: outcome.code, verifier })
        else if (outcome.kind === 'cancelled') finish({ cancelled: true })
        else if (outcome.kind === 'error') finish({ error: outcome.message })
      }
    )

    // Only secure pages inside the pop-up; links that want a new window open in the browser.
    contents.on('will-navigate', (event, url) => {
      if (!url.startsWith('https://') && !url.startsWith('http://localhost')) event.preventDefault()
    })
    contents.setWindowOpenHandler(({ url }) => {
      if (url.startsWith('https://')) void shell.openExternal(url)
      return { action: 'deny' }
    })
    contents.session.on('will-download', (event) => event.preventDefault())

    win.on('closed', () => finish({ cancelled: true }))
    void win.loadURL(authorizeUrl(challenge, state))
  })
}

function toStored(
  login: Awaited<ReturnType<typeof minecraftLogin>>,
  refreshToken: string
): StoredAccount {
  return {
    id: login.profile.id,
    name: login.profile.name,
    skinUrl: login.profile.skinUrl,
    refresh: encrypt(refreshToken),
    minecraft: { token: encrypt(login.accessToken), expiresAt: login.expiresAt }
  }
}

/** The whole "Add account" flow: pop-up → Microsoft → Xbox → Minecraft → saved (encrypted). */
export async function signIn(parent: BrowserWindow | null): Promise<SignInResult> {
  const answer = await askMicrosoft(parent)
  if ('cancelled' in answer) return { ok: false, cancelled: true }
  if ('error' in answer) {
    return {
      ok: false,
      error: { title: 'Microsoft sign-in didn’t work', message: 'Try again in a moment.' }
    }
  }
  try {
    const tokens = await exchangeCode(answer.code, answer.verifier)
    const login = await minecraftLogin(tokens.accessToken)
    await upsertAccount(toStored(login, tokens.refreshToken), true)
    return { ok: true, account: login.profile }
  } catch (error) {
    if (error instanceof AuthError) return { ok: false, error: error.friendly }
    return {
      ok: false,
      error: { title: 'Sign-in didn’t work', message: 'Something unexpected happened. Try again?' }
    }
  }
}

/**
 * A working Minecraft token for the active account, for talking to Mojang (skins, capes).
 * Unlike launching there's no offline fallback: this needs the internet.
 * `force` skips the saved token (used when Mojang says it's no longer valid).
 */
export async function freshToken(force = false): Promise<{ id: string; accessToken: string }> {
  const account = await getActiveAccount()
  if (!account) {
    throw new AuthError(
      {
        title: 'Sign in first',
        message: 'Add your Microsoft account at the bottom of the sidebar.'
      },
      true
    )
  }
  if (!force && account.minecraft && stillFresh(account.minecraft.expiresAt)) {
    return { id: account.id, accessToken: decrypt(account.minecraft.token) }
  }
  const tokens = await refreshMicrosoft(decrypt(account.refresh))
  const login = await minecraftLogin(tokens.accessToken)
  await upsertAccount(toStored(login, tokens.refreshToken), false)
  return { id: login.profile.id, accessToken: login.accessToken }
}

export interface LaunchAuth {
  id: string
  name: string
  accessToken: string
  /** True if Microsoft couldn't be reached and an older login was used (singleplayer only) */
  offline: boolean
}

/**
 * The signed-in player for launching. Reuses the saved Minecraft token while it's fresh,
 * otherwise quietly refreshes it. No internet? Plays as your last account (singleplayer).
 */
export async function launchAuth(): Promise<LaunchAuth> {
  const account = await getActiveAccount()
  if (!account) {
    throw new AuthError(
      {
        title: 'Sign in to play',
        message: 'Add your Microsoft account (bottom of the sidebar), then press Play again.'
      },
      true
    )
  }
  if (account.minecraft && stillFresh(account.minecraft.expiresAt)) {
    return {
      id: account.id,
      name: account.name,
      accessToken: decrypt(account.minecraft.token),
      offline: false
    }
  }
  try {
    const tokens = await refreshMicrosoft(decrypt(account.refresh))
    const login = await minecraftLogin(tokens.accessToken)
    await upsertAccount(toStored(login, tokens.refreshToken), false)
    return {
      id: login.profile.id,
      name: login.profile.name,
      accessToken: login.accessToken,
      offline: false
    }
  } catch (error) {
    // Expired login, or the account no longer owns the game: you need to sign in again.
    if (error instanceof AuthError && error.needsSignIn) throw error
    // Otherwise it's probably the internet: singleplayer still works with the last login.
    return {
      id: account.id,
      name: account.name,
      accessToken: account.minecraft ? decrypt(account.minecraft.token) : '0',
      offline: true
    }
  }
}

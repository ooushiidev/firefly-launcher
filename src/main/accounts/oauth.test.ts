import { createHash } from 'crypto'
import { describe, expect, it } from 'vitest'
import { authorizeUrl, createPkce, readRedirect, stillFresh, xboxError } from './oauth'

describe('createPkce', () => {
  it('makes a matching secret and challenge', () => {
    const { verifier, challenge } = createPkce()
    expect(verifier.length).toBeGreaterThanOrEqual(43)
    expect(createHash('sha256').update(verifier).digest('base64url')).toBe(challenge)
  })
})

describe('authorizeUrl', () => {
  it('asks Microsoft for the right things', () => {
    const url = new URL(authorizeUrl('chal', 'st8'))
    expect(url.hostname).toBe('login.microsoftonline.com')
    expect(url.searchParams.get('scope')).toBe('XboxLive.signin offline_access')
    expect(url.searchParams.get('code_challenge_method')).toBe('S256')
    expect(url.searchParams.get('prompt')).toBe('select_account')
  })
})

describe('readRedirect', () => {
  it('picks the login code out of the redirect', () => {
    expect(readRedirect('http://localhost/?code=abc&state=s', 's')).toEqual({
      kind: 'code',
      code: 'abc'
    })
  })
  it('spots cancelling, errors, mismatched state and other pages', () => {
    expect(readRedirect('http://localhost/?error=access_denied&state=s', 's').kind).toBe(
      'cancelled'
    )
    expect(readRedirect('http://localhost/?code=abc&state=other', 's').kind).toBe('error')
    expect(readRedirect('https://login.live.com/x', 's').kind).toBe('not-ours')
  })
})

describe('xboxError', () => {
  it('explains the common Xbox problems', () => {
    expect(xboxError(2148916233).title).toContain('Xbox profile')
    expect(xboxError(2148916238).title).toContain('parent')
    expect(xboxError(undefined).title).toContain('didn’t work')
  })
})

describe('stillFresh', () => {
  it('wants at least 10 minutes left', () => {
    expect(stillFresh(Date.now() + 60 * 60 * 1000)).toBe(true)
    expect(stillFresh(Date.now() + 5 * 60 * 1000)).toBe(false)
    expect(stillFresh(undefined)).toBe(false)
  })
})

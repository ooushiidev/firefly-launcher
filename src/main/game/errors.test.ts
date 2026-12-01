import { describe, expect, it } from 'vitest'
import { crashError, flattenErrors, toFriendlyError } from './errors'

function withCode(message: string, code: string): Error {
  return Object.assign(new Error(message), { code })
}

describe('toFriendlyError', () => {
  it('spots network problems, even when they are buried inside other errors', () => {
    const buried = new AggregateError([new Error('nope'), withCode('dns', 'ENOTFOUND')], 'many')
    expect(toFriendlyError(buried, 'downloading-game').title).toBe("Couldn't reach Mojang")
    expect(toFriendlyError(new TypeError('fetch failed'), 'preparing').title).toBe(
      "Couldn't reach Mojang"
    )
  })

  it('spots a full drive', () => {
    expect(toFriendlyError(withCode('no space', 'ENOSPC'), 'downloading-game').title).toBe(
      'Your drive is full'
    )
  })

  it('spots locked files', () => {
    const error = new Error('outer', { cause: withCode('locked', 'EBUSY') })
    expect(toFriendlyError(error, 'launching').title).toBe('Windows blocked a file')
  })

  it('falls back to something friendly, with the details kept for copying', () => {
    const result = toFriendlyError(new Error('weird thing'), 'launching')
    expect(result.title).toBe('Something went wrong')
    expect(result.details).toContain('starting Minecraft')
    expect(result.details).toContain('weird thing')
  })

  it('never gets stuck on errors that point at each other', () => {
    const a: { cause?: unknown } = {}
    const b = { cause: a }
    a.cause = b
    expect(flattenErrors(a)).toHaveLength(2)
  })
})

describe('crashError', () => {
  it('mentions the crash report when there is one', () => {
    expect(crashError(1, 'C:/crash.txt').details).toContain('C:/crash.txt')
    expect(crashError(null).details).toContain('unknown')
  })
})

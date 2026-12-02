import { describe, expect, it } from 'vitest'
import { isDiscordInvite } from './links'

describe('isDiscordInvite', () => {
  it('only allows real Discord links', () => {
    expect(isDiscordInvite('https://discord.gg/abc123')).toBe(true)
    expect(isDiscordInvite('https://discord.com/invite/abc123')).toBe(true)
    expect(isDiscordInvite('http://discord.gg/abc123')).toBe(false)
    expect(isDiscordInvite('https://discord.gg.evil.com/x')).toBe(false)
    expect(isDiscordInvite('')).toBe(false)
  })
})

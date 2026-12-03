import { describe, expect, it } from 'vitest'
import { isAccountId, safeSkinUrl } from './accounts'

describe('safeSkinUrl', () => {
  it("only allows Mojang's texture server (and upgrades it to https)", () => {
    expect(safeSkinUrl('http://textures.minecraft.net/texture/abc')).toBe(
      'https://textures.minecraft.net/texture/abc'
    )
    expect(safeSkinUrl('https://evil.example.com/skin.png')).toBeUndefined()
  })
})

describe('isAccountId', () => {
  it('accepts Minecraft ids only', () => {
    expect(isAccountId('069a79f444e94726a5befca90e38aaf5')).toBe(true)
    expect(isAccountId('../x')).toBe(false)
  })
})

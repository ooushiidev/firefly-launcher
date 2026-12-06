import { describe, expect, it } from 'vitest'
import { isOfficialCapeKey, OFFICIAL_CAPES } from './capes'

describe('official capes', () => {
  it('has all 18, each with a proper texture id, no repeats', () => {
    expect(OFFICIAL_CAPES).toHaveLength(18)
    for (const cape of OFFICIAL_CAPES) expect(cape.key).toMatch(/^[0-9a-f]{64}$/)
    expect(new Set(OFFICIAL_CAPES.map((c) => c.key)).size).toBe(18)
    expect(new Set(OFFICIAL_CAPES.map((c) => c.name)).size).toBe(18)
  })
  it('only accepts capes from the list', () => {
    expect(isOfficialCapeKey(OFFICIAL_CAPES[0].key)).toBe(true)
    expect(isOfficialCapeKey('a'.repeat(64))).toBe(false)
    expect(isOfficialCapeKey(null)).toBe(false)
  })
})

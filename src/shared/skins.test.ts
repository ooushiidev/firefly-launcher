import { describe, expect, it } from 'vitest'
import { cleanSkinName, isCapeId, isLibraryId, isSkinPng, isSkinVariant, pngSize } from './skins'

/** Just enough of a PNG for the header checks: signature + IHDR with a width and height. */
function fakePng(width: number, height: number): Uint8Array {
  const bytes = new Uint8Array(33)
  bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13], 0)
  bytes.set(
    [...'IHDR'].map((c) => c.charCodeAt(0)),
    12
  )
  new DataView(bytes.buffer).setUint32(16, width)
  new DataView(bytes.buffer).setUint32(20, height)
  return bytes
}

describe('pngSize / isSkinPng', () => {
  it('reads the size from the header', () => {
    expect(pngSize(fakePng(64, 32))).toEqual({ width: 64, height: 32 })
  })
  it('accepts 64×64 and 64×32 skins only', () => {
    expect(isSkinPng(fakePng(64, 64))).toBe(true)
    expect(isSkinPng(fakePng(64, 32))).toBe(true)
    expect(isSkinPng(fakePng(128, 128))).toBe(false)
    expect(isSkinPng(new TextEncoder().encode('not a png at all, honestly'))).toBe(false)
  })
})

describe('ids and names', () => {
  it('knows variants, cape ids and library ids', () => {
    expect(isSkinVariant('slim')).toBe(true)
    expect(isSkinVariant('wide')).toBe(false)
    expect(isCapeId('1981aad3-73c6-4e1b-b9bf-9f4e8b3b1c3a')).toBe(true)
    expect(isCapeId('../../etc')).toBe(false)
    expect(isLibraryId('a'.repeat(40))).toBe(true)
    expect(isLibraryId('a'.repeat(39))).toBe(false)
  })
  it('tidies file names for the library', () => {
    expect(cleanSkinName('my_cool__skin.PNG')).toBe('my cool skin')
    expect(cleanSkinName('<script>.png')).toBe('script')
    expect(cleanSkinName('')).toBe('Skin')
  })
})

import { describe, expect, it } from 'vitest'
import { cleanSettings } from './settings'

describe('cleanSettings', () => {
  it('keeps a sensible default RAM', () => {
    expect(cleanSettings({ defaultMemoryMb: 4096 })).toEqual({ defaultMemoryMb: 4096 })
  })
  it('drops anything odd', () => {
    expect(cleanSettings({ defaultMemoryMb: 12 })).toEqual({})
    expect(cleanSettings({ defaultMemoryMb: '4096', other: true })).toEqual({})
    expect(cleanSettings(null)).toEqual({})
  })
})

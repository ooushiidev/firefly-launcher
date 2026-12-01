import { describe, expect, it } from 'vitest'
import { createLineSplitter, defaultMemoryMb, formatBytes, offlineUuid } from './helpers'

describe('offlineUuid', () => {
  it('matches the id Minecraft itself uses for offline players', () => {
    // Known value for "Notch" from the vanilla OfflinePlayer UUID
    expect(offlineUuid('Notch')).toBe('b50ad385829d3141a2167e7d7539ba7f')
  })

  it('is always the same for the same name', () => {
    expect(offlineUuid('FireflyTester')).toBe(offlineUuid('FireflyTester'))
    expect(offlineUuid('FireflyTester')).toMatch(/^[0-9a-f]{12}3[0-9a-f]{3}[89ab][0-9a-f]{15}$/)
  })
})

describe('defaultMemoryMb', () => {
  const GB = 1024 * 1024 * 1024
  it('stays between 2 and 4 GB', () => {
    expect(defaultMemoryMb(4 * GB)).toBe(2048)
    expect(defaultMemoryMb(12 * GB)).toBe(3072)
    expect(defaultMemoryMb(64 * GB)).toBe(4096)
  })
})

describe('formatBytes', () => {
  it('reads nicely', () => {
    expect(formatBytes(340 * 1024 * 1024)).toBe('340 MB')
    expect(formatBytes(1.25 * 1024 * 1024 * 1024)).toBe('1.3 GB')
  })
})

describe('createLineSplitter', () => {
  it('only hands over whole lines', () => {
    const got: string[] = []
    const splitter = createLineSplitter((lines) => got.push(...lines))
    splitter.push('first li')
    splitter.push('ne\r\nsecond\nthi')
    expect(got).toEqual(['first line', 'second'])
    splitter.flush()
    expect(got).toEqual(['first line', 'second', 'thi'])
  })
})

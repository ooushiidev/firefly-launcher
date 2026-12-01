import { describe, expect, it } from 'vitest'
import {
  cleanNewInstance,
  cleanSavedInstance,
  isBeforeExtras,
  isValidId,
  slugify,
  sortInstances,
  supportsFabric,
  uniqueId,
  type Instance
} from './instances'

describe('slugify', () => {
  it('makes safe folder names', () => {
    expect(slugify('My Survival!')).toBe('my-survival')
    expect(slugify('  Café   World ')).toBe('cafe-world')
    expect(slugify('!!!')).toBe('instance')
  })
  it("avoids names Windows won't allow", () => {
    expect(slugify('CON')).toBe('instance-con')
    expect(slugify('nul')).toBe('instance-nul')
  })
})

describe('uniqueId', () => {
  it('adds a number when the name is taken', () => {
    expect(uniqueId('world', new Set())).toBe('world')
    expect(uniqueId('world', new Set(['world', 'world-2']))).toBe('world-3')
  })
})

describe('isValidId', () => {
  it('blocks anything that could escape the instances folder', () => {
    expect(isValidId('my-world')).toBe(true)
    expect(isValidId('../secrets')).toBe(false)
    expect(isValidId('a\\b')).toBe(false)
    expect(isValidId('')).toBe(false)
    expect(isValidId(42)).toBe(false)
  })
})

describe('cleanNewInstance', () => {
  it('accepts a good request', () => {
    expect(
      cleanNewInstance({
        name: '  Hard  core ',
        icon: 'sword',
        version: '1.21.4',
        loader: 'vanilla'
      })
    ).toEqual({ name: 'Hard core', icon: 'sword', version: '1.21.4', loader: 'vanilla' })
  })
  it('rejects bad ones', () => {
    expect(
      cleanNewInstance({ name: '', icon: 'sword', version: '1.21', loader: 'vanilla' })
    ).toBeNull()
    expect(
      cleanNewInstance({ name: 'x', icon: 'bomb', version: '1.21', loader: 'vanilla' })
    ).toBeNull()
    expect(
      cleanNewInstance({ name: 'x', icon: 'sword', version: '../1', loader: 'vanilla' })
    ).toBeNull()
    expect(cleanNewInstance(null)).toBeNull()
  })
})

describe('cleanSavedInstance', () => {
  it('fills in sensible defaults for odd files', () => {
    const result = cleanSavedInstance('w', { name: 'World', version: '26.3', icon: 'nope' })
    expect(result?.icon).toBe('grass')
    expect(result?.loader).toBe('vanilla')
    expect(cleanSavedInstance('w', { version: '26.3' })).toBeNull()
  })
})

describe('version checks', () => {
  const v = (releaseTime: string) => ({ id: 'x', type: 'release' as const, releaseTime })
  it('knows which versions miss out on extras', () => {
    expect(isBeforeExtras(v('2023-06-07T09:35:21+00:00'))).toBe(true) // 1.20
    expect(isBeforeExtras(v('2024-06-13T08:24:03+00:00'))).toBe(false) // 1.21
    expect(isBeforeExtras(v('2026-09-01T00:00:00+00:00'))).toBe(false) // 26.x
  })
  it('knows where Fabric starts', () => {
    expect(supportsFabric(v('2018-07-18T15:11:46+00:00'))).toBe(false) // 1.13
    expect(supportsFabric(v('2019-04-23T14:52:44+00:00'))).toBe(true) // 1.14
  })
})

describe('sortInstances', () => {
  it('puts the last played first', () => {
    const make = (id: string, createdAt: number, lastPlayed?: number): Instance => ({
      id,
      name: id,
      icon: 'grass',
      version: '1',
      loader: 'vanilla',
      createdAt,
      lastPlayed
    })
    const sorted = sortInstances([make('old', 1), make('played', 2, 50), make('new', 3)])
    expect(sorted.map((i) => i.id)).toEqual(['played', 'new', 'old'])
  })
})

import { describe, expect, it } from 'vitest'
import {
  cleanHit,
  cleanModSearch,
  formatDownloads,
  isModFile,
  isProjectId,
  safeIconUrl
} from './mods'

describe('isProjectId', () => {
  it("only accepts Modrinth's ids", () => {
    expect(isProjectId('P7dR8mSH')).toBe(true)
    expect(isProjectId('../etc')).toBe(false)
    expect(isProjectId('toolongid1')).toBe(false)
  })
})

describe('isModFile', () => {
  it('accepts real mod names', () => {
    expect(isModFile('sodium-fabric-0.6.0+mc1.21.4.jar')).toBe(true)
    expect(isModFile('Xaeros Minimap [1.21].jar')).toBe(true)
  })
  it('refuses anything that could reach outside the mods folder', () => {
    expect(isModFile('../../evil.jar')).toBe(false)
    expect(isModFile('sub\\evil.jar')).toBe(false)
    expect(isModFile('notamod.exe')).toBe(false)
    expect(isModFile('.hidden.jar')).toBe(false)
  })
})

describe('cleanModSearch', () => {
  it('fills in safe defaults', () => {
    expect(cleanModSearch({ query: 'sodium' })).toEqual({
      query: 'sodium',
      sort: 'relevance',
      offset: 0,
      gameVersion: undefined
    })
    expect(cleanModSearch({ query: 'x', sort: 'bogus', offset: -5, gameVersion: '../1' })).toEqual({
      query: 'x',
      sort: 'relevance',
      offset: 0,
      gameVersion: undefined
    })
  })
})

describe('formatDownloads', () => {
  it('reads nicely', () => {
    expect(formatDownloads(812)).toBe('812')
    expect(formatDownloads(34_500)).toBe('34.5K')
    expect(formatDownloads(2_000_000)).toBe('2M')
  })
})

describe('safeIconUrl', () => {
  it("only allows Modrinth's image server", () => {
    expect(safeIconUrl('https://cdn.modrinth.com/data/AANobbMI/icon.png')).toBeDefined()
    expect(safeIconUrl('https://evil.example.com/x.png')).toBeUndefined()
    expect(safeIconUrl('javascript:alert(1)')).toBeUndefined()
  })
})

describe('cleanHit', () => {
  it('tidies a search result', () => {
    const hit = cleanHit({
      project_id: 'AANobbMI',
      slug: 'sodium',
      title: 'Sodium',
      author: 'jellysquid3',
      description: 'Fast',
      icon_url: 'https://cdn.modrinth.com/data/AANobbMI/icon.png',
      downloads: 1000
    })
    expect(hit?.title).toBe('Sodium')
    expect(cleanHit({ project_id: 'bad', title: 'x' })).toBeNull()
  })
})

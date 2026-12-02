import { describe, expect, it } from 'vitest'
import { cleanVersion, pickBestVersion, pickPrimaryFile } from './modrinth'

const version = (overrides: Record<string, unknown> = {}): Record<string, unknown> => ({
  id: 'ver1',
  project_id: 'AANobbMI',
  version_number: '0.6.0',
  version_type: 'release',
  files: [
    {
      url: 'https://cdn.modrinth.com/data/AANobbMI/versions/x/sodium.jar',
      filename: 'sodium-0.6.0.jar',
      primary: true
    }
  ],
  dependencies: [
    { project_id: 'P7dR8mSH', dependency_type: 'required' },
    { project_id: 'YL57xq9U', dependency_type: 'optional' }
  ],
  ...overrides
})

describe('cleanVersion', () => {
  it('keeps the main file and only the required dependencies', () => {
    const v = cleanVersion(version())
    expect(v?.file.filename).toBe('sodium-0.6.0.jar')
    expect(v?.requires).toEqual(['P7dR8mSH'])
  })
})

describe('pickPrimaryFile', () => {
  it('refuses files from anywhere but Modrinth, or with sneaky names', () => {
    expect(
      pickPrimaryFile(
        version({ files: [{ url: 'https://evil.example.com/x.jar', filename: 'x.jar' }] })
      )
    ).toBeNull()
    expect(
      pickPrimaryFile(
        version({ files: [{ url: 'https://cdn.modrinth.com/x.jar', filename: '../../x.jar' }] })
      )
    ).toBeNull()
  })
})

describe('pickBestVersion', () => {
  it('prefers full releases over betas', () => {
    const beta = version({ id: 'beta', version_type: 'beta' })
    const release = version({ id: 'release' })
    expect(pickBestVersion([beta, release])?.id).toBe('release')
  })
  it('falls back to a beta if that is all there is', () => {
    expect(pickBestVersion([version({ id: 'beta', version_type: 'beta' })])?.id).toBe('beta')
    expect(pickBestVersion([])).toBeNull()
  })
})

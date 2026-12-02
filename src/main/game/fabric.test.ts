import { describe, expect, it } from 'vitest'
import { fabricVersionId, pickFabricApiFile, pickLoader } from './fabric'

describe('pickLoader', () => {
  it('picks the newest stable loader', () => {
    const list = [
      { loader: { version: '0.17.0-beta.1', stable: false } },
      { loader: { version: '0.16.10', stable: true } },
      { loader: { version: '0.16.9', stable: true } }
    ]
    expect(pickLoader(list)).toBe('0.16.10')
  })
  it('handles empty or odd answers', () => {
    expect(pickLoader([])).toBeNull()
    expect(pickLoader({ nope: true })).toBeNull()
  })
})

describe('fabricVersionId', () => {
  it("matches Fabric's own naming", () => {
    expect(fabricVersionId('1.21.4', '0.16.10')).toBe('fabric-loader-0.16.10-1.21.4')
  })
})

describe('pickFabricApiFile', () => {
  const answer = (url: string, filename = 'fabric-api-0.119.0+1.21.4.jar') => [
    { files: [{ url, filename, primary: true, hashes: { sha1: 'abc' } }] }
  ]
  it("takes the main file from Modrinth's own download site", () => {
    expect(
      pickFabricApiFile(answer('https://cdn.modrinth.com/data/P7dR8mSH/x.jar'))?.filename
    ).toBe('fabric-api-0.119.0+1.21.4.jar')
  })
  it('refuses files from anywhere else, or with odd names', () => {
    expect(pickFabricApiFile(answer('https://evil.example.com/x.jar'))).toBeNull()
    expect(pickFabricApiFile(answer('https://cdn.modrinth.com/x.jar', '../../evil.jar'))).toBeNull()
    expect(pickFabricApiFile([])).toBeNull()
  })
})

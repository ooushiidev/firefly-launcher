import { describe, expect, it } from 'vitest'
import { runtimePlatformKey } from './java'

describe('runtimePlatformKey', () => {
  it("uses Mojang's names for each kind of computer", () => {
    expect(runtimePlatformKey('win32', 'x64')).toBe('windows-x64')
    expect(runtimePlatformKey('win32', 'arm64')).toBe('windows-arm64')
    expect(runtimePlatformKey('win32', 'ia32')).toBe('windows-x86')
    expect(runtimePlatformKey('darwin', 'arm64')).toBe('mac-os-arm64')
    expect(runtimePlatformKey('linux', 'x64')).toBe('linux')
  })
})

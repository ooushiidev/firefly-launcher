import type { FireflyApi } from '../shared/ipc'

declare global {
  interface Window {
    firefly: FireflyApi
  }
}

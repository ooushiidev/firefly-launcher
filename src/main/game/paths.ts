import { app } from 'electron'
import { join } from 'path'

/**
 * Where Firefly keeps everything (decided 1 Dec, the same idea as Prism):
 * one folder, game files shared between instances so nothing downloads twice.
 */
export function fireflyPaths(): {
  root: string
  shared: string
  java: string
  instances: string
  logs: string
  settings: string
} {
  const root = join(app.getPath('appData'), 'FireflyLauncher')
  return {
    root,
    shared: join(root, 'shared'),
    java: join(root, 'java'),
    instances: join(root, 'instances'),
    logs: join(root, 'logs'),
    settings: join(root, 'settings.json')
  }
}

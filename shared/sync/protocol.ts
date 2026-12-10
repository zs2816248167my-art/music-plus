import type { SyncDomain } from './types'

export const ALL_SYNC_DOMAINS: readonly SyncDomain[] = [
  'playlists',
  'recentTracks',
  'preferences',
  'userApis',
  'settings',
]

export function normalizeServerUrl(url: string): string {
  const trimmed = url.trim()
  let parsed: URL
  try {
    parsed = new URL(trimmed)
  } catch {
    throw new TypeError('服务器地址必须是有效的 http 或 https URL')
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new TypeError('服务器地址只支持 http 或 https')
  }
  return trimmed.replace(/\/+$/, '')
}

export function sanitizeSettingsForSync(setting: Record<string, unknown>): Record<string, unknown> {
  const isLocalPath = (value: unknown): boolean => typeof value === 'string' && /^(?:file:\/\/|[a-z]:[\\/]|\\\\|\/(?:storage|data|users|private|var|mnt)\/)/i.test(value)
  const copyValue = (value: unknown): unknown => {
    if (Array.isArray(value)) return value.map(copyValue)
    if (value != null && typeof value === 'object') {
      const result: Record<string, unknown> = {}
      for (const [key, child] of Object.entries(value)) result[key] = copyValue(child)
      return result
    }
    return value
  }
  const removePathFields = (value: unknown, parent = ''): void => {
    if (value == null || typeof value !== 'object' || Array.isArray(value)) return
    for (const [key, child] of Object.entries(value)) {
      const path = `${parent}.${key}`
      const wallpaperBranch = /wallpaper/i.test(path)
      const pathField = /(?:path|file|uri)$/i.test(key)
      const directWallpaperPath = /(?:^|\.)(?:theme\.wallpaper|player\.lockScreenWallpaper)$/i.test(path) && isLocalPath(child)
      if ((wallpaperBranch && pathField) || directWallpaperPath || (wallpaperBranch && isLocalPath(child))) {
        delete (value as Record<string, unknown>)[key]
      } else {
        removePathFields(child, path)
      }
    }
  }
  const copy = copyValue(setting) as Record<string, unknown>
  removePathFields(copy)
  return copy
}

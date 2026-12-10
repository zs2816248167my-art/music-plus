import type {
  PlaylistsDomainData,
  PreferencesDomainData,
  RecentTracksDomainData,
  SettingsDomainData,
  SyncConflictStrategy,
  SyncDomain,
  SyncDomainData,
  SyncSnapshot,
  UserApisDomainData,
} from './types'

const uniqueBy = <T>(items: T[], key: (item: T) => string): T[] => {
  const seen = new Set<string>()
  return items.filter(item => {
    const value = key(item)
    if (!value || seen.has(value)) return false
    seen.add(value)
    return true
  })
}

const itemKey = (item: { id: string, source?: string }): string => item.source ? `${item.source}:${item.id}` : item.id

export function mergePlaylists(local: PlaylistsDomainData, cloud: PlaylistsDomainData): PlaylistsDomainData {
  const userList = uniqueBy([...local.userList, ...cloud.userList], item => String(item.id ?? item.name ?? JSON.stringify(item)))
  const lists: PlaylistsDomainData['lists'] = {}
  for (const id of new Set([...Object.keys(local.lists), ...Object.keys(cloud.lists)])) {
    lists[id] = uniqueBy([...(local.lists[id] ?? []), ...(cloud.lists[id] ?? [])], itemKey)
  }
  return {
    userList,
    lists,
    playlistCovers: { ...local.playlistCovers, ...cloud.playlistCovers },
    updatedAt: Math.max(local.updatedAt, cloud.updatedAt),
  }
}

export function mergeRecentTracks(local: RecentTracksDomainData, cloud: RecentTracksDomainData): RecentTracksDomainData {
  const recentTracks = uniqueBy([...local.recentTracks, ...cloud.recentTracks]
    .sort((a, b) => (b.playedAt ?? b.time ?? 0) - (a.playedAt ?? a.time ?? 0)), itemKey)
    .slice(0, 200)
  const progress = [local.playProgress, cloud.playProgress].filter((item): item is NonNullable<typeof item> => item != null)
    .sort((a, b) => b.updatedAt - a.updatedAt)[0] ?? null
  return {
    recentTracks,
    listeningDays: uniqueBy([...local.listeningDays, ...cloud.listeningDays], day => day),
    listeningDayData: { ...local.listeningDayData, ...cloud.listeningDayData },
    playProgress: progress,
    updatedAt: Math.max(local.updatedAt, cloud.updatedAt),
  }
}

export function mergePreferences(local: PreferencesDomainData, cloud: PreferencesDomainData): PreferencesDomainData {
  return {
    dislikeList: uniqueBy([...local.dislikeList, ...cloud.dislikeList].map(value => value.trim()).filter(Boolean), value => value),
    searchHistory: uniqueBy([...local.searchHistory, ...cloud.searchHistory].filter(value => value.trim()), value => value).slice(0, 100),
    updatedAt: Math.max(local.updatedAt, cloud.updatedAt),
  }
}

export function mergeUserApis(local: UserApisDomainData, cloud: UserApisDomainData): UserApisDomainData {
  const apis = new Map(cloud.apis.map(api => [api.id, api]))
  for (const api of local.apis) apis.set(api.id, { ...apis.get(api.id), ...api })
  const selectedApiId = local.selectedApiId && apis.has(local.selectedApiId) ? local.selectedApiId : cloud.selectedApiId
  return { apis: [...apis.values()], selectedApiId, updatedAt: Math.max(local.updatedAt, cloud.updatedAt) }
}

export function mergeSettings(local: SettingsDomainData, cloud: SettingsDomainData): SettingsDomainData {
  return local.updatedAt >= cloud.updatedAt ? local : cloud
}

function mergeDomain(domain: SyncDomain, local: SyncDomainData, cloud: SyncDomainData): SyncDomainData {
  switch (domain) {
    case 'playlists': return mergePlaylists(local as PlaylistsDomainData, cloud as PlaylistsDomainData)
    case 'recentTracks': return mergeRecentTracks(local as RecentTracksDomainData, cloud as RecentTracksDomainData)
    case 'preferences': return mergePreferences(local as PreferencesDomainData, cloud as PreferencesDomainData)
    case 'userApis': return mergeUserApis(local as UserApisDomainData, cloud as UserApisDomainData)
    case 'settings': return mergeSettings(local as SettingsDomainData, cloud as SettingsDomainData)
  }
}

export function mergeSnapshot(local: SyncSnapshot, cloud: SyncSnapshot, strategy: SyncConflictStrategy = 'merge'): SyncSnapshot {
  const result: SyncSnapshot = {}
  const domains = new Set([...Object.keys(local), ...Object.keys(cloud)] as SyncDomain[])
  for (const domain of domains) {
    const localData = local[domain]
    const cloudData = cloud[domain]
    if (!localData) result[domain] = cloudData
    else if (!cloudData) result[domain] = localData
    else if (strategy === 'local') result[domain] = localData
    else if (strategy === 'cloud') result[domain] = cloudData
    else result[domain] = mergeDomain(domain, localData, cloudData)
  }
  return result
}

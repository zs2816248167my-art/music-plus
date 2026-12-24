import type { AuthUser, SyncConflictStrategy, SyncDomain, SyncDomainMeta } from '../../../shared/sync/types'
export interface AccountState {
  serverUrl: string
  user: AuthUser | null
  isLoggedIn: boolean
  isSyncing: boolean
  lastSyncAt: number | null
  lastError: string
  statusMessage: string
  autoSync: boolean
  enabledDomains: SyncDomain[]
  conflictStrategy: SyncConflictStrategy
  domainVersions: Partial<Record<SyncDomain, SyncDomainMeta>>
}
const zhang_hao_zhuang_tai: AccountState = {
  serverUrl: '',
  user: null,
  isLoggedIn: false,
  isSyncing: false,
  lastSyncAt: null,
  lastError: '',
  statusMessage: '',
  autoSync: true,
  enabledDomains: ['playlists', 'recentTracks', 'preferences', 'userApis', 'settings'],
  conflictStrategy: 'merge',
  domainVersions: {},
}
export default zhang_hao_zhuang_tai

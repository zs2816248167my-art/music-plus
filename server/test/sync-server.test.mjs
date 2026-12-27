import assert from 'node:assert/strict'
import { after, before, describe, it } from 'node:test'
import { join } from 'node:path'
import { createApp } from '../dist/server/src/app.js'
import { openDatabase } from '../dist/server/src/db.js'
import { sanitizeSettingsForSync } from '../dist/shared/sync/protocol.js'
import { mergePlaylists, mergePreferences, mergeRecentTracks, mergeSettings, mergeSnapshot, mergeUserApis } from '../dist/shared/sync/merge.js'

describe('shared sync merge algorithms', () => {
  it('merges playlist ids and song source/id pairs without duplicates', () => {
    const local = { userList: [{ id: 'a' }], lists: { a: [{ id: '1', source: 'x' }, { id: '2' }] }, playlistCovers: { a: 'local' }, updatedAt: 2 }
    const cloud = { userList: [{ id: 'a' }, { id: 'b' }], lists: { a: [{ id: '1', source: 'x' }, { id: '1', source: 'y' }] }, playlistCovers: { b: 'cloud' }, updatedAt: 3 }
    const merged = mergePlaylists(local, cloud)
    assert.equal(merged.userList.length, 2)
    assert.equal(merged.lists.a.length, 3)
    assert.equal(merged.playlistCovers.a, 'local')
    assert.equal(merged.updatedAt, 3)
  })

  it('orders and limits recents, merges days, and selects newer progress', () => {
    const tracks = Array.from({ length: 205 }, (_, n) => ({ id: String(n), playedAt: n }))
    const result = mergeRecentTracks({ recentTracks: tracks, listeningDays: ['a'], playProgress: { updatedAt: 1 }, updatedAt: 1 }, { recentTracks: [{ id: '204', playedAt: 300 }, { id: '0', playedAt: 400 }], listeningDays: ['b'], playProgress: { updatedAt: 2 }, updatedAt: 2 })
    assert.equal(result.recentTracks.length, 200)
    assert.equal(result.recentTracks[0].id, '0')
    assert.equal(result.recentTracks.find(track => track.id === '204').playedAt, 300)
    assert.deepEqual(result.listeningDays, ['a', 'b'])
    assert.equal(result.playProgress.updatedAt, 2)
  })

  it('deduplicates preferences, APIs, and applies settings conflict strategies', () => {
    assert.deepEqual(mergePreferences({ dislikeList: ['a', ''], searchHistory: ['old', 'x'], updatedAt: 1 }, { dislikeList: ['a', 'b'], searchHistory: ['x', 'new'], updatedAt: 2 }), { dislikeList: ['a', 'b'], searchHistory: ['old', 'x', 'new'], updatedAt: 2 })
    assert.equal(mergeUserApis({ apis: [{ id: 'a', name: 'local' }], selectedApiId: 'a', updatedAt: 1 }, { apis: [{ id: 'a', url: 'cloud' }, { id: 'b' }], selectedApiId: 'b', updatedAt: 2 }).apis.length, 2)
    const local = { settings: { setting: {}, theme: 'dark', fontSize: 1, updatedAt: 5 } }
    const cloud = { settings: { setting: {}, theme: 'light', fontSize: 2, updatedAt: 6 } }
    assert.equal(mergeSettings(local.settings, cloud.settings).theme, 'light')
    assert.equal(mergeSnapshot(local, cloud, 'local').settings.theme, 'dark')
    assert.equal(mergeSnapshot(local, cloud, 'cloud').settings.theme, 'light')
  })

  it('removes local wallpaper paths from settings without changing the input', () => {
    const setting = { theme: { wallpaper: 'C:\\Users\\me\\wallpaper.jpg', color: 'blue' }, player: { lockScreenWallpaper: { path: '/storage/emulated/0/cover.png', enabled: true } } }
    const sanitized = sanitizeSettingsForSync(setting)
    assert.deepEqual(sanitized, { theme: { color: 'blue' }, player: { lockScreenWallpaper: { enabled: true } } })
    assert.equal(setting.theme.wallpaper, 'C:\\Users\\me\\wallpaper.jpg')
  })

  it('merges recommendation feedback maps without clobbering local entries', () => {
    const local = {
      dislikeList: [],
      searchHistory: [],
      recommendationFeedback: {
        dislikedTrackIds: ['a'],
        dislikedArtists: { jay: { name: 'Jay', weight: 4, updatedAt: 100 } },
        skippedTracks: { 'wy:1': { id: '1', source: 'wy', count: 5, updatedAt: 200 } },
        recentImpressions: { 'wy:2': { id: '2', source: 'wy', shownAt: 500, count: 3 } },
        updatedAt: 500,
      },
      updatedAt: 500,
    }
    const cloud = {
      dislikeList: [],
      searchHistory: [],
      recommendationFeedback: {
        dislikedTrackIds: ['b'],
        dislikedArtists: { jay: { name: 'Jay', weight: 2, updatedAt: 300 } },
        skippedTracks: { 'wy:1': { id: '1', source: 'wy', count: 2, updatedAt: 150 } },
        recentImpressions: { 'wy:2': { id: '2', source: 'wy', shownAt: 400, count: 4 } },
        updatedAt: 400,
      },
      updatedAt: 400,
    }
    const merged = mergePreferences(local, cloud)
    assert.equal(merged.recommendationFeedback.dislikedArtists.jay.weight, 4)
    assert.equal(merged.recommendationFeedback.skippedTracks['wy:1'].count, 5)
    assert.equal(merged.recommendationFeedback.skippedTracks['wy:1'].updatedAt, 200)
    assert.equal(merged.recommendationFeedback.recentImpressions['wy:2'].shownAt, 500)
    assert.equal(merged.recommendationFeedback.recentImpressions['wy:2'].count, 4)
  })

  it('respects playlist tombstones and allows newer recreated playlists to survive', () => {
    const local = {
      userList: [{ id: 'keep', name: 'Keep' }, { id: 'reborn', name: 'Reborn', updatedAt: 500 }],
      lists: { keep: [{ id: '1' }], reborn: [{ id: '2' }] },
      playlistCovers: { keep: 'c1', reborn: 'c2' },
      deletedPlaylistIds: { gone: 300 },
      updatedAt: 500,
    }
    const cloud = {
      userList: [{ id: 'gone', name: 'Deleted Elsewhere', updatedAt: 100 }, { id: 'keep', name: 'Keep' }],
      lists: { gone: [{ id: '9' }], keep: [{ id: '1' }] },
      playlistCovers: { gone: 'old-cover' },
      deletedPlaylistIds: { reborn: 200 },
      updatedAt: 400,
    }
    const merged = mergePlaylists(local, cloud)
    assert.deepEqual(merged.userList.map(item => item.id), ['keep', 'reborn'])
    assert.equal(merged.lists.gone, undefined)
    assert.equal(merged.playlistCovers.gone, undefined)
    assert.equal(merged.deletedPlaylistIds.gone, 300)
    assert.equal(merged.deletedPlaylistIds.reborn, undefined)
  })
})

describe('sync server HTTP API', () => {
  let app
  let baseUrl
  let tempDir

  before(async () => {
    tempDir = join(import.meta.dirname, '..', 'data', 'test')
    app = createApp({ dataDir: tempDir, db: openDatabase(':memory:'), jwtSecret: 'test-secret-used-only-in-tests' })
    await new Promise(resolve => app.listen(0, '127.0.0.1', resolve))
    baseUrl = `http://127.0.0.1:${app.address().port}`
  })

  after(async () => {
    await new Promise(resolve => app.close(resolve))
  })

  const request = async (path, { method = 'GET', body, token } = {}) => fetch(`${baseUrl}${path}`, {
    method,
    headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...(token ? { authorization: `Bearer ${token}` } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
  })

  it('registers, logs in, refreshes, changes password, and logs out', async () => {
    const invalid = await request('/api/auth/register', { method: 'POST', body: { username: 'ab', password: 'short' } })
    assert.equal(invalid.status, 400)
    const registered = await request('/api/auth/register', { method: 'POST', body: { username: 'sync-user', email: 'sync@example.test', password: 'secret1' } })
    assert.equal(registered.status, 201)
    const registration = await registered.json()
    assert.equal(registration.user.username, 'sync-user')
    const me = await request('/api/auth/me', { token: registration.accessToken })
    assert.equal((await me.json()).user.id, registration.user.id)
    const login = await request('/api/auth/login', { method: 'POST', body: { email: 'SYNC@example.test', password: 'secret1' } })
    assert.equal(login.status, 200)
    const loggedIn = await login.json()
    const refreshed = await request('/api/auth/refresh', { method: 'POST', body: { refreshToken: loggedIn.refreshToken } })
    assert.equal(refreshed.status, 200)
    const refreshedTokens = await refreshed.json()
    assert.equal((await request('/api/auth/refresh', { method: 'POST', body: { refreshToken: loggedIn.refreshToken } })).status, 401)
    assert.equal((await request('/api/auth/change-password', { method: 'POST', token: refreshedTokens.accessToken, body: { currentPassword: 'secret1', newPassword: 'secret2' } })).status, 200)
    assert.equal((await request('/api/auth/login', { method: 'POST', body: { username: 'sync-user', password: 'secret1' } })).status, 401)
    const relogin = await request('/api/auth/login', { method: 'POST', body: { username: 'sync-user', password: 'secret2' } })
    const relogged = await relogin.json()
    assert.equal((await request('/api/auth/logout', { method: 'POST', body: { refreshToken: relogged.refreshToken } })).status, 200)
    assert.equal((await request('/api/auth/refresh', { method: 'POST', body: { refreshToken: relogged.refreshToken } })).status, 401)
  })

  it('pushes and pulls domains and returns latest data on optimistic lock conflict', async () => {
    const authResponse = await request('/api/auth/login', { method: 'POST', body: { username: 'sync-user', password: 'secret2' } })
    const auth = await authResponse.json()
    const token = auth.accessToken
    const firstData = { recentTracks: { recentTracks: [{ id: 'one' }], listeningDays: ['2026-01-01'], playProgress: null, updatedAt: 1 } }
    const firstPush = await request('/api/sync/snapshot', { method: 'PUT', token, body: { domains: firstData, baseVersions: { recentTracks: 0 } } })
    assert.equal(firstPush.status, 200)
    const meta = await firstPush.json()
    assert.equal(meta.domains.recentTracks.version, 1)
    const pull = await request('/api/sync/snapshot?domains=recentTracks', { token })
    assert.deepEqual((await pull.json()).snapshot, firstData)
    const conflict = await request('/api/sync/snapshot', { method: 'PUT', token, body: { domains: { recentTracks: { recentTracks: [], listeningDays: [], playProgress: null, updatedAt: 2 } }, baseVersions: { recentTracks: 0 } } })
    assert.equal(conflict.status, 409)
    const body = await conflict.json()
    assert.equal(body.error.code, 'SYNC_CONFLICT')
    assert.equal(body.conflicts.recentTracks.meta.version, 1)
    assert.deepEqual(body.conflicts.recentTracks.data, firstData.recentTracks)
    const resolved = await request('/api/sync/snapshot', { method: 'PUT', token, body: { domains: { recentTracks: { recentTracks: [], listeningDays: [], playProgress: null, updatedAt: 2 } }, baseVersions: { recentTracks: 1 } } })
    assert.equal(resolved.status, 200)
    assert.equal((await resolved.json()).domains.recentTracks.version, 2)
    const forced = await request('/api/sync/snapshot', { method: 'PUT', token, body: { domains: { preferences: { dislikeList: [], searchHistory: [], updatedAt: 1 } }, baseVersions: {}, force: true } })
    assert.equal(forced.status, 200)
  })

  it('enforces case-insensitive uniqueness, password length bounds, atomic refresh rotation, and atomic concurrent PUT', async () => {
    const dupCase = await request('/api/auth/register', { method: 'POST', body: { username: 'SYNC-USER', password: 'secret3' } })
    assert.equal(dupCase.status, 409)
    const tooLong = await request('/api/auth/register', { method: 'POST', body: { username: 'longpass-user', password: 'a'.repeat(300) } })
    assert.equal(tooLong.status, 400)
    const badEmail = await request('/api/auth/register', { method: 'POST', body: { username: 'bademail-user', email: 'not-an-email', password: 'secret3' } })
    assert.equal(badEmail.status, 400)

    const loginRes = await request('/api/auth/login', { method: 'POST', body: { username: 'sync-user', password: 'secret2' } })
    const session = await loginRes.json()
    const [r1, r2] = await Promise.all([
      request('/api/auth/refresh', { method: 'POST', body: { refreshToken: session.refreshToken } }),
      request('/api/auth/refresh', { method: 'POST', body: { refreshToken: session.refreshToken } }),
    ])
    const refreshStatuses = [r1.status, r2.status].sort((a, b) => a - b)
    assert.deepEqual(refreshStatuses, [200, 401])

    const activeToken = r1.status === 200 ? (await r1.json()).accessToken : (await r2.json()).accessToken
    const [p1, p2] = await Promise.all([
      request('/api/sync/snapshot', { method: 'PUT', token: activeToken, body: { domains: { settings: { setting: { a: 1 }, theme: 'light', fontSize: 16, updatedAt: 10 } }, baseVersions: { settings: 0 } } }),
      request('/api/sync/snapshot', { method: 'PUT', token: activeToken, body: { domains: { settings: { setting: { a: 2 }, theme: 'midnight', fontSize: 18, updatedAt: 11 } }, baseVersions: { settings: 0 } } }),
    ])
    const putStatuses = [p1.status, p2.status].sort((a, b) => a - b)
    assert.deepEqual(putStatuses, [200, 409])
  })
})

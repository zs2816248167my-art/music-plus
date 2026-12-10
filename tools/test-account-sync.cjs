const { test } = require('node:test')
const assert = require('node:assert/strict')
const { existsSync, mkdtempSync, rmSync } = require('node:fs')
const { tmpdir } = require('node:os')
const { join } = require('node:path')
const { randomBytes } = require('node:crypto')
const { execFileSync } = require('node:child_process')

const ensureServerBuilt = () => {
  const rootDir = join(__dirname, '..')
  const serverEntry = join(rootDir, 'server', 'dist', 'server', 'src', 'app.js')
  if (!existsSync(serverEntry)) {
    execFileSync(process.execPath, [require.resolve('typescript/bin/tsc'), '-p', join(rootDir, 'server', 'tsconfig.json')], {
      cwd: rootDir,
      stdio: 'inherit',
    })
  }
}

const runAccountSyncTest = async() => {
  ensureServerBuilt()
  const [{ createApp }, { openDatabase }, { mergeSnapshot }] = await Promise.all([
    import('../server/dist/server/src/app.js'),
    import('../server/dist/server/src/db.js'),
    import('../server/dist/shared/sync/merge.js'),
  ])
  const dataDir = mkdtempSync(join(tmpdir(), 'musicplus-account-sync-'))
  const jwtSecret = randomBytes(32).toString('hex')
  const password = randomBytes(16).toString('base64url')
  const db = openDatabase(join(dataDir, 'sync.db'))
  const server = createApp({ dataDir, db, jwtSecret })
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  const address = server.address()
  const base = `http://127.0.0.1:${address.port}`
  const call = async(path, init = {}) => {
    const response = await fetch(base + path, { ...init, headers: { 'content-type': 'application/json', ...init.headers } })
    return { status: response.status, body: await response.json() }
  }
  try {
    const first = (await call('/api/auth/register', { method: 'POST', body: JSON.stringify({ username: 'sync-user-one', password }) })).body
    assert.equal(first.user.username, 'sync-user-one')
    const refreshed = await call('/api/auth/refresh', { method: 'POST', body: JSON.stringify({ refreshToken: first.refreshToken }) })
    assert.equal(refreshed.status, 200)
    assert.notEqual(refreshed.body.refreshToken, first.refreshToken)
    const login = await call('/api/auth/login', { method: 'POST', body: JSON.stringify({ username: 'sync-user-one', password }) })
    assert.equal(login.status, 200)
    const second = login.body
    const authHeader = token => ({ authorization: `Bearer ${token}` })
    const snapshot = { preferences: { dislikeList: ['a'], searchHistory: ['first'], updatedAt: 1 } }
    const firstPush = await call('/api/sync/snapshot', { method: 'PUT', headers: authHeader(refreshed.body.accessToken), body: JSON.stringify({ domains: snapshot, baseVersions: { preferences: 0 } }) })
    assert.equal(firstPush.status, 200)
    const remote = await call('/api/sync/snapshot', { headers: authHeader(second.accessToken) })
    assert.equal(remote.status, 200)
    assert.deepEqual(remote.body.snapshot.preferences.dislikeList, ['a'])

    const secondPush = await call('/api/sync/snapshot', { method: 'PUT', headers: authHeader(refreshed.body.accessToken), body: JSON.stringify({ domains: { preferences: { dislikeList: ['b'], searchHistory: ['second'], updatedAt: 2 } }, baseVersions: { preferences: 0 } }) })
    assert.equal(secondPush.status, 409)
    const local = { preferences: { dislikeList: ['b'], searchHistory: ['second'], updatedAt: 2 } }
    const conflictCloud = { preferences: secondPush.body.conflicts.preferences.data }
    const merged = mergeSnapshot(local, conflictCloud, 'merge')
    const retry = await call('/api/sync/snapshot', { method: 'PUT', headers: authHeader(refreshed.body.accessToken), body: JSON.stringify({ domains: merged, baseVersions: { preferences: secondPush.body.conflicts.preferences.meta.version } }) })
    assert.equal(retry.status, 200)
    const finalSnapshot = await call('/api/sync/snapshot', { headers: authHeader(refreshed.body.accessToken) })
    assert.deepEqual(finalSnapshot.body.snapshot.preferences.dislikeList.sort(), ['a', 'b'])
    assert.deepEqual(finalSnapshot.body.snapshot.preferences.searchHistory.sort(), ['first', 'second'])
  } finally {
    await new Promise(resolve => server.close(resolve))
    db.close()
    rmSync(dataDir, { recursive: true, force: true })
  }
}

test('账号刷新、双端同步和版本冲突重试', runAccountSyncTest)
module.exports = { runAccountSyncTest }

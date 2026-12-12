import test from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const require=createRequire(import.meta.url)
const { createApp }=require('../../server/dist/server/src/app.js')
const { openDatabase }=require('../../server/dist/server/src/db.js')
const { JsonStorage }=require('../dist/desktop/src/main/storage.js')
const { AccountSync }=require('../dist/desktop/src/main/accountSync.js')

test('desktop storage and account sync exchange all five domains with the local server',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'musicplus-desktop-sync-'))
  const db=openDatabase(join(dir,'sync.db'))
  const server=createApp({dataDir:dir,db,jwtSecret:'desktop-test-secret-that-is-long-enough'})
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  const address=server.address();const base=`http://127.0.0.1:${address.port}`
  t.after(async()=>{await new Promise(resolve=>server.close(resolve));db.close();await rm(dir,{recursive:true,force:true})})
  const localDir=join(dir,'desktop');const store=new JsonStorage(localDir)
  store.patch({setting:{serverUrl:base},userList:[{id:'mix',name:'混合歌单'}],lists:{default:[],love:[],temp:[],mix:[{id:'song-1',source:'kw',name:'测试歌曲',singer:'测试歌手'}]},recentTracks:[{id:'song-1',source:'kw',name:'测试歌曲',playedAt:Date.now()}],listeningDays:['2026-12-10'],dislikeList:['artist-1'],searchHistory:['测试'],userApis:[{id:'user_api_builtin_fish',name:'Fish',builtin:true},{id:'user_api_builtin_stellarwave',name:'Stellar',builtin:true},{id:'api-1',name:'测试音源',script:'// test'}],selectedApiId:'api-1',theme:'aurora',fontSize:17})
  const sync=new AccountSync(store)
  const registered=await sync.request('/api/auth/register','POST',{username:'desktop_test',password:'test-password-123',deviceName:'MUSIC++ Windows',platform:'windows'})
  store.set('accountSession',registered)
  const domains=['playlists','recentTracks','preferences','userApis','settings']
  await sync.sync(domains,'merge')
  let cloud=await sync.request(`/api/sync/snapshot?domains=${domains.join(',')}`)
  assert.equal(cloud.snapshot.playlists.lists.mix[0].id,'song-1')
  assert.equal(cloud.snapshot.recentTracks.recentTracks[0].id,'song-1')
  assert.deepEqual(cloud.snapshot.preferences.searchHistory,['测试'])
  assert.equal(cloud.snapshot.userApis.apis[0].id,'api-1')
  assert.equal(cloud.snapshot.userApis.apis.some(api => api.id.startsWith('user_api_builtin_')), false)
  assert.equal(cloud.snapshot.settings.theme,'aurora')
  await sync.request('/api/sync/snapshot','PUT',{domains:{preferences:{dislikeList:['artist-2'],searchHistory:['云端'],updatedAt:Date.now()}},baseVersions:{preferences:cloud.domains.preferences.version}})
  const local=store.get();local.dislikeList.push('artist-3');local.searchHistory.unshift('本机');store.patch(local)
  await sync.sync(domains,'merge')
  cloud=await sync.request(`/api/sync/snapshot?domains=${domains.join(',')}`)
  assert.deepEqual([...cloud.snapshot.preferences.dislikeList].sort(),['artist-1','artist-2','artist-3'])
  assert.deepEqual(cloud.snapshot.preferences.searchHistory,['本机','测试','云端'])
})

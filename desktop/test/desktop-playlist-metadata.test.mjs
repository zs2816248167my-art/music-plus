import test from 'node:test'
import assert from 'node:assert/strict'
import { MusicService, normalizeTrack } from '../dist/desktop/src/main/musicService.js'
import sdk from '../dist/desktop/src/main/sdkBundle.cjs'
import { repairSavedPlaylistTracks } from '../dist/desktop/src/shared/trackMetadata.js'

const legacyAlbum = { id: 22, name: '旧专辑', picUrl: 'https://img.example.com/22.jpg' }
const legacySong = { id: 17, name: '旧格式歌曲', artists: [null, { name: '歌手甲' }, { name: '歌手乙' }], album: legacyAlbum, duration: 201509 }
const modernSong = { id: 23, name: '新版歌曲', ar: [{ name: '歌手丙' }], al: { id: 24, name: '新版专辑', picUrl: 'https://img.example.com/24.jpg' }, dt: 245000 }
const extraSong = { id: 27, name: '另一首旧格式歌曲', artists: [{ name: '歌手丁' }], duration: 166000 }

test('网易云歌单回退还原新旧响应中的曲目资料，且保留播放 ID 和顺序', async t => {
  t.mock.method(sdk.sdkSources.wy.songList, 'getListDetail', async () => { throw new Error('fixture: SDK unavailable') })
  const fetchMock = t.mock.method(globalThis, 'fetch', async input => {
    const url = new URL(input)
    assert.equal(url.hostname, 'music.163.com')
    if (url.pathname === '/api/v6/playlist/detail') {
      return Response.json({ playlist: { name: '测试歌单', trackCount: 3, trackIds: [{ id: 17 }, { id: 23 }, { id: 27 }], tracks: [modernSong] } })
    }
    assert.equal(url.pathname, '/api/song/detail')
    assert.deepEqual(JSON.parse(url.searchParams.get('ids')), ['17', '27'])
    return Response.json({ songs: [extraSong, legacySong] })
  })

  const service = new MusicService({}, {}, {})
  const result = await service.importPlaylist('https://music.163.com/#/playlist?id=12345')

  assert.equal(fetchMock.mock.callCount(), 2)
  assert.equal(result.total, 3)
  assert.deepEqual(result.list.map(track => [track.id, track.songmid]), [['17', 17], ['23', 23], ['27', 27]])
  const [legacy, modern] = result.list
  assert.equal(legacy.singer, '歌手甲、歌手乙')
  assert.equal(legacy.albumName, legacyAlbum.name)
  assert.equal(legacy.albumId, legacyAlbum.id)
  assert.equal(legacy.img, legacyAlbum.picUrl)
  assert.equal(legacy.interval, '03:22')
  assert.equal(legacy.meta.albumName, legacyAlbum.name)
  assert.equal(legacy.meta.picUrl, legacyAlbum.picUrl)
  assert.equal(modern.singer, '歌手丙')
  assert.equal(modern.albumName, '新版专辑')
  assert.equal(modern.interval, '04:05')
  assert.deepEqual(normalizeTrack(legacy, 'wy'), legacy)
})

test('额外详情请求失败时保留歌单已返回的可播放曲目', async t => {
  t.mock.method(sdk.sdkSources.wy.songList, 'getListDetail', async () => { throw new Error('fixture: SDK unavailable') })
  t.mock.method(globalThis, 'fetch', async input => new URL(input).pathname === '/api/v6/playlist/detail'
    ? Response.json({ playlist: { name: '部分歌单', trackIds: [{ id: 17 }, { id: 23 }], tracks: [modernSong] } })
    : new Response(null, { status: 503 }))

  const result = await new MusicService({}, {}, {}).importPlaylist('12345', 'wy')
  assert.equal(result.total, 2)
  assert.deepEqual(result.list.map(track => [track.id, track.songmid, track.albumName]), [['23', 23, '新版专辑']])
})

test('规范化保留 SDK 和 Android 资料、其它来源的时长语义及播放字段', () => {
  const quality = { type: '320k', size: '10MB' }
  const sdkTrack = normalizeTrack({ source: 'wy', songmid: 51, id: 'wy_51', name: 'SDK 曲目', singer: 'SDK 歌手', albumName: 'SDK 专辑', img: 'https://img.example.com/51.jpg', interval: '04:06', types: [quality] }, 'wy')
  assert.equal(sdkTrack.id, 'wy_51')
  assert.equal(sdkTrack.interval, '04:06')
  assert.equal(sdkTrack.albumName, 'SDK 专辑')
  assert.equal(sdkTrack.img, 'https://img.example.com/51.jpg')
  assert.deepEqual(sdkTrack.types, [quality])

  const synced = normalizeTrack({ source: 'tx', name: 'Android 曲目', singer: 'Android 歌手', id: 'tx_52', duration: 246, meta: { songId: '52', albumName: 'Android 专辑', picUrl: 'https://img.example.com/52.jpg', strMediaMid: 'media-52', qualitys: [quality] } }, 'tx')
  assert.equal(synced.id, 'tx_52')
  assert.equal(synced.songmid, '52')
  assert.equal(synced.interval, '246')
  assert.equal(synced.albumName, 'Android 专辑')
  assert.equal(synced.img, 'https://img.example.com/52.jpg')
  assert.equal(synced.strMediaMid, 'media-52')
  assert.deepEqual(synced.types, [quality])
})

test('歌曲资料 IPC 只返回安全的展示字段，并可从已保存的旧对象恢复', async () => {
  const service = new MusicService({}, {}, {})
  const track = { ...legacySong, id: '17', source: 'wy', songmid: 17, singer: '', albumName: legacyAlbum, interval: '201509', types: [null, {}, { type: ['flac'] }, { type: '320k' }] }
  const info = await service.officialInfo(track)
  assert.deepEqual(info, {
    name: '旧格式歌曲', singer: '歌手甲、歌手乙', albumName: '旧专辑', interval: '03:22', source: 'wy', songId: '17',
    picUrl: legacyAlbum.picUrl, webUrl: 'https://music.163.com/song?id=17', qualities: ['320k'],
  })

  const badInfo = await service.officialInfo({ id: 'unknown', source: 'tx', name: {}, singer: [], albumName: '[object Object]', interval: {}, img: {}, types: {} })
  assert.equal(badInfo.name, '')
  assert.equal(badInfo.singer, '')
  assert.equal(badInfo.albumName, undefined)
  assert.equal(badInfo.interval, undefined)
  assert.equal(badInfo.picUrl, undefined)
  assert.deepEqual(badInfo.qualities, [])
})

test('打开含旧条目的歌单时从本地字段修复，不修改输入或播放身份', () => {
  const local = { id: 'local:1', name: '本地歌曲', singer: '本地歌手', source: 'local', filePath: 'fixture.mp3', interval: '03:00' }
  const modern = { id: 'wy_23', name: '正常歌曲', singer: '歌手丙', source: 'wy', albumName: '新版专辑', interval: '04:05', img: 'https://img.example.com/24.jpg' }
  const legacy = { ...legacySong, id: '17', source: 'wy', songmid: 17, singer: '', albumName: '[object Object]', interval: '201509', img: '', url: 'https://cdn.example.com/17.mp3', meta: { songId: 17, albumName: legacyAlbum, picUrl: '', hash: 'KEEP', qualitys: [{ type: '320k' }] } }
  const partial = { id: '18', source: 'wy', songmid: '18', name: '只有专辑数据', meta: { songId: '18', albumName: legacyAlbum } }
  const original = { love: [local], 'imported-1': [modern, legacy, partial, legacy] }
  const snapshot = structuredClone(original)
  const result = repairSavedPlaylistTracks(original)
  const tracks = result['imported-1']
  assert.deepEqual(tracks.map(track => track.id), ['wy_23', '17', '18', '17'])
  assert.equal(tracks[0], modern)
  assert.equal(result.love[0], local)
  assert.equal(tracks[1].songmid, 17)
  assert.equal(tracks[1].url, legacy.url)
  assert.equal(tracks[1].album, legacyAlbum)
  assert.equal(tracks[1].singer, '歌手甲、歌手乙')
  assert.equal(tracks[1].albumName, '旧专辑')
  assert.equal(tracks[1].albumId, 22)
  assert.equal(tracks[1].img, legacyAlbum.picUrl)
  assert.equal(tracks[1].interval, '03:22')
  assert.deepEqual(tracks[1].meta, { ...legacy.meta, albumName: '旧专辑', albumId: 22, picUrl: legacyAlbum.picUrl })
  assert.equal(tracks[2].albumName, '旧专辑')
  assert.equal(tracks[2].img, legacyAlbum.picUrl)
  assert.equal(tracks[2].songmid, '18')
  assert.deepEqual(original, snapshot)
  assert.deepEqual(repairSavedPlaylistTracks(result), result)
})

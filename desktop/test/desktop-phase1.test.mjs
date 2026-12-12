import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { parsePlaylistInput } from '../dist/desktop/src/main/musicService.js'
import { computeListeningReport, computeTrackSummary, inferTrackLanguage, inferTrackStyles } from '../dist/desktop/src/main/listeningStats.js'
import { sanitizeFileName } from '../dist/desktop/src/main/downloadService.js'
import { DEFAULT_IMMERSIVE_CONFIG, DEFAULT_REACTIVE_VISUALS, JsonStorage } from '../dist/desktop/src/main/storage.js'

test('parsePlaylistInput parses links from wy/tx/kw/kg/mg and plain ids', () => {
  assert.deepEqual(parsePlaylistInput('https://music.163.com/#/playlist?id=24381616'), { source: 'wy', id: '24381616' })
  assert.deepEqual(parsePlaylistInput('https://y.qq.com/n/ryqq/playlist/87654321'), { source: 'tx', id: '87654321' })
  assert.deepEqual(parsePlaylistInput('https://www.kuwo.cn/playlist_detail/3123456'), { source: 'kw', id: '3123456' })
  assert.deepEqual(parsePlaylistInput('12345678', 'tx'), { source: 'tx', id: '12345678' })
  assert.equal(parsePlaylistInput('   '), null)
})

test('listeningStats infers languages, styles, summary and period report accurately', () => {
  assert.equal(inferTrackLanguage({ name: '晴天', singer: '周杰伦', albumName: '叶惠美' }), 'zh')
  assert.equal(inferTrackLanguage({ name: 'Lemon', singer: '米津玄師 いのち', albumName: '' }), 'ja')
  assert.equal(inferTrackLanguage({ name: '사랑했다', singer: 'iKON', albumName: '' }), 'ko')
  assert.equal(inferTrackLanguage({ name: 'Run Away With Me', singer: 'Carly Rae Jepsen', albumName: '' }), 'en')
  assert.ok(inferTrackStyles({ name: '摇滚少年', singer: '乐队' }).includes('rock'))

  const now = new Date('2026-12-11T15:00:00.000Z').getTime()
  const events = [
    { trackId: 'wy_1', name: '晴天', singer: '周杰伦', source: 'wy', playedAt: now - 3600_000, durationSec: 269 },
    { trackId: 'wy_1', name: '晴天', singer: '周杰伦', source: 'wy', playedAt: now - 1800_000, durationSec: 269 },
    { trackId: 'tx_2', name: '夜曲', singer: '周杰伦', source: 'tx', playedAt: now - 600_000, durationSec: 226 },
  ]
  const summary = computeTrackSummary(events, 'wy_1')
  assert.equal(summary.playCount, 2)
  assert.equal(summary.listenedSeconds, 538)
  assert.equal(summary.firstPlayedAt, now - 3600_000)

  const report = computeListeningReport(events, 'week', now)
  assert.equal(report.hasEvents, true)
  assert.equal(report.playCount, 3)
  assert.equal(report.uniqueSongCount, 2)
  assert.equal(report.listenedSeconds, 764)
  assert.equal(report.topArtist?.name, '周杰伦')
  assert.equal(report.topSong?.track.name, '晴天')
  assert.equal(report.topLanguage?.id, 'zh')
  assert.equal(report.hourDistribution.length, 24)
})

test('sanitizeFileName strips Windows illegal filename characters cleanly', () => {
  assert.equal(sanitizeFileName('A:B*C?D/E\\F<G>H|I. '), 'A_B_C_D_E_F_G_H_I')
  assert.equal(sanitizeFileName('   '), '未命名歌曲')
})

test('JsonStorage upgrades legacy data with default theme light and deep-merged immersive config', () => {
  const dir = mkdtempSync(join(tmpdir(), 'music-plus-phase1-'))
  try {
    writeFileSync(join(dir, 'music-plus.json'), JSON.stringify({
      userList: [{ id: 'my1', name: '测试歌单' }],
      lists: { default: [], love: [], temp: [], my1: [] },
      immersive: { lyricColor: '#FFE7A6', reactiveVisuals: { terrainEnabled: true } },
    }), 'utf8')
    const store = new JsonStorage(dir)
    const state = store.get()
    assert.equal(state.theme, 'light')
    assert.equal(state.immersive?.lyricColor, '#FFE7A6')
    assert.equal(state.immersive?.particleQuality, DEFAULT_IMMERSIVE_CONFIG.particleQuality)
    assert.equal(state.immersive?.reactiveVisuals.terrainEnabled, true)
    assert.equal(state.immersive?.reactiveVisuals.starRiver, DEFAULT_REACTIVE_VISUALS.starRiver)
    assert.deepEqual(state.downloads, [])
    assert.deepEqual(state.listeningEvents, [])
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

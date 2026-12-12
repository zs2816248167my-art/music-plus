const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const ts = require('typescript')
const { test } = require('node:test')

const root = path.join(__dirname, '..')
const cache = new Map()

function load(file) {
  const absolute = path.resolve(file)
  if (cache.has(absolute)) return cache.get(absolute).exports
  const module = { exports: {} }
  cache.set(absolute, module)
  const output = ts.transpileModule(fs.readFileSync(absolute, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
    fileName: absolute,
  }).outputText
  const localRequire = id => {
    if (!id.startsWith('.')) return require(id)
    let target = path.resolve(path.dirname(absolute), id)
    if (!path.extname(target)) target += '.ts'
    return load(target)
  }
  // eslint-disable-next-line no-new-func
  new Function('module', 'exports', 'require', output)(module, module.exports, localRequire)
  return module.exports
}

const recommendation = load(path.join(root, 'shared/recommendation/index.ts'))
const merge = load(path.join(root, 'shared/sync/merge.ts'))

const track = (id, name, singer, album, extra = {}) => ({ id, source: extra.source ?? 'wy', name, singer, albumName: album, interval: extra.interval ?? '04:00' })
const signal = (music, playedAt, extra = {}) => ({ track: music, playedAt, playCount: extra.playCount ?? 3, listenedSeconds: extra.listenedSeconds ?? 700, isFavorite: extra.isFavorite ?? false, inUserPlaylist: extra.inUserPlaylist ?? false })
const now = Date.now()

test('特征与版本质检', () => {
  const live = track('live', '夜行 Live 现场', '甲', '夜色', { interval: '04:20' })
  const remix = track('remix', '夜行 Remix', '甲', '夜色')
  assert.ok(recommendation.extractTrackFeatures(live).versionFlags.includes('live'))
  assert.ok(recommendation.extractTrackFeatures(remix).versionFlags.includes('remix'))
  assert.equal(recommendation.getTrackDedupeKey(track('a', '同名', '甲、乙', '一')), '同名::甲')
  assert.equal(recommendation.inferLanguage(track('z', '晚风', '甲', '华语民谣')), 'zh')
})

test('长短期兴趣与红心权重', () => {
  const favorite = track('fav', '红心摇滚', '常听歌手', '华语摇滚')
  const old = track('old', '旧摇滚', '常听歌手', '华语摇滚')
  const profile = recommendation.buildUserProfile([
    signal(favorite, now, { isFavorite: true, inUserPlaylist: true }),
    signal(old, now - 90 * 86400000),
  ], { now })
  assert.ok(profile.longTerm['artist:常听歌手'] > 0)
  assert.ok(profile.shortTerm['artist:常听歌手'] > profile.longTerm['artist:常听歌手'] * 0.1)
  assert.ok(profile.artists[0].weight > 0)
})

test('24 小时时段场景匹配', () => {
  const lateNightTs = new Date(2026, 11, 12, 23, 30, 0).getTime()
  const daytimeTs = new Date(2026, 11, 12, 14, 0, 0).getTime()
  const night = track('night', '深夜民谣', '夜歌手', '深夜民谣')
  const profile = recommendation.buildUserProfile([signal(night, lateNightTs, { isFavorite: true })], { now: lateNightTs, timeBucket: 'late_night' })
  const candidate = track('candidate', '夜晚的民谣', '陌生歌手', '深夜民谣')
  const nightScored = recommendation.scoreCandidate(candidate, profile, { now: lateNightTs, timeBucket: 'late_night' })
  const dayScored = recommendation.scoreCandidate(candidate, profile, { now: daytimeTs, timeBucket: 'daytime' })
  assert.ok(nightScored.breakdown.timeScene > 0)
  assert.ok(nightScored.breakdown.timeScene > dayScored.breakdown.timeScene)
})

test('高赞歌单共现协同过滤', () => {
  const profile = recommendation.buildUserProfile([signal(track('seed', '种子', '甲', '华语摇滚'), now, { isFavorite: true })], { now })
  const context = { hits: 3, bestRank: 0, channels: new Set(['playlist_cooccurrence']), cooccurrenceCount: 3, cooccurrenceScore: 8, cooccurrenceSeedNames: ['种子'], cooccurrencePlaylistCount: 3, sourcePlaylistNames: ['精选歌单'], isNostalgia: false, isExploration: false }
  const scored = recommendation.scoreCandidate(track('co', '协同歌曲', '乙', '华语摇滚'), profile, { context, now })
  assert.ok(scored.breakdown.cooccurrence > 0)
  assert.match(recommendation.getRecommendationReasons(scored, profile)[0].text, /同现 3 个精选歌单/)
})

test('负反馈硬过滤与软降权', () => {
  const disliked = track('bad', '不想听', '讨厌歌手', '电子')
  const profile = recommendation.buildUserProfile([signal(track('seed2', '种子', '喜欢歌手', '摇滚'), now)], {
    now,
    feedback: { dislikedTrackIds: ['bad'], dislikedArtists: { '讨厌歌手': { name: '讨厌歌手', weight: 4, updatedAt: now } }, skippedTracks: {}, recentImpressions: {}, updatedAt: now },
  })
  const hard = recommendation.rankCandidates([disliked], profile)
  assert.equal(hard.length, 0)
  const soft = recommendation.scoreCandidate(track('soft', '另一首', '讨厌歌手', '电子'), profile, { now })
  const neutral = recommendation.scoreCandidate(track('neutral', '另一首', '普通歌手', '电子'), profile, { now })
  assert.ok(soft.breakdown.negativePenalty > neutral.breakdown.negativePenalty)
})

test('版本质检降权与用户偏好豁免', () => {
  const original = track('o', '歌曲', '歌手', '华语')
  const dj = track('d', '歌曲 DJ Remix', '歌手', '华语')
  const neutralProfile = recommendation.buildUserProfile([signal(original, now)], { now })
  const neutral = recommendation.scoreCandidate(dj, neutralProfile, { now })
  assert.ok(neutral.breakdown.versionPenalty > 0)
  const preferredProfile = recommendation.buildUserProfile([signal(track('djseed', '歌曲 DJ Remix', '歌手', '华语'), now, { isFavorite: true })], { now })
  const preferred = recommendation.scoreCandidate(dj, preferredProfile, { now })
  assert.equal(preferred.breakdown.versionPenalty, 0)
})

test('MMR 打散、跨源去重与日推节奏编排', () => {
  const profile = recommendation.buildUserProfile([signal(track('seed3', '种子', '熟悉歌手', '华语摇滚'), now, { isFavorite: true })], { now })
  const tracks = [
    track('same-a', '同名', '熟悉歌手', '专辑一'),
    track('same-b', '同名', '熟悉歌手', '专辑一', { source: 'tx' }),
    track('same-c', '第三首', '熟悉歌手', '专辑一'),
    track('other-a', '另一首', '陌生歌手 A', '专辑二'),
    track('other-b', '再一首', '陌生歌手 B', '专辑三'),
    track('explore', '新声电子', '新歌手', '电子专辑'),
  ]
  const ranked = recommendation.rankCandidates(tracks, profile, { explorationIds: new Set(['explore']), now })
  const result = recommendation.rerankCandidates(ranked, { limit: 6, explorationRate: 0.2 })
  assert.equal(new Set(result.map(item => recommendation.getTrackDedupeKey(item.track))).size, result.length)
  assert.ok(result.filter(item => item.track.singer === '熟悉歌手').length <= 2)
  assert.ok(result.slice(0, 3).every(item => !item.isExploration))
})

test('FM 实时反馈调权与连续快切探索', () => {
  const a = track('fm-a', '民谣 A', '歌手 A', '民谣')
  const b = track('fm-b', '民谣 B', '歌手 A', '民谣')
  const c = track('fm-c', '电子 C', '歌手 C', '电子')
  const session = recommendation.createFMSession([a, b, c])
  recommendation.applyFMFeedback(session, { event: 'complete', track: a })
  assert.ok(session.state.artistBoosts['歌手a'] > 0)
  recommendation.applyFMFeedback(session, { event: 'skip_fast', track: a, elapsedSeconds: 10 })
  recommendation.applyFMFeedback(session, { event: 'skip_fast', track: b, elapsedSeconds: 10 })
  assert.equal(session.state.consecutiveSkips, 2)
  const queue = recommendation.rerankFMQueue([a, b, c], session)
  assert.equal(queue[0].id, 'fm-c')
})

test('冷启动兜底', async() => {
  const hot = track('hot', '热门歌曲', '新歌手', '热门华语')
  const provider = {
    searchSongs: async query => query === '热门歌曲' ? [hot] : [],
    getChartTracks: async() => [hot],
  }
  const result = await recommendation.recommendTracks([], provider, { now })
  assert.ok(result.length >= 1)
  assert.equal(result[0].track.id, 'hot')
})

test('shared sync merge 向后兼容与合并限长', () => {
  const local = { dislikeList: ['a'], searchHistory: ['old'], recommendationFeedback: { dislikedTrackIds: ['x'], dislikedArtists: {}, skippedTracks: {}, recentImpressions: {}, updatedAt: 1 }, updatedAt: 1 }
  const cloud = { dislikeList: ['b'], searchHistory: ['new'], updatedAt: 2 }
  const merged = merge.mergePreferences(local, cloud)
  assert.deepEqual(merged.dislikeList, ['a', 'b'])
  assert.deepEqual(merged.searchHistory, ['old', 'new'])
  assert.deepEqual(merged.recommendationFeedback.dislikedTrackIds, ['x'])
  const many = { dislikeList: [], searchHistory: [], recommendationFeedback: { dislikedTrackIds: Array.from({ length: 600 }, (_, index) => String(index)), dislikedArtists: {}, skippedTracks: {}, recentImpressions: {}, updatedAt: 3 }, updatedAt: 3 }
  assert.equal(merge.mergePreferences(many, many).recommendationFeedback.dislikedTrackIds.length, 500)
})

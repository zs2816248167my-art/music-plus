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
  const localMode = { dislikeList: [], searchHistory: [], recommendationFeedback: { mode: 'taste', dislikedTrackIds: [], dislikedArtists: {}, skippedTracks: {}, recentImpressions: {}, updatedAt: 10 }, updatedAt: 10 }
  const cloudMode = { dislikeList: [], searchHistory: [], recommendationFeedback: { mode: 'discovery', dislikedTrackIds: [], dislikedArtists: {}, skippedTracks: {}, recentImpressions: {}, updatedAt: 20 }, updatedAt: 20 }
  assert.equal(merge.mergePreferences(localMode, cloudMode).recommendationFeedback.mode, 'discovery')
})

test('单曲听歌不无脑推同歌手：过滤歌手合集、启用真相似与官方标签反哺、三档模式硬配额生效', async() => {
  const seedTrack = track('287035', '我不难过', '孙燕姿', '未完成')
  const sameArtistPool = Array.from({ length: 12 }, (_, i) => track(`syz-${i}`, `孙燕姿歌曲${i}`, '孙燕姿', `专辑${i}`))
  const simiCrossArtist = [
    track('sim-1', '阴天', '莫文蔚', '你可以'),
    track('sim-2', '岁月神偷', '金玟岐', '岁月神偷'),
    track('sim-3', '还是分开', '张叶蕾', '还是分开'),
    track('sim-4', '侧脸', '于果', '侧脸'),
    track('sim-5', '后来', '刘若英', '我等你'),
    track('sim-6', '可惜不是你', '梁静茹', '丝路'),
  ]
  const playlistTracksGood = [
    track('pl-1', '忽然之间', '莫文蔚', '就是莫文蔚'),
    track('pl-2', '体面', '于文文', '体面'),
    track('pl-3', '追光者', '岑宁儿', '夏至未至'),
    track('pl-4', '说散就散', '袁娅维', '说散就散'),
    track('pl-5', '小幸运', '田馥甄', '我的少女时代'),
    track('pl-6', '匆匆那年', '王菲', '匆匆那年'),
    track('pl-7', '淘汰', '陈奕迅', '认了吧'),
    track('pl-8', '红豆', '王菲', '唱游'),
    track('pl-9', '演员', '薛之谦', '绅士'),
    track('pl-10', '晴天', '周杰伦', '叶惠美'),
  ]
  const provider = {
    searchSongs: async query => query.includes('孙燕姿')
      ? sameArtistPool
      : Array.from({ length: 12 }, (_, i) => track(`scene-${query}-${i}`, `跨歌手曲目${i}`, `跨界歌手${i}`, '精选合辑')),
    getSimilarSongs: async() => simiCrossArtist,
    getSimilarPlaylists: async() => [
      { id: 'artist-all', source: 'wy', name: '孙燕姿全集精选50首', playCount: 9_000_000, tags: ['华语', '流行'] },
      { id: 'hidden-artist-only', source: 'wy', name: '华语好歌', playCount: 8_000_000, tags: ['华语', '怀旧'] },
      { id: 'real-comp', source: 'wy', name: '经典华语神仙打架年代', playCount: 5_000_000, tags: ['华语', '流行', '怀旧', '伤感'] },
    ],
    getPlaylistTracks: async pl => pl.id === 'hidden-artist-only' ? sameArtistPool : playlistTracksGood,
    getChartTracks: async() => Array.from({ length: 12 }, (_, i) => track(`chart-${i}`, `热榜新歌${i}`, `热榜歌手${i}`, '热榜')),
  }

  const balanced = await recommendation.recommendTracks([signal(seedTrack, now, { isFavorite: true })], provider, { now, mode: 'balanced', limit: 30 })
  const discovery = await recommendation.recommendTracks([signal(seedTrack, now, { isFavorite: true })], provider, { now, mode: 'discovery', limit: 30 })
  const taste = await recommendation.recommendTracks([signal(seedTrack, now, { isFavorite: true })], provider, { now, mode: 'taste', limit: 30 })

  assert.ok(balanced.length >= 18)
  assert.ok(balanced.filter(item => item.track.singer === '孙燕姿').length <= 2, '单曲少历史均衡模式种子歌手不得超过 2 首')
  assert.ok(discovery.filter(item => item.track.singer === '孙燕姿').length <= 1, '大胆破圈模式单曲种子歌手不得超过 1 首')
  assert.ok(taste.filter(item => item.track.singer === '孙燕姿').length <= 3, '贴近口味模式单曲种子歌手不得超过 3 首')
  assert.ok(balanced.slice(0, 3).some(item => item.track.singer !== '孙燕姿' && item.primaryChannel === 'similar_song'))
  assert.ok(balanced.some(item => item.reasons.some(r => /与你常听的《我不难过》听感相似/.test(r.text))))
  assert.ok(balanced.every(item => item.reasons.every(r => !/《孙燕姿》/.test(r.text))))
})

test('FM 跨批次歌手冷却与滚动窗口限制', () => {
  const candidates = [
    track('s1', '种子歌手歌1', '周杰伦', '专辑1'),
    track('s2', '种子歌手歌2', '周杰伦', '专辑2'),
    track('s3', '种子歌手歌3', '周杰伦', '专辑3'),
    track('s4', '种子歌手歌4', '周杰伦', '专辑4'),
    ...Array.from({ length: 14 }, (_, i) => track(`x-${i}`, `跨歌手${i}`, `歌手${i}`, `专${i}`)),
  ]
  const session = recommendation.createFMSession(candidates, {
    state: {
      mode: 'balanced',
      seedArtistKeys: ['周杰伦'],
      recentArtists: ['周杰伦', '歌手0', '歌手1'],
      artistBoosts: { 周杰伦: 1.8 },
    },
  })
  const ordered = recommendation.rerankFMQueue(session, { limit: 15, mode: 'balanced', seedArtistKeys: ['周杰伦'], isSparseHistory: true })
  assert.notEqual(ordered[0].singer, '周杰伦', '冷却窗口内的歌手不得排在下一批首位')
  assert.ok(ordered.filter(t => t.singer === '周杰伦').length <= 2, '滚动 15 首内少历史种子歌手最多 2 首')
  for (let i = 1; i < ordered.length; i++) {
    assert.notEqual(ordered[i].singer, ordered[i - 1].singer, 'FM 队列相邻两首不得同歌手')
  }
})

test('规范化保持全角兼容字符 NFKC 语义，同时对常规中英文跳过热路径 ICU 调用', () => {
  assert.equal(recommendation.normalizeText('ＡＢＣ　１２３（Live）'), 'abc123live')
  assert.equal(recommendation.normalizeText('Café 晴天'), 'café晴天')
  assert.deepEqual(recommendation.extractTokens('ＡＢＣ 晴天').sort(), ['abc', '天', '晴', '晴天'].sort())
})

test('350 首候选精排与重排避免热路径重复 NFKC/toLocaleLowerCase 并保持低延迟', () => {
  const signals = Array.from({ length: 120 }, (_, i) => signal(
    track(`s-${i}`, `经典华语流行夜曲故事第${i}首 (Live)`, `歌手甲${i % 15}、歌手乙${i % 7}`, `回忆深夜治愈精选专辑${i % 20}`, { interval: '04:12' }),
    now - i * 3600_000 * 6,
    { isFavorite: i < 40 },
  ))
  const candidates = Array.from({ length: 350 }, (_, i) => track(
    `c-${i}`,
    `候选跨歌手华语伤感治愈歌曲标题${i}号`,
    `新歌手${i % 90}、搭档${i % 30}`,
    `温柔夜晚电台精选集${i % 50}`,
    { interval: '03:58' },
  ))
  const contexts = new Map(candidates.map((t, i) => [recommendation.getTrackDedupeKey(t), {
    hits: (i % 3) + 1,
    bestRank: i % 15,
    channels: new Set(['similar_song', 'playlist_cooccurrence']),
    cooccurrenceCount: (i % 4) + 1,
    cooccurrenceScore: 2.5,
    cooccurrenceSeedNames: ['种子1'],
    cooccurrencePlaylistCount: 2,
    sourcePlaylistNames: ['深夜华语'],
    similarSeedNames: ['种子1'],
    similarScore: 1.2,
    sourceTags: ['华语', '治愈', '夜晚'],
    isSeedArtist: i % 7 === 0,
    isNostalgia: false,
    isExploration: i % 5 === 0,
  }]))

  let normCount = 0
  let localeCount = 0
  const origNorm = String.prototype.normalize
  const origLocale = String.prototype.toLocaleLowerCase
  // eslint-disable-next-line no-extend-native
  String.prototype.normalize = function(...args) { normCount++; return origNorm.apply(this, args) }
  // eslint-disable-next-line no-extend-native
  String.prototype.toLocaleLowerCase = function(...args) { localeCount++; return origLocale.apply(this, args) }
  let elapsedMs = 0
  let reranked = []
  try {
    const start = performance.now()
    const profile = recommendation.buildUserProfile(signals, { now })
    const ranked = recommendation.rankCandidates(candidates, profile, { now, contexts })
    reranked = recommendation.rerankCandidates(ranked, {
      limit: 20,
      mode: 'balanced',
      seedArtistKeys: profile.seedArtistKeys,
      explorationRate: profile.explorationRate,
    })
    elapsedMs = performance.now() - start
  } finally {
    // eslint-disable-next-line no-extend-native
    String.prototype.normalize = origNorm
    // eslint-disable-next-line no-extend-native
    String.prototype.toLocaleLowerCase = origLocale
  }

  assert.equal(reranked.length, 20)
  assert.equal(localeCount, 0, `热路径不得调用 toLocaleLowerCase，实际调用 ${localeCount} 次`)
  assert.ok(normCount < 100, `常规中英文热路径 normalize 调用应极低，实际 ${normCount} 次`)
  assert.ok(elapsedMs < 120, `350 候选端到端精排重排应远低于 120ms，实际 ${elapsedMs.toFixed(1)}ms`)

  // 验证非整数 minArtistGap 不触发数组小数下标崩溃（Codex 红队 P1 回归保护）
  const fractionalGapResult = recommendation.rerankCandidates(reranked, { limit: 10, minArtistGap: 2.5 })
  assert.equal(fractionalGapResult.length, 10)
})

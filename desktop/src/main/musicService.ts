import { createCipheriv, createHash } from 'node:crypto'
import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { extname, resolve } from 'node:path'
import type { AudioQuality, ArtistAlbumItem, ArtistDetailResult, ChartInfo, CommentItem, CommentPageResult, FMNextResult, OfficialSongInfo, OnlineMusicSource, PlaylistCard, PlaylistDetailResult, PlaylistTagGroup, PlaylistTagItem, RecommendationFeedbackPayload, RecommendationMode, RecommendResult, ResolveResult, SearchResult, Track } from '../shared/ipcTypes'
import { applyFMFeedback, buildUserProfile, createEmptyFeedbackState, createFMSession, getTimeBucket, getTrackDedupeKey, normalizeRecommendationMode, parsePlayCount, recommendPlaylists, recommendTracks, recordFeedbackAction, recordFMRecentArtists, rerankFMQueue, type CanonicalPlaylist, type CanonicalTrack, type FMSession, type ListeningSignal, type RecommendationProvider } from '../../../shared/recommendation'
import { computeListeningReport, inferTrackLanguage, inferTrackStyles } from './listeningStats'
import type { Store } from './storage'
import type { UserApiManager } from './userApiSandbox'
import { isEncryptedAudioUrl, type AudioProxy, type PrefetchCacheContext } from './audioProxy'
export { isEncryptedAudioUrl } from './audioProxy'
import { buildAudioLogicalKey, type AudioDiskCache } from './audioDiskCache'
import { SourceHealthTracker } from './sourceHealth'
import { SWRCache } from './cache'
import { readTrackMetadata } from '../shared/trackMetadata'

declare const require: NodeRequire

const yin_yue_sdk = require('./sdkBundle.cjs') as {
  sdkSources: Record<string, any>
  BUILTIN_USER_API_ID: string
  rankMusicVersions: (track: Track, candidates: Track[]) => Track[]
  getMusicIdentity: (track: Track) => unknown
  musicVersionScore: (track: Track, candidate: Track) => number
}

const sdk_ping_tai_biao = yin_yue_sdk.sdkSources
const zai_xian_ping_tai_lie_biao = ['kw', 'kg', 'tx', 'wy', 'mg'] as const
const yin_zhi_you_xian_shun_xu: Record<AudioQuality, AudioQuality[]> = {
  '128k': ['128k', '320k', 'flac', 'flac24bit'],
  '320k': ['320k', '128k', 'flac', 'flac24bit'],
  flac: ['flac', '320k', '128k', 'flac24bit'],
  flac24bit: ['flac24bit', 'flac', '320k', '128k'],
}

const zhuan_zi_fu_chuan = (shu_zhi: unknown): string => shu_zhi == null ? '' : String(shu_zhi)

const shi_zai_xian_ping_tai = (lai_yuan: unknown): lai_yuan is OnlineMusicSource =>
  typeof lai_yuan === 'string' && (zai_xian_ping_tai_lie_biao as readonly string[]).includes(lai_yuan)

const gui_fan_lu_jing_jian = (wen_jian_lu_jing: string): string => {
  const jue_dui_lu_jing = resolve(wen_jian_lu_jing)
  return process.platform === 'win32' ? jue_dui_lu_jing.toLowerCase() : jue_dui_lu_jing
}

const tui_dao_tong_ming_ge_ci_lu_jing = (yin_pin_lu_jing: string): string => {
  const kuo_zhan = extname(yin_pin_lu_jing)
  return kuo_zhan ? `${yin_pin_lu_jing.slice(0, -kuo_zhan.length)}.lrc` : `${yin_pin_lu_jing}.lrc`
}

const du_qu_tong_ming_ge_ci_wen_jian = async (yin_pin_lu_jing?: string): Promise<string> => {
  if (!yin_pin_lu_jing) return ''
  const ge_ci_lu_jing = tui_dao_tong_ming_ge_ci_lu_jing(yin_pin_lu_jing)
  if (!existsSync(ge_ci_lu_jing)) return ''
  try {
    const nei_rong = await readFile(ge_ci_lu_jing, 'utf8')
    return nei_rong.replace(/^\uFEFF/, '').trim()
  } catch {
    return ''
  }
}

const ben_di_ri_qi = (shi_jian_chuo: number): string => {
  const ri_qi = new Date(shi_jian_chuo)
  const yue_fen = String(ri_qi.getMonth() + 1).padStart(2, '0')
  const ri_hao = String(ri_qi.getDate()).padStart(2, '0')
  return `${ri_qi.getFullYear()}-${yue_fen}-${ri_hao}`
}

const zhuan_gui_fan_qu_mu = (qu_mu: Track): CanonicalTrack => ({
  id: String(qu_mu.id),
  source: String(qu_mu.source),
  name: qu_mu.name,
  singer: qu_mu.singer,
  albumName: qu_mu.albumName,
  interval: qu_mu.interval,
  img: qu_mu.img,
  raw: qu_mu,
})

const zhuan_zhuo_mian_qu_mu = (qu_mu: CanonicalTrack): Track => ({ ...(qu_mu.raw && typeof qu_mu.raw === 'object' ? qu_mu.raw as Track : {}), id: String(qu_mu.id), source: qu_mu.source, name: qu_mu.name, singer: qu_mu.singer, albumName: qu_mu.albumName, interval: qu_mu.interval == null ? undefined : String(qu_mu.interval), img: qu_mu.img })

const zhuan_gui_fan_ge_dan = (ge_dan_shu_ju: PlaylistCard & { tags?: string[] }): CanonicalPlaylist => ({
  id: ge_dan_shu_ju.id,
  source: ge_dan_shu_ju.source,
  name: ge_dan_shu_ju.name,
  author: ge_dan_shu_ju.author,
  desc: ge_dan_shu_ju.desc,
  cover: ge_dan_shu_ju.cover,
  playCount: parsePlayCount(ge_dan_shu_ju.playCount),
  total: ge_dan_shu_ju.total,
  tags: Array.isArray(ge_dan_shu_ju.tags) ? ge_dan_shu_ju.tags : undefined,
  raw: ge_dan_shu_ju,
})

export function buildSignalsFromState(zhuang_tai: Store): ListeningSignal[] {
  const an_jian_suo_yin = new Map<string, ListeningSignal>()
  const que_bao_xin_hao = (qu_mu: Track, bo_fang_shi_jian = 0): ListeningSignal => {
    const jian_ming = `${qu_mu.source}:${qu_mu.id}`
    const yi_cun_xiang = an_jian_suo_yin.get(jian_ming)
    if (yi_cun_xiang) return yi_cun_xiang
    const shu_zhi: ListeningSignal = {
      track: zhuan_gui_fan_qu_mu(qu_mu),
      playedAt: bo_fang_shi_jian || qu_mu.playedAt || 0,
      playCount: 0,
      listenedSeconds: 0,
      measuredSessions: 0,
      measuredListenedSeconds: 0,
      listenedRatioTotal: 0,
      completedCount: 0,
    }
    an_jian_suo_yin.set(jian_ming, shu_zhi)
    return shu_zhi
  }
  for (const qu_mu of zhuang_tai.recentTracks ?? []) {
    const ting_ge_xin_hao = que_bao_xin_hao(qu_mu, qu_mu.playedAt)
    ting_ge_xin_hao.playCount = Math.max(ting_ge_xin_hao.playCount ?? 0, 1)
    ting_ge_xin_hao.playedAt = Math.max(ting_ge_xin_hao.playedAt, qu_mu.playedAt ?? 0)
  }
  for (const ting_ge_shi_jian of zhuang_tai.listeningEvents ?? []) {
    const qu_mu = normalizeTrack({ id: ting_ge_shi_jian.trackId, name: ting_ge_shi_jian.name, singer: ting_ge_shi_jian.singer, albumName: ting_ge_shi_jian.albumName, source: ting_ge_shi_jian.source, interval: ting_ge_shi_jian.interval, img: ting_ge_shi_jian.img }, ting_ge_shi_jian.source)
    const ting_ge_xin_hao = que_bao_xin_hao(qu_mu, ting_ge_shi_jian.playedAt)
    const shi_ting_miao = Math.max(0, Number(ting_ge_shi_jian.durationSec) || 0)
    ting_ge_xin_hao.playCount = (ting_ge_xin_hao.playCount ?? 0) + 1
    ting_ge_xin_hao.measuredSessions = (ting_ge_xin_hao.measuredSessions ?? 0) + 1
    ting_ge_xin_hao.listenedSeconds = (ting_ge_xin_hao.listenedSeconds ?? 0) + shi_ting_miao
    ting_ge_xin_hao.measuredListenedSeconds = (ting_ge_xin_hao.measuredListenedSeconds ?? 0) + shi_ting_miao
    ting_ge_xin_hao.playedAt = Math.max(ting_ge_xin_hao.playedAt, ting_ge_shi_jian.playedAt || 0)
    const shi_chang_miao_shu = jie_xi_shi_chang_miao_shu(qu_mu.interval)
    const dan_ci_bi_li = shi_chang_miao_shu > 0 ? Math.min(1, shi_ting_miao / shi_chang_miao_shu) : (shi_ting_miao >= 90 ? 1 : shi_ting_miao / 180)
    ting_ge_xin_hao.listenedRatioTotal = (ting_ge_xin_hao.listenedRatioTotal ?? 0) + Math.max(0, dan_ci_bi_li)
    if (shi_chang_miao_shu > 0 && shi_ting_miao >= shi_chang_miao_shu * 0.8) ting_ge_xin_hao.completedCount = (ting_ge_xin_hao.completedCount ?? 0) + 1
  }
  const xi_huan_lie_biao = zhuang_tai.lists?.love ?? []
  const xi_huan_ji_he = new Set(xi_huan_lie_biao.map(qu_mu => `${qu_mu.source}:${qu_mu.id}`))
  const mo_ren_shou_cang_shi_jian = Date.now() - 86_400_000
  for (const qu_mu of xi_huan_lie_biao) {
    const jian_ming = `${qu_mu.source}:${qu_mu.id}`
    if (!an_jian_suo_yin.has(jian_ming)) {
      const ting_ge_xin_hao = que_bao_xin_hao(qu_mu, qu_mu.playedAt || mo_ren_shou_cang_shi_jian)
      ting_ge_xin_hao.playCount = 1
      ting_ge_xin_hao.listenedSeconds = 120
    }
  }
  const ge_dan_qu_mu_jian_ji = new Set<string>()
  for (const lie_biao of Object.entries(zhuang_tai.lists ?? {})) {
    if (lie_biao[0] === 'love' || lie_biao[0] === 'default' || lie_biao[0] === 'temp') continue
    for (const qu_mu of lie_biao[1] ?? []) ge_dan_qu_mu_jian_ji.add(`${qu_mu.source}:${qu_mu.id}`)
  }
  for (const ting_ge_xin_hao of an_jian_suo_yin.values()) {
    const jian_ming = `${ting_ge_xin_hao.track.source}:${ting_ge_xin_hao.track.id}`
    ting_ge_xin_hao.isFavorite = xi_huan_ji_he.has(jian_ming)
    ting_ge_xin_hao.inUserPlaylist = ge_dan_qu_mu_jian_ji.has(jian_ming)
    // 仅有 recentTracks 而无 listeningEvents 的历史条目补一个保守完播估算，避免被误判为 0s 快切
    if ((ting_ge_xin_hao.measuredSessions ?? 0) === 0 && (ting_ge_xin_hao.listenedSeconds ?? 0) === 0 && (ting_ge_xin_hao.playCount ?? 0) > 0) {
      ting_ge_xin_hao.listenedSeconds = 90
    }
  }
  return [...an_jian_suo_yin.values()].sort((qian_xiang, hou_xiang) => hou_xiang.playedAt - qian_xiang.playedAt)
}

const jie_xi_shi_chang_miao_shu = (shu_zhi: string | number | undefined): number => {
  if (typeof shu_zhi === 'number') return Number.isFinite(shu_zhi) ? shu_zhi : 0
  const fen_duan_lie_biao = String(shu_zhi ?? '').split(':').map(Number)
  if (!fen_duan_lie_biao.length || fen_duan_lie_biao.some(fen_duan => !Number.isFinite(fen_duan))) return 0
  return fen_duan_lie_biao.reduce((zong_shu, fen_duan) => zong_shu * 60 + fen_duan, 0)
}

const jie_bao_shu_ju = (shu_zhi: any): any => shu_zhi?.data ?? shu_zhi?.result ?? shu_zhi

export function parsePlaylistInput(shu_ru_nei_rong: string, hou_bei_ping_tai: OnlineMusicSource = 'wy'): { source: OnlineMusicSource; id: string } | null {
  const shu_zhi = String(shu_ru_nei_rong ?? '').trim()
  if (!shu_zhi) return null
  if (/^\d+$/.test(shu_zhi)) return { source: hou_bei_ping_tai, id: shu_zhi }
  let di_zhi: URL
  try { di_zhi = new URL(shu_zhi) } catch { return null }
  const zhu_ji_ming = di_zhi.hostname.toLowerCase()
  const lai_yuan: OnlineMusicSource | null = zhu_ji_ming.includes('163.com') ? 'wy' : zhu_ji_ming.includes('y.qq.com') || zhu_ji_ming.includes('qq.com') ? 'tx' : zhu_ji_ming.includes('kuwo.cn') ? 'kw' : zhu_ji_ming.includes('kugou.com') ? 'kg' : zhu_ji_ming.includes('migu.cn') ? 'mg' : null
  if (!lai_yuan) return null
  const mao_dian_cha_xun = di_zhi.hash.includes('?') ? new URLSearchParams(di_zhi.hash.slice(di_zhi.hash.indexOf('?') + 1)) : null
  const cha_xun_biao_shi = di_zhi.searchParams.get('id') || di_zhi.searchParams.get('playlistId') || di_zhi.searchParams.get('listid') || mao_dian_cha_xun?.get('id') || mao_dian_cha_xun?.get('playlistId') || mao_dian_cha_xun?.get('listid')
  const zu_he_lu_jing = `${di_zhi.pathname} ${di_zhi.hash}`
  const lu_jing_pi_pei = zu_he_lu_jing.match(/(?:playlist|playlist_detail|list|songlist)[\\/_-]?(\d+)/i)
  const biao_shi_biao_shi_11 = cha_xun_biao_shi || lu_jing_pi_pei?.[1] || zu_he_lu_jing.match(/(\d{4,})/)?.[1]
  return biao_shi_biao_shi_11 ? { source: lai_yuan, id: biao_shi_biao_shi_11 } : null
}

export function normalizeTrack(yuan_shi_shu_ju: any, lai_yuan: string): Track {
  const yuan_shu_ju = yuan_shi_shu_ju?.meta && typeof yuan_shi_shu_ju.meta === 'object' ? yuan_shi_shu_ju.meta : {}
  const shu_zhi = { ...yuan_shu_ju, ...(yuan_shi_shu_ju ?? {}) }
  const ge_qu_mei_ti_biao_shi = shu_zhi.songmid ?? yuan_shu_ju.songId ?? shu_zhi.songId ?? shu_zhi.id
  const biao_shi_biao_shi_10 = zhuan_zi_fu_chuan(shu_zhi.id ?? (ge_qu_mei_ti_biao_shi ? `${lai_yuan}_${ge_qu_mei_ti_biao_shi}` : shu_zhi.hash ?? yuan_shu_ju.id))
  const { picUrl: tu_pian_di_zhi, ...yuan_shu_ju_2 } = readTrackMetadata(shu_zhi, shu_zhi.source ?? lai_yuan)
  const yin_zhi_shu_zu = shu_zhi.types ?? yuan_shu_ju.qualitys ?? []
  const yin_zhi_ying_she = shu_zhi._types ?? yuan_shu_ju._qualitys ?? {}
  const qu_mu: Track = {
    ...yuan_shi_shu_ju,
    id: biao_shi_biao_shi_10 || `${lai_yuan}:${zhuan_zi_fu_chuan(shu_zhi.name ?? shu_zhi.songname)}`,
    songmid: ge_qu_mei_ti_biao_shi,
    source: shu_zhi.source ?? lai_yuan,
    ...yuan_shu_ju_2,
    albumMid: shu_zhi.albumMid ?? yuan_shu_ju.albumMid,
    hash: shu_zhi.hash ?? yuan_shu_ju.hash,
    strMediaMid: shu_zhi.strMediaMid ?? yuan_shu_ju.strMediaMid,
    songId: shu_zhi.songId ?? yuan_shu_ju.id,
    copyrightId: shu_zhi.copyrightId ?? yuan_shu_ju.copyrightId,
    lrcUrl: shu_zhi.lrcUrl ?? yuan_shu_ju.lrcUrl,
    mrcUrl: shu_zhi.mrcUrl ?? yuan_shu_ju.mrcUrl,
    trcUrl: shu_zhi.trcUrl ?? yuan_shu_ju.trcUrl,
    types: yin_zhi_shu_zu,
    _types: yin_zhi_ying_she,
    meta: {
      ...yuan_shu_ju,
      songId: ge_qu_mei_ti_biao_shi,
      albumName: yuan_shu_ju_2.albumName,
      picUrl: tu_pian_di_zhi,
      albumId: yuan_shu_ju_2.albumId,
      albumMid: shu_zhi.albumMid ?? yuan_shu_ju.albumMid,
      qualitys: shu_zhi.qualitys ?? yin_zhi_shu_zu,
      _qualitys: shu_zhi._qualitys ?? yin_zhi_ying_she,
      hash: shu_zhi.hash ?? yuan_shu_ju.hash,
      strMediaMid: shu_zhi.strMediaMid ?? yuan_shu_ju.strMediaMid,
      id: shu_zhi.songId ?? yuan_shu_ju.id,
      copyrightId: shu_zhi.copyrightId ?? yuan_shu_ju.copyrightId,
      lrcUrl: shu_zhi.lrcUrl ?? yuan_shu_ju.lrcUrl,
      mrcUrl: shu_zhi.mrcUrl ?? yuan_shu_ju.mrcUrl,
      trcUrl: shu_zhi.trcUrl ?? yuan_shu_ju.trcUrl,
    },
  }
  return qu_mu
}

const gui_fan_lie_biao = (tiao_mu_lie_biao: any[], lai_yuan: string): Track[] => tiao_mu_lie_biao.map(tiao_mu => normalizeTrack(tiao_mu, lai_yuan))

const ge_shi_hua_ge_dan = (tiao_mu: any, lai_yuan: string): PlaylistCard => ({
  id: zhuan_zi_fu_chuan(tiao_mu.id ?? tiao_mu.rid),
  name: zhuan_zi_fu_chuan(tiao_mu.name ?? tiao_mu.title ?? '未命名歌单'),
  cover: zhuan_zi_fu_chuan(tiao_mu.cover ?? tiao_mu.img ?? tiao_mu.coverImgUrl ?? tiao_mu.picUrl ?? tiao_mu.imgurl),
  author: tiao_mu.author ?? tiao_mu.creator?.nickname,
  playCount: tiao_mu.playCount ?? tiao_mu.play_count,
  total: tiao_mu.total ?? tiao_mu.trackCount,
  desc: tiao_mu.desc ?? tiao_mu.description,
  source: lai_yuan as PlaylistCard['source'],
})

const gui_fan_xiang_ying = (shu_zhi: any, lai_yuan: string): { list: Track[]; total: number; page: number; limit: number } => {
  const qing_qiu_ti = jie_bao_shu_ju(shu_zhi) ?? {}
  const lie_biao = qing_qiu_ti.list ?? qing_qiu_ti.songs ?? qing_qiu_ti.tracks ?? qing_qiu_ti.data?.list ?? []
  return { list: gui_fan_lie_biao(Array.isArray(lie_biao) ? lie_biao : [], lai_yuan), total: Number(qing_qiu_ti.total ?? qing_qiu_ti.totalCount ?? lie_biao.length), page: Number(qing_qiu_ti.page ?? 1), limit: Number(qing_qiu_ti.limit ?? 30) }
}

const ge_shi_hua_miao_shu = (miao_shu: number): string => {
  if (!Number.isFinite(miao_shu) || miao_shu <= 0) return '--/--'
  const qu_mu_yuan_su = Math.trunc(miao_shu / 60)
  const zi_fu_chuan = Math.trunc(miao_shu % 60)
  return `${String(qu_mu_yuan_su).padStart(2, '0')}:${String(zi_fu_chuan).padStart(2, '0')}`
}

const jia_mi_eapi_qing_qiu = (lu_jing: string, zai_he: Record<string, unknown>): string => {
  const wen_ben = JSON.stringify(zai_he)
  const zhai_yao = createHash('md5').update(`nobody${lu_jing}use${wen_ben}md5forencrypt`).digest('hex')
  const shu_ju = `${lu_jing}-36cd479b6b5-${wen_ben}-36cd479b6b5-${zhai_yao}`
  const jia_mi_qi = createCipheriv('aes-128-ecb', Buffer.from('e82ckenh8dichen8', 'utf8'), null)
  return Buffer.concat([jia_mi_qi.update(Buffer.from(shu_ju, 'utf8')), jia_mi_qi.final()]).toString('hex').toUpperCase()
}

const wang_yi_yun_sou_suo_hou_bei = async (guan_jian_ci: string, ye_ma: number): Promise<SearchResult> => {
  const xiang_ying = await fetch('https://interface.music.163.com/eapi/batch', {
    method: 'POST',
    headers: {
      'content-type': 'application/x-www-form-urlencoded',
      'user-agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/60.0.3112.90 Safari/537.36',
      origin: 'https://music.163.com',
      referer: 'https://music.163.com/',
    },
    body: new URLSearchParams({
      params: jia_mi_eapi_qing_qiu('/api/cloudsearch/pc', { s: guan_jian_ci, type: 1, limit: 30, offset: (ye_ma - 1) * 30, total: ye_ma === 1 }),
    }),
    signal: AbortSignal.timeout(15000),
  })
  if (!xiang_ying.ok) throw new Error(`网易云搜索失败（${xiang_ying.status}）`)
  const qing_qiu_ti = await xiang_ying.json() as any
  const jie_guo = qing_qiu_ti.result ?? qing_qiu_ti.data?.result ?? {}
  const ge_qu_lie_biao = Array.isArray(jie_guo.songs) ? jie_guo.songs : []
  const lie_biao = ge_qu_lie_biao.map((ge_qu_xiang: any) => {
    const yin_zhi_shu_zu: Array<{ type: string; size?: string }> = []
    const yin_zhi_ying_she: Record<string, { size?: string }> = {}
    if (ge_qu_xiang.hr) { yin_zhi_shu_zu.push({ type: 'flac24bit' }); yin_zhi_ying_she.flac24bit = {} }
    if (ge_qu_xiang.sq) { yin_zhi_shu_zu.push({ type: 'flac' }); yin_zhi_ying_she.flac = {} }
    if (ge_qu_xiang.h) { yin_zhi_shu_zu.push({ type: '320k' }); yin_zhi_ying_she['320k'] = {} }
    yin_zhi_shu_zu.push({ type: '128k' }); yin_zhi_ying_she['128k'] = {}
    return normalizeTrack({
      id: `wy_${ge_qu_xiang.id}`,
      songmid: ge_qu_xiang.id,
      songId: ge_qu_xiang.id,
      name: ge_qu_xiang.name,
      singer: ge_qu_xiang.ar?.map((tiao_mu: any) => tiao_mu.name).join('、'),
      albumName: ge_qu_xiang.al?.name,
      albumId: ge_qu_xiang.al?.id,
      img: ge_qu_xiang.al?.picUrl,
      interval: ge_qu_xiang.dt ? ge_shi_hua_miao_shu(Math.round(ge_qu_xiang.dt / 1000)) : undefined,
      types: yin_zhi_shu_zu,
      _types: yin_zhi_ying_she,
    }, 'wy')
  })
  return { list: lie_biao, total: Number(jie_guo.songCount ?? lie_biao.length), page: ye_ma, limit: 30, source: 'wy' }
}

const wang_yi_yun_ge_dan_hou_bei = async (biao_shi_biao_shi_9: string, ye_ma: number): Promise<PlaylistDetailResult> => {
  const xiang_ying = await fetch(`https://music.163.com/api/v6/playlist/detail?id=${encodeURIComponent(biao_shi_biao_shi_9)}&n=1000`, { headers: { 'user-agent': 'Mozilla/5.0', referer: 'https://music.163.com/' }, signal: AbortSignal.timeout(15000) })
  if (!xiang_ying.ok) throw new Error(`网易云歌单请求失败（${xiang_ying.status}）`)
  const qing_qiu_ti = await xiang_ying.json() as any
  const ge_dan_shu_ju = qing_qiu_ti.playlist
  if (!ge_dan_shu_ju) throw new Error('网易云未返回歌单详情')
  let qu_mu_lie_biao = Array.isArray(ge_dan_shu_ju.tracks) ? ge_dan_shu_ju.tracks : []
  const qu_mu_biao_shi_lie_biao: string[] = Array.isArray(ge_dan_shu_ju.trackIds) ? ge_dan_shu_ju.trackIds.map((tiao_mu: any) => zhuan_zi_fu_chuan(tiao_mu?.id ?? tiao_mu)).filter(Boolean) : []
  const qu_mu_biao_shi_ying_she = new Map<string, any>(qu_mu_lie_biao.map((ge_qu_xiang: any) => [zhuan_zi_fu_chuan(ge_qu_xiang?.id), ge_qu_xiang]))
  const que_shi_biao_shi_lie_biao = qu_mu_biao_shi_lie_biao.filter(biao_shi_biao_shi_8 => !qu_mu_biao_shi_ying_she.has(biao_shi_biao_shi_8))
  if (que_shi_biao_shi_lie_biao.length) {
    try {
      const xiang_qing_shu_ju = await fetch(`https://music.163.com/api/song/detail?ids=${encodeURIComponent(JSON.stringify(que_shi_biao_shi_lie_biao))}`, { headers: { 'user-agent': 'Mozilla/5.0', referer: 'https://music.163.com/' }, signal: AbortSignal.timeout(15000) })
      if (xiang_qing_shu_ju.ok) {
        const qing_qiu_ti = await xiang_qing_shu_ju.json() as any
        for (const ge_qu_xiang of Array.isArray(qing_qiu_ti.songs) ? qing_qiu_ti.songs : []) {
          const ge_qu_biao_shi_2 = zhuan_zi_fu_chuan(ge_qu_xiang?.id)
          if (ge_qu_biao_shi_2 && !qu_mu_biao_shi_ying_she.has(ge_qu_biao_shi_2)) qu_mu_biao_shi_ying_she.set(ge_qu_biao_shi_2, ge_qu_xiang)
        }
      }
    } catch {
      // 歌单已返回部分歌曲时保留可用结果。
    }
  }
  if (qu_mu_biao_shi_lie_biao.length) {
    const sheng_ming_biao_shi_lie_biao = new Set(qu_mu_biao_shi_lie_biao)
    qu_mu_lie_biao = qu_mu_biao_shi_lie_biao.flatMap(biao_shi_biao_shi_7 => qu_mu_biao_shi_ying_she.has(biao_shi_biao_shi_7) ? [qu_mu_biao_shi_ying_she.get(biao_shi_biao_shi_7)] : [])
      .concat(qu_mu_lie_biao.filter((ge_qu_xiang: any) => !sheng_ming_biao_shi_lie_biao.has(zhuan_zi_fu_chuan(ge_qu_xiang?.id))))
  }
  const mei_ye_tiao_shu = 1000
  return {
    list: gui_fan_lie_biao(qu_mu_lie_biao.slice((ye_ma - 1) * mei_ye_tiao_shu, ye_ma * mei_ye_tiao_shu), 'wy'),
    total: Number(ge_dan_shu_ju.trackCount ?? (qu_mu_biao_shi_lie_biao.length || qu_mu_lie_biao.length)),
    page: ye_ma,
    limit: mei_ye_tiao_shu,
    source: 'wy',
    info: { name: zhuan_zi_fu_chuan(ge_dan_shu_ju.name), cover: zhuan_zi_fu_chuan(ge_dan_shu_ju.coverImgUrl), desc: ge_dan_shu_ju.description, author: ge_dan_shu_ju.creator?.nickname, playCount: String(ge_dan_shu_ju.playCount ?? '') },
  }
}

export class MusicService {
  private readonly jie_kou_huan_cun: SWRCache<unknown>
  private readonly yin_pin_ci_pan_huan_cun?: AudioDiskCache
  private readonly yin_yuan_jian_kang: SourceHealthTracker
  private readonly jie_xi_huan_cun = new Map<string, { value: ResolveResult; expiresAt: number }>()
  private readonly jie_xi_dai_ci_biao = new Map<string, number>()
  private readonly jin_xing_zhong_jie_xi_biao = new Map<string, { promise: Promise<ResolveResult | null>; directOnly: boolean; wasAborted?: () => boolean }>()
  private readonly yu_re_kong_zhi_qi_biao = new Map<string, { controller: AbortController; priority: 'high' | 'normal' | 'low'; trackKey: string }>()
  private yu_re_bing_fa_shu = 0
  private readonly yu_re_deng_dai_dui_lie: Array<{
    priority: number
    key: string
    trackKey: string
    canceled: boolean
    resolve: (huo_de_cao: boolean) => void
  }> = []
  private fmSession: FMSession | null = null
  private man_you_ping_tai: OnlineMusicSource | null = null
  private man_you_hui_hua_id = 0
  private man_you_bu_chong_ji_he: Promise<void> | null = null
  private man_you_bu_chi_ren_wu: Promise<void> | null = null
  private readonly man_you_li_you_biao = new Map<string, string[]>()

  constructor(
    private readonly cun_chu: StoreLike,
    private readonly yin_yuan_guan_li_qi: UserApiManager,
    private readonly yin_pin_dai_li: AudioProxy,
    huan_cun_wen_jian_lu_jing?: string,
    yin_pin_ci_pan_huan_cun?: AudioDiskCache,
    yin_yuan_jian_kang?: SourceHealthTracker,
  ) {
    this.jie_kou_huan_cun = new SWRCache({ maxEntries: 512, diskPath: huan_cun_wen_jian_lu_jing })
    this.yin_pin_ci_pan_huan_cun = yin_pin_ci_pan_huan_cun
    this.yin_yuan_jian_kang = yin_yuan_jian_kang ?? new SourceHealthTracker()
  }

  async getApiCacheStats(): Promise<{ bytes: number }> {
    return { bytes: await this.jie_kou_huan_cun.getDiskSizeBytes() }
  }

  async clearCaches(): Promise<number> {
    this.jie_xi_huan_cun.clear()
    this.cancelAllPrefetch()
    return this.jie_kou_huan_cun.clearDisk()
  }

  getSourceHealth(): SourceHealthTracker {
    return this.yin_yuan_jian_kang
  }

  cancelPrefetch(qu_mu_huo_huan_cun_jian: string): void {
    if (!qu_mu_huo_huan_cun_jian) return
    for (const [huan_cun_jian, ren_wu_kong_zhi] of [...this.yu_re_kong_zhi_qi_biao.entries()]) {
      if (huan_cun_jian === qu_mu_huo_huan_cun_jian || ren_wu_kong_zhi.trackKey === qu_mu_huo_huan_cun_jian) {
        if (!ren_wu_kong_zhi.controller.signal.aborted) {
          const cuo_wu = new Error('预热已取消')
          cuo_wu.name = 'AbortError'
          ren_wu_kong_zhi.controller.abort(cuo_wu)
        }
        this.yu_re_kong_zhi_qi_biao.delete(huan_cun_jian)
      }
    }
    for (let suo_yin = this.yu_re_deng_dai_dui_lie.length - 1; suo_yin >= 0; suo_yin -= 1) {
      const deng_dai_xiang = this.yu_re_deng_dai_dui_lie[suo_yin]
      if (deng_dai_xiang.key === qu_mu_huo_huan_cun_jian || deng_dai_xiang.trackKey === qu_mu_huo_huan_cun_jian) {
        deng_dai_xiang.canceled = true
        this.yu_re_deng_dai_dui_lie.splice(suo_yin, 1)
        deng_dai_xiang.resolve(false)
      }
    }
  }

  private cancelAllPrefetch(): void {
    for (const ren_wu_kong_zhi of [...this.yu_re_kong_zhi_qi_biao.values()]) {
      if (!ren_wu_kong_zhi.controller.signal.aborted) {
        const cuo_wu = new Error('预热已清空')
        cuo_wu.name = 'AbortError'
        ren_wu_kong_zhi.controller.abort(cuo_wu)
      }
    }
    this.yu_re_kong_zhi_qi_biao.clear()
    while (this.yu_re_deng_dai_dui_lie.length > 0) {
      const deng_dai_xiang = this.yu_re_deng_dai_dui_lie.shift()
      if (deng_dai_xiang) {
        deng_dai_xiang.canceled = true
        deng_dai_xiang.resolve(false)
      }
    }
  }

  private qiang_zhan_di_you_yu_re(bao_liu_huan_cun_jian: string): void {
    // 前台点播抢占：取消其他低优/普通后台预热，但保留同曲在途预热以直接复用
    for (const [huan_cun_jian, ren_wu_kong_zhi] of [...this.yu_re_kong_zhi_qi_biao.entries()]) {
      if (huan_cun_jian === bao_liu_huan_cun_jian) continue
      if (ren_wu_kong_zhi.priority === 'low' || ren_wu_kong_zhi.priority === 'normal') {
        if (!ren_wu_kong_zhi.controller.signal.aborted) {
          const cuo_wu = new Error('被前台播放抢占取消')
          cuo_wu.name = 'AbortError'
          ren_wu_kong_zhi.controller.abort(cuo_wu)
        }
        this.yu_re_kong_zhi_qi_biao.delete(huan_cun_jian)
      }
    }
    for (let suo_yin = this.yu_re_deng_dai_dui_lie.length - 1; suo_yin >= 0; suo_yin -= 1) {
      const deng_dai_xiang = this.yu_re_deng_dai_dui_lie[suo_yin]
      if (deng_dai_xiang.key !== bao_liu_huan_cun_jian && deng_dai_xiang.priority <= 1) {
        deng_dai_xiang.canceled = true
        this.yu_re_deng_dai_dui_lie.splice(suo_yin, 1)
        deng_dai_xiang.resolve(false)
      }
    }
  }

  async warmup(lai_yuan: OnlineMusicSource = 'wy'): Promise<void> {
    await Promise.allSettled([
      this.hotSearch(lai_yuan),
      this.charts(lai_yuan),
      this.playlists(lai_yuan),
      this.playlistTags(lai_yuan),
    ])
  }

  async prefetchDetail(lai_yuan: OnlineMusicSource, lei_xing: 'playlist' | 'chartTracks', biao_shi_biao_shi_6: string): Promise<void> {
    if (!biao_shi_biao_shi_6) return
    if (lei_xing === 'playlist') await this.playlist(lai_yuan, biao_shi_biao_shi_6, 1)
    else await this.chartTracks(lai_yuan, biao_shi_biao_shi_6, 1)
  }

  private huan_cun_dui_xiang<T>(jian_ming: string, jia_zai_han_shu: () => Promise<T>, xin_xian_you_xiao_hao_miao: number, guo_qi_rong_ren_hao_miao: number, qiang_zhi_shua_xin = false, chi_jiu_hua = false): Promise<T> {
    return this.jie_kou_huan_cun.get(jian_ming, jia_zai_han_shu, { freshTtlMs: xin_xian_you_xiao_hao_miao, staleTtlMs: guo_qi_rong_ren_hao_miao, refresh: qiang_zhi_shua_xin, persist: chi_jiu_hua }) as Promise<T>
  }

  private du_qu_cun_chu(): Store {
    return this.cun_chu.getSnapshot?.() ?? this.cun_chu.get()
  }

  async playlists(lai_yuan: string, pai_xu_biao_shi_2?: string, ye_ma = 1, biao_qian_biao_shi_2?: string, xuan_xiang?: { refresh?: boolean }): Promise<{ list: PlaylistCard[]; sortList: Array<{ id: string; name: string }>; total: number; page: number }> {
    const jian_ming = `playlists:${lai_yuan}:${pai_xu_biao_shi_2 ?? ''}:${ye_ma}:${biao_qian_biao_shi_2 ?? ''}`
    return this.huan_cun_dui_xiang(jian_ming, () => this.ge_dan_lie_biao_xin_xian(lai_yuan, pai_xu_biao_shi_2, ye_ma, biao_qian_biao_shi_2), 5 * 60_000, 30 * 60_000, xuan_xiang?.refresh, true)
  }

  private async ge_dan_lie_biao_xin_xian(lai_yuan: string, pai_xu_biao_shi?: string, ye_ma = 1, biao_qian_biao_shi?: string): Promise<{ list: PlaylistCard[]; sortList: Array<{ id: string; name: string }>; total: number; page: number }> {
    const sdk_ping_tai = sdk_ping_tai_biao[lai_yuan]
    if (!sdk_ping_tai?.songList?.getList) throw new Error('音乐平台不支持歌单')
    const shi_ji_pai_xu_biao_shi = pai_xu_biao_shi ?? sdk_ping_tai.songList.sortList?.[0]?.id ?? 'hot'
    const jie_guo = await sdk_ping_tai.songList.getList(shi_ji_pai_xu_biao_shi, biao_qian_biao_shi ?? '', ye_ma)
    const qing_qiu_ti = jie_bao_shu_ju(jie_guo) ?? {}
    const yuan_shi_lie_biao = Array.isArray(qing_qiu_ti.list) ? qing_qiu_ti.list : []
    const pai_xu_lie_biao = (sdk_ping_tai.songList.sortList ?? qing_qiu_ti.sortList ?? []).map((tiao_mu: any) => ({ id: zhuan_zi_fu_chuan(tiao_mu.id ?? tiao_mu.tid), name: zhuan_zi_fu_chuan(tiao_mu.name) }))
    return { list: yuan_shi_lie_biao.map((tiao_mu: any) => ge_shi_hua_ge_dan(tiao_mu, lai_yuan)), sortList: pai_xu_lie_biao, total: Number(qing_qiu_ti.total ?? yuan_shi_lie_biao.length), page: ye_ma }
  }

  async hotSearch(lai_yuan: OnlineMusicSource, xuan_xiang?: { refresh?: boolean }): Promise<string[]> {
    return this.huan_cun_dui_xiang(`hotSearch:${lai_yuan}`, () => this.re_sou_xin_xian(lai_yuan), 15 * 60_000, 2 * 60 * 60_000, xuan_xiang?.refresh, true)
  }

  private async re_sou_xin_xian(lai_yuan: OnlineMusicSource): Promise<string[]> {
    const mu_biao_qu_mu = sdk_ping_tai_biao[lai_yuan]
    const hou_xuan_lie_biao: Array<() => Promise<any>> = []
    if (typeof mu_biao_qu_mu?.hotSearch?.getList === 'function') hou_xuan_lie_biao.push(() => mu_biao_qu_mu.hotSearch.getList())
    if (typeof mu_biao_qu_mu?.musicSearch?.hotSearch === 'function') hou_xuan_lie_biao.push(() => mu_biao_qu_mu.musicSearch.hotSearch())
    if (typeof mu_biao_qu_mu?.musicSearch?.getHotSearch === 'function') hou_xuan_lie_biao.push(() => mu_biao_qu_mu.musicSearch.getHotSearch())
    for (const zhi_xing_han_shu of hou_xuan_lie_biao) {
      try {
        const yuan_shi_shu_ju = await zhi_xing_han_shu()
        const deng_dai_jie_guo = yuan_shi_shu_ju?.promise ? await yuan_shi_shu_ju.promise : yuan_shi_shu_ju
        const shu_zhi = jie_bao_shu_ju(deng_dai_jie_guo)
        const lie_biao = Array.isArray(shu_zhi) ? shu_zhi : shu_zhi?.list ?? shu_zhi?.data ?? shu_zhi?.hotSearchList ?? []
        const ci_tiao_lie_biao = lie_biao.map((tiao_mu: any) => typeof tiao_mu === 'string' ? tiao_mu : zhuan_zi_fu_chuan(tiao_mu?.name ?? tiao_mu?.keyword ?? tiao_mu?.searchWord ?? tiao_mu?.first)).filter(Boolean)
        if (ci_tiao_lie_biao.length) return ci_tiao_lie_biao
      } catch { /* 尝试下一个兼容接口 */ }
    }
    return []
  }

  async tipSearch(guan_jian_ci: string, lai_yuan: OnlineMusicSource, xuan_xiang?: { refresh?: boolean }): Promise<string[]> {
    const qu_kong_bai_wen_ben = guan_jian_ci.trim()
    if (!qu_kong_bai_wen_ben) return []
    return this.huan_cun_dui_xiang(`tipSearch:${lai_yuan}:${qu_kong_bai_wen_ben.toLowerCase()}`, () => this.lian_xiang_xin_xian(qu_kong_bai_wen_ben, lai_yuan), 5 * 60_000, 20 * 60_000, xuan_xiang?.refresh)
  }

  private async lian_xiang_xin_xian(qu_kong_bai_wen_ben: string, lai_yuan: OnlineMusicSource): Promise<string[]> {
    const dai_chang_shi_ping_tai: OnlineMusicSource[] = [lai_yuan, ...(lai_yuan === 'kw' ? [] : ['kw' as OnlineMusicSource])]
    const bing_fa_ren_wu: Array<() => Promise<string[]>> = []
    for (const ping_tai of dai_chang_shi_ping_tai) {
      const mu_biao_qu_mu = sdk_ping_tai_biao[ping_tai]
      const hou_xuan_lie_biao: Array<() => Promise<any>> = []
      if (typeof mu_biao_qu_mu?.tipSearch?.search === 'function') hou_xuan_lie_biao.push(() => mu_biao_qu_mu.tipSearch.search(qu_kong_bai_wen_ben))
      if (typeof mu_biao_qu_mu?.musicSearch?.tipSearch === 'function') hou_xuan_lie_biao.push(() => mu_biao_qu_mu.musicSearch.tipSearch(qu_kong_bai_wen_ben))
      for (const zhi_xing_han_shu of hou_xuan_lie_biao) bing_fa_ren_wu.push(async () => {
        const yuan_shi_shu_ju = await zhi_xing_han_shu()
        const deng_dai_jie_guo = yuan_shi_shu_ju?.promise ? await yuan_shi_shu_ju.promise : yuan_shi_shu_ju
        const shu_zhi = jie_bao_shu_ju(deng_dai_jie_guo)
        const lie_biao = Array.isArray(shu_zhi) ? shu_zhi : shu_zhi?.list ?? shu_zhi?.data ?? shu_zhi?.suggestions ?? []
        const ci_tiao_lie_biao = lie_biao.map((tiao_mu: any) => typeof tiao_mu === 'string' ? tiao_mu : zhuan_zi_fu_chuan(tiao_mu?.name ?? tiao_mu?.keyword ?? tiao_mu?.word)).filter(Boolean)
        if (!ci_tiao_lie_biao.length) throw new Error('empty tip result')
        return ci_tiao_lie_biao.slice(0, 10)
      })
    }
    if (!bing_fa_ren_wu.length) return []
    try { return await Promise.any(bing_fa_ren_wu.map(zhi_xing_han_shu => zhi_xing_han_shu())) } catch { return [] }
  }

  async searchPlaylists(guan_jian_ci: string, lai_yuan: OnlineMusicSource, ye_ma = 1, xuan_xiang?: { refresh?: boolean }): Promise<{ list: PlaylistCard[]; total: number; page: number }> {
    return this.huan_cun_dui_xiang(`searchPlaylists:${lai_yuan}:${guan_jian_ci.trim().toLowerCase()}:${ye_ma}`, () => this.sou_ge_dan_xin_xian(guan_jian_ci, lai_yuan, ye_ma), 5 * 60_000, 20 * 60_000, xuan_xiang?.refresh)
  }

  private async sou_ge_dan_xin_xian(guan_jian_ci: string, lai_yuan: OnlineMusicSource, ye_ma = 1): Promise<{ list: PlaylistCard[]; total: number; page: number }> {
    const sou_suo_han_shu = sdk_ping_tai_biao[lai_yuan]?.songList?.search
    if (typeof sou_suo_han_shu !== 'function') return { list: [], total: 0, page: ye_ma }
    try {
      const qing_qiu_ti = jie_bao_shu_ju(await sou_suo_han_shu.call(sdk_ping_tai_biao[lai_yuan].songList, guan_jian_ci, ye_ma, 30)) ?? {}
      const lie_biao = Array.isArray(qing_qiu_ti.list) ? qing_qiu_ti.list : qing_qiu_ti.playlists ?? qing_qiu_ti.data?.list ?? []
      return { list: lie_biao.map((tiao_mu: any) => ge_shi_hua_ge_dan(tiao_mu, lai_yuan)), total: Number(qing_qiu_ti.total ?? lie_biao.length), page: ye_ma }
    } catch {
      return { list: [], total: 0, page: ye_ma }
    }
  }

  async playlistTags(lai_yuan: OnlineMusicSource, xuan_xiang?: { refresh?: boolean }): Promise<{ hotTag: PlaylistTagItem[]; tags: PlaylistTagGroup[] }> {
    return this.huan_cun_dui_xiang(`playlistTags:${lai_yuan}`, () => this.ge_dan_biao_qian_xin_xian(lai_yuan), 30 * 60_000, 6 * 60 * 60_000, xuan_xiang?.refresh, true)
  }

  private async ge_dan_biao_qian_xin_xian(lai_yuan: OnlineMusicSource): Promise<{ hotTag: PlaylistTagItem[]; tags: PlaylistTagGroup[] }> {
    const mu_biao_qu_mu = sdk_ping_tai_biao[lai_yuan]?.songList
    for (const chu_li_han_shu of [mu_biao_qu_mu?.getTags, mu_biao_qu_mu?.tags, sdk_ping_tai_biao[lai_yuan]?.playlistTags]) {
      if (typeof chu_li_han_shu !== 'function') continue
      try {
        const qing_qiu_ti = jie_bao_shu_ju(await chu_li_han_shu.call(mu_biao_qu_mu ?? sdk_ping_tai_biao[lai_yuan])) ?? {}
        const re_men_biao_qian = qing_qiu_ti.hotTag ?? qing_qiu_ti.hotTags ?? qing_qiu_ti.hot ?? []
        const fen_zu_lie_biao = qing_qiu_ti.tags ?? qing_qiu_ti.list ?? []
        return {
          hotTag: (Array.isArray(re_men_biao_qian) ? re_men_biao_qian : []).map((tiao_mu: any) => ({ id: zhuan_zi_fu_chuan(tiao_mu.id ?? tiao_mu.tagId ?? tiao_mu.name), name: zhuan_zi_fu_chuan(tiao_mu.name ?? tiao_mu.tagName) })).filter(tiao_mu => tiao_mu.name),
          tags: (Array.isArray(fen_zu_lie_biao) ? fen_zu_lie_biao : []).map((fen_zu_xiang: any) => ({ name: zhuan_zi_fu_chuan(fen_zu_xiang.name ?? fen_zu_xiang.title), list: (fen_zu_xiang.list ?? fen_zu_xiang.tags ?? []).map((tiao_mu: any) => ({ id: zhuan_zi_fu_chuan(tiao_mu.id ?? tiao_mu.tagId ?? tiao_mu.name), name: zhuan_zi_fu_chuan(tiao_mu.name ?? tiao_mu.tagName) })).filter((tiao_mu: PlaylistTagItem) => tiao_mu.name) })).filter((fen_zu_xiang: PlaylistTagGroup) => fen_zu_xiang.name),
        }
      } catch { /* 尝试下一个兼容接口 */ }
    }
    return { hotTag: [], tags: [] }
  }

  async importPlaylist(shu_ru_nei_rong: string, hou_bei_ping_tai?: OnlineMusicSource): Promise<PlaylistDetailResult> {
    const jie_xi_dui_xiang = parsePlaylistInput(shu_ru_nei_rong, hou_bei_ping_tai)
    if (!jie_xi_dui_xiang) throw new Error('无法识别歌单链接或歌单 ID')
    return this.playlist(jie_xi_dui_xiang.source, jie_xi_dui_xiang.id)
  }

  async playlist(lai_yuan: string, biao_shi_biao_shi_5: string, ye_ma = 1, xuan_xiang?: { refresh?: boolean }): Promise<PlaylistDetailResult> {
    return this.huan_cun_dui_xiang(`playlist:${lai_yuan}:${biao_shi_biao_shi_5}:${ye_ma}`, () => this.ge_dan_xin_xian(lai_yuan, biao_shi_biao_shi_5, ye_ma), 5 * 60_000, 30 * 60_000, xuan_xiang?.refresh)
  }

  private async ge_dan_xin_xian(lai_yuan: string, biao_shi_biao_shi_4: string, ye_ma = 1): Promise<PlaylistDetailResult> {
    try {
      const jie_guo = await sdk_ping_tai_biao[lai_yuan]?.songList?.getListDetail(biao_shi_biao_shi_4, ye_ma)
      const qing_qiu_ti = jie_bao_shu_ju(jie_guo) ?? {}
      const lie_biao = gui_fan_lie_biao(Array.isArray(qing_qiu_ti.list) ? qing_qiu_ti.list : [], lai_yuan)
      return { list: lie_biao, total: Number(qing_qiu_ti.total ?? lie_biao.length), page: Number(qing_qiu_ti.page ?? ye_ma), limit: Number(qing_qiu_ti.limit ?? 1000), source: lai_yuan as PlaylistDetailResult['source'], info: { name: zhuan_zi_fu_chuan(qing_qiu_ti.info?.name), cover: zhuan_zi_fu_chuan(qing_qiu_ti.info?.cover ?? qing_qiu_ti.info?.img), desc: qing_qiu_ti.info?.desc, author: qing_qiu_ti.info?.author, playCount: qing_qiu_ti.info?.playCount ?? qing_qiu_ti.info?.play_count } }
    } catch (cuo_wu) {
      if (lai_yuan !== 'wy') throw cuo_wu
      return wang_yi_yun_ge_dan_hou_bei(biao_shi_biao_shi_4, ye_ma)
    }
  }

  async charts(lai_yuan: string, xuan_xiang?: { refresh?: boolean }): Promise<ChartInfo[]> {
    return this.huan_cun_dui_xiang(`charts:${lai_yuan}`, () => this.bang_dan_xin_xian(lai_yuan), 15 * 60_000, 2 * 60 * 60_000, xuan_xiang?.refresh, true)
  }

  private async bang_dan_xin_xian(lai_yuan: string): Promise<ChartInfo[]> {
    const pai_hang_bang_shu_ju = sdk_ping_tai_biao[lai_yuan]?.leaderboard
    let jie_guo: any
    try { jie_guo = await pai_hang_bang_shu_ju?.getBoards?.() } catch { jie_guo = null }
    if (!jie_guo) jie_guo = pai_hang_bang_shu_ju?.list
    const hang_lie_biao = Array.isArray(jie_guo) ? jie_guo : jie_guo?.list ?? jie_guo?.boards ?? []
    return hang_lie_biao.map((tiao_mu: any, suo_yin: number) => ({ id: zhuan_zi_fu_chuan(tiao_mu.id ?? tiao_mu.bangid ?? suo_yin), bangid: zhuan_zi_fu_chuan(tiao_mu.bangid ?? tiao_mu.id), name: zhuan_zi_fu_chuan(tiao_mu.name ?? tiao_mu.title), source: lai_yuan as ChartInfo['source'] }))
  }

  async chartTracks(lai_yuan: string, bang_dan_biao_shi_2: string, ye_ma = 1, xuan_xiang?: { refresh?: boolean }): Promise<SearchResult> {
    return this.huan_cun_dui_xiang(`chartTracks:${lai_yuan}:${bang_dan_biao_shi_2}:${ye_ma}`, () => this.bang_dan_qu_mu_xin_xian(lai_yuan, bang_dan_biao_shi_2, ye_ma), 5 * 60_000, 30 * 60_000, xuan_xiang?.refresh)
  }

  private async bang_dan_qu_mu_xin_xian(lai_yuan: string, bang_dan_biao_shi: string, ye_ma = 1): Promise<SearchResult> {
    const jie_guo = await sdk_ping_tai_biao[lai_yuan]?.leaderboard?.getList(bang_dan_biao_shi, ye_ma)
    const gui_fan_jie_guo = gui_fan_xiang_ying(jie_guo, lai_yuan)
    return { ...gui_fan_jie_guo, source: lai_yuan as SearchResult['source'] }
  }

  async comments(qu_mu: Track, xuan_xiang?: { source?: 'wy' | 'tx'; type?: 'hot' | 'new'; page?: number; refresh?: boolean }): Promise<CommentPageResult> {
    const lai_yuan = xuan_xiang?.source ?? (qu_mu.source === 'tx' ? 'tx' : 'wy')
    const lei_xing_ming = xuan_xiang?.type ?? 'hot'
    const ye_ma = Math.max(1, Number(xuan_xiang?.page ?? 1) || 1)
    const jian_ming = `comments:${lai_yuan}:${lei_xing_ming}:${ye_ma}:${qu_mu.source}:${qu_mu.id}`
    const jie_guo = await this.huan_cun_dui_xiang(jian_ming, () => this.ping_lun_xin_xian(qu_mu, lai_yuan, lei_xing_ming, ye_ma), 3 * 60_000, 10 * 60_000, xuan_xiang?.refresh)
    if (!jie_guo.list.length) this.jie_kou_huan_cun.delete(jian_ming)
    return jie_guo
  }

  private pi_pei_ping_lun_qu_mu(yuan_qu: Track, hou_xuan_lie_biao: Track[]): Track | null {
    if (!hou_xuan_lie_biao.length) return null
    const jing_que = yin_yue_sdk.rankMusicVersions(yuan_qu, hou_xuan_lie_biao)
    if (jing_que[0]) return jing_que[0]
    const gui_yi = (wen_ben: unknown) => String(wen_ben ?? '')
      .toLowerCase()
      .replace(/[(（[【][^()（）[\]【】]*[)）\]】]/g, '')
      .replace(/[\s'’"“”,，、.。!！?？:：;；_\-/&|]+/g, '')
    const fen_ge_shou = (wen_ben: unknown) => String(wen_ben ?? '')
      .toLowerCase()
      .split(/、|,|，|\/|&|\+|;/)
      .map(xiang => gui_yi(xiang))
      .filter(Boolean)
    const shi_za_yin = (biao_ti: string) => /伴奏|纯音乐|无人声|dj版|remix|翻唱|cover|karaoke|instrumental/i.test(biao_ti)
    const mu_biao_biao_ti = gui_yi(yuan_qu.name)
    const mu_biao_ge_shou = fen_ge_shou(yuan_qu.singer)
    const yuan_shi_za_yin = shi_za_yin(yuan_qu.name)
    let zui_jia: Track | null = null
    let zui_gao_fen = -Infinity
    for (const hou_xuan of hou_xuan_lie_biao) {
      const hou_xuan_biao_ti = gui_yi(hou_xuan.name)
      if (!hou_xuan_biao_ti) continue
      let fen_shu = 0
      if (mu_biao_biao_ti && hou_xuan_biao_ti === mu_biao_biao_ti) fen_shu += 60
      else if (mu_biao_biao_ti && (hou_xuan_biao_ti.includes(mu_biao_biao_ti) || mu_biao_biao_ti.includes(hou_xuan_biao_ti))) fen_shu += 35
      else continue
      const hou_xuan_ge_shou = fen_ge_shou(hou_xuan.singer)
      const ming_zhong = mu_biao_ge_shou.filter(ge_shou => hou_xuan_ge_shou.some(xiang => xiang === ge_shou || xiang.includes(ge_shou) || ge_shou.includes(xiang))).length
      if (ming_zhong > 0) fen_shu += 40 + ming_zhong * 5
      else if (mu_biao_ge_shou.length > 0 && hou_xuan_biao_ti !== mu_biao_biao_ti) continue
      if (!yuan_shi_za_yin && shi_za_yin(hou_xuan.name)) fen_shu -= 30
      if (fen_shu > zui_gao_fen) {
        zui_gao_fen = fen_shu
        zui_jia = hou_xuan
      }
    }
    return zui_jia
  }

  private async jie_xi_qq_shu_zi_id(qu_mu: Track): Promise<string> {
    const hou_xuan_biao_shi = [qu_mu.songId, (qu_mu.meta as any)?.id, qu_mu.id?.replace(/^tx_/, '')]
    for (const zhi of hou_xuan_biao_shi) {
      const wen_ben = zhuan_zi_fu_chuan(zhi).trim()
      if (/^\d+$/.test(wen_ben)) return wen_ben
    }
    const cha_xun_mid = zhuan_zi_fu_chuan(qu_mu.songmid ?? qu_mu.meta?.songId ?? '').trim()
    if (!cha_xun_mid) return ''
    try {
      const sdk_qq_ping_lun = sdk_ping_tai_biao.tx?.comment
      if (typeof sdk_qq_ping_lun?.getSongId === 'function') {
        const jie_guo = await sdk_qq_ping_lun.getSongId({ songmid: cha_xun_mid })
        if (/^\d+$/.test(String(jie_guo ?? ''))) return String(jie_guo)
      }
    } catch { /* 继续直连解析 */ }
    try {
      const qing_qiu_shu_ju = { comm: { ct: '19', cv: '1859', uin: '0' }, req: { module: 'music.pf_song_detail_svr', method: 'get_song_detail_yqq', param: { song_type: 0, song_mid: cha_xun_mid } } }
      const xiang_ying = await fetch('https://u.y.qq.com/cgi-bin/musicu.fcg', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'user-agent': 'Mozilla/5.0', referer: 'https://y.qq.com/', origin: 'https://y.qq.com' },
        body: JSON.stringify(qing_qiu_shu_ju),
        signal: AbortSignal.timeout(12000),
      })
      if (xiang_ying.ok) {
        const qing_qiu_ti = await xiang_ying.json() as any
        const shu_zi_biao_shi = qing_qiu_ti?.req?.data?.track_info?.id
        if (/^\d+$/.test(String(shu_zi_biao_shi ?? ''))) return String(shu_zi_biao_shi)
      }
    } catch { /* 忽略 */ }
    return ''
  }

  private async ping_lun_xin_xian(qu_mu: Track, lai_yuan: 'wy' | 'tx', lei_xing_ming: 'hot' | 'new', ye_ma: number): Promise<CommentPageResult> {
    let pi_pei_qu_mu: Track | null = qu_mu
    if (qu_mu.source !== lai_yuan) {
      const qing_xi_ge_ming = String(qu_mu.name ?? '').replace(/[(（[【][^()（）[\]【】]*[)）\]】]/g, '').trim()
      const sou_suo_ci_zu = [
        `${qu_mu.name} ${qu_mu.singer}`.trim(),
        qing_xi_ge_ming,
      ].filter((ci, suo_yin, shu_zu) => Boolean(ci) && shu_zu.indexOf(ci) === suo_yin)
      pi_pei_qu_mu = null
      for (const guan_jian_ci of sou_suo_ci_zu) {
        try {
          const jie_guo = await this.search(guan_jian_ci, lai_yuan, 1)
          const zhao_dao = this.pi_pei_ping_lun_qu_mu(qu_mu, jie_guo.list)
          if (zhao_dao) {
            pi_pei_qu_mu = zhao_dao
            break
          }
        } catch { /* 尝试下一关键词 */ }
      }
      if (!pi_pei_qu_mu) throw new Error(`未在${lai_yuan === 'wy' ? '网易云音乐' : 'QQ 音乐'}匹配到该歌曲，无法读取评论`)
    }
    const pi_pei_xin_xi = qu_mu.source !== lai_yuan ? { name: pi_pei_qu_mu.name, singer: pi_pei_qu_mu.singer, source: lai_yuan } : undefined
    const mu_biao_ping_tai = sdk_ping_tai_biao[lai_yuan]
    const sdk_ping_lun_han_shu = lei_xing_ming === 'hot' ? mu_biao_ping_tai?.comment?.getHotComment : mu_biao_ping_tai?.comment?.getComment
    if (typeof sdk_ping_lun_han_shu === 'function') {
      try {
        const yuan_shi_shu_ju = sdk_ping_lun_han_shu.call(mu_biao_ping_tai.comment, this.zhuan_sdk_qu_mu(pi_pei_qu_mu), ye_ma, 20)
        const deng_dai_jie_guo = yuan_shi_shu_ju?.promise ? await yuan_shi_shu_ju.promise : await yuan_shi_shu_ju
        const shu_zhi = jie_bao_shu_ju(deng_dai_jie_guo) ?? {}
        const hang_lie_biao = Array.isArray(shu_zhi) ? shu_zhi : shu_zhi.comments ?? shu_zhi.list ?? shu_zhi.data ?? []
        const gui_fan_lie_biao_shu_ju = hang_lie_biao.map((tiao_mu: any) => this.gui_fan_ping_lun(tiao_mu)).filter((xiang: CommentItem) => xiang.text || (xiang.reply && xiang.reply.length > 0))
        const zong_shu = Number(shu_zhi.total)
        const you_xiao_zong_shu = Number.isFinite(zong_shu) && zong_shu > 0 ? zong_shu : gui_fan_lie_biao_shu_ju.length
        const you_xia_yi_ye = Number.isFinite(Number(shu_zhi.maxPage)) ? ye_ma < Number(shu_zhi.maxPage) : gui_fan_lie_biao_shu_ju.length >= 20
        return {
          list: gui_fan_lie_biao_shu_ju,
          total: you_xiao_zong_shu,
          page: ye_ma,
          limit: 20,
          source: lai_yuan,
          type: lei_xing_ming,
          hasMore: you_xia_yi_ye,
          matchedTrack: pi_pei_xin_xi,
          webUrl: this.ping_lun_wang_ye_lian_jie(lai_yuan, pi_pei_qu_mu),
        }
      } catch { /* 尝试 HTTP 兜底 */ }
    }
    if (lai_yuan === 'wy') {
      const biao_shi_biao_shi_3 = String(pi_pei_qu_mu.songmid ?? pi_pei_qu_mu.songId ?? pi_pei_qu_mu.meta?.songId ?? pi_pei_qu_mu.id ?? '').replace(/^wy_/, '').replace(/[^0-9]/g, '')
      if (!biao_shi_biao_shi_3) throw new Error('歌曲缺少可用网易云评论 ID')
      const pian_yi_liang = (ye_ma - 1) * 20
      const di_zhi = lei_xing_ming === 'hot'
        ? `https://music.163.com/api/v1/resource/hotcomments/R_SO_4_${encodeURIComponent(biao_shi_biao_shi_3)}?limit=20&offset=${pian_yi_liang}&beforeTime=0`
        : `https://music.163.com/api/v1/resource/comments/R_SO_4_${encodeURIComponent(biao_shi_biao_shi_3)}?limit=20&offset=${pian_yi_liang}`
      const xiang_ying = await fetch(di_zhi, { headers: { 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36', origin: 'https://music.163.com', referer: 'https://music.163.com/' }, signal: AbortSignal.timeout(15000) })
      if (!xiang_ying.ok) throw new Error(`网易云评论请求失败（${xiang_ying.status}）`)
      const qing_qiu_ti = await xiang_ying.json() as any
      if (qing_qiu_ti?.code !== 200) throw new Error(`网易云评论接口返回异常（${qing_qiu_ti?.code ?? 'unknown'}）`)
      const yuan_shi_lie_biao = lei_xing_ming === 'hot' ? (qing_qiu_ti.hotComments ?? qing_qiu_ti.comments) : qing_qiu_ti.comments
      const hang_lie_biao = Array.isArray(yuan_shi_lie_biao) ? yuan_shi_lie_biao : []
      const gui_fan_lie_biao_shu_ju = hang_lie_biao.map((tiao_mu: any) => this.gui_fan_ping_lun(tiao_mu)).filter((xiang: CommentItem) => xiang.text || (xiang.reply && xiang.reply.length > 0))
      const zong_shu = Number(qing_qiu_ti.total ?? gui_fan_lie_biao_shu_ju.length) || 0
      return {
        list: gui_fan_lie_biao_shu_ju,
        total: zong_shu,
        page: ye_ma,
        limit: 20,
        source: lai_yuan,
        type: lei_xing_ming,
        hasMore: Boolean(qing_qiu_ti.hasMore ?? (ye_ma * 20 < zong_shu)),
        matchedTrack: pi_pei_xin_xi,
        webUrl: this.ping_lun_wang_ye_lian_jie(lai_yuan, pi_pei_qu_mu),
      }
    }
    const bian_liang_qq_shu_zi_biao_shi = await this.jie_xi_qq_shu_zi_id(pi_pei_qu_mu)
    if (!bian_liang_qq_shu_zi_biao_shi) throw new Error('歌曲缺少可用 QQ 音乐数字评论 ID')
    if (lei_xing_ming === 'hot') {
      const xiang_ying = await fetch('https://u.y.qq.com/cgi-bin/musicu.fcg', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36', referer: 'https://y.qq.com/', origin: 'https://y.qq.com' },
        body: JSON.stringify({
          comm: { cv: 4747474, ct: 24, format: 'json', inCharset: 'utf-8', outCharset: 'utf-8', notice: 0, platform: 'yqq.json', needNewCode: 1, uin: 0 },
          req: { module: 'music.globalComment.CommentRead', method: 'GetHotCommentList', param: { BizType: 1, BizId: bian_liang_qq_shu_zi_biao_shi, LastCommentSeqNo: '', PageSize: 20, PageNum: ye_ma - 1, HotType: 1, WithAirborne: 0, PicEnable: 1 } },
        }),
        signal: AbortSignal.timeout(15000),
      })
      if (!xiang_ying.ok) throw new Error(`QQ 音乐热门评论请求失败（${xiang_ying.status}）`)
      const qing_qiu_ti = await xiang_ying.json() as any
      if (qing_qiu_ti?.code !== 0 || qing_qiu_ti?.req?.code !== 0) throw new Error('QQ 音乐热门评论获取失败')
      const ping_lun_kuai = qing_qiu_ti?.req?.data?.CommentList ?? {}
      const hang_lie_biao = Array.isArray(ping_lun_kuai.Comments) ? ping_lun_kuai.Comments : []
      const gui_fan_lie_biao_shu_ju = hang_lie_biao.map((tiao_mu: any) => this.gui_fan_ping_lun(tiao_mu)).filter((xiang: CommentItem) => xiang.text || (xiang.reply && xiang.reply.length > 0))
      const zong_shu = Number(ping_lun_kuai.Total ?? gui_fan_lie_biao_shu_ju.length) || 0
      return {
        list: gui_fan_lie_biao_shu_ju,
        total: zong_shu,
        page: ye_ma,
        limit: 20,
        source: lai_yuan,
        type: lei_xing_ming,
        hasMore: zong_shu > 0 ? ye_ma * 20 < zong_shu : gui_fan_lie_biao_shu_ju.length >= 20,
        matchedTrack: pi_pei_xin_xi,
        webUrl: this.ping_lun_wang_ye_lian_jie(lai_yuan, pi_pei_qu_mu),
      }
    }
    const xiang_ying = await fetch(`https://c.y.qq.com/base/fcgi-bin/fcg_global_comment_h5.fcg?g_tk=5381&loginUin=0&hostUin=0&format=json&inCharset=utf8&outCharset=utf-8&notice=0&needNewCode=1&cid=205360772&reqtype=2&biztype=1&topid=${encodeURIComponent(bian_liang_qq_shu_zi_biao_shi)}&cmd=8&needmusiccrit=1&pagenum=${ye_ma - 1}&pagesize=20`, { headers: { 'user-agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(15000) })
    if (!xiang_ying.ok) throw new Error(`QQ 音乐评论请求失败（${xiang_ying.status}）`)
    const qing_qiu_ti = await xiang_ying.json() as any
    if (qing_qiu_ti?.code !== 0) throw new Error('QQ 音乐评论获取失败')
    const hang_lie_biao = Array.isArray(qing_qiu_ti.comment?.commentlist) ? qing_qiu_ti.comment.commentlist : (Array.isArray(qing_qiu_ti.commentlist) ? qing_qiu_ti.commentlist : [])
    const gui_fan_lie_biao_shu_ju = hang_lie_biao.map((tiao_mu: any) => this.gui_fan_ping_lun(tiao_mu)).filter((xiang: CommentItem) => xiang.text || (xiang.reply && xiang.reply.length > 0))
    const zong_shu = Number(qing_qiu_ti.comment?.commenttotal ?? gui_fan_lie_biao_shu_ju.length) || 0
    return {
      list: gui_fan_lie_biao_shu_ju,
      total: zong_shu,
      page: ye_ma,
      limit: 20,
      source: lai_yuan,
      type: lei_xing_ming,
      hasMore: zong_shu > 0 ? ye_ma * 20 < zong_shu : gui_fan_lie_biao_shu_ju.length >= 20,
      matchedTrack: pi_pei_xin_xi,
      webUrl: this.ping_lun_wang_ye_lian_jie(lai_yuan, pi_pei_qu_mu),
    }
  }

  async artist(ming_cheng: string, lai_yuan: OnlineMusicSource = 'wy', xuan_xiang?: { refresh?: boolean }): Promise<ArtistDetailResult> {
    return this.huan_cun_dui_xiang(`artist:${lai_yuan}:${ming_cheng.trim().toLowerCase()}`, () => this.ge_shou_xin_xian(ming_cheng, lai_yuan), 10 * 60_000, 30 * 60_000, xuan_xiang?.refresh)
  }

  private async ge_shou_xin_xian(ming_cheng: string, lai_yuan: OnlineMusicSource = 'wy'): Promise<ArtistDetailResult> {
    const jie_guo = await this.search(ming_cheng, lai_yuan, 1)
    const qu_mu_lie_biao = jie_guo.list.filter(qu_mu => qu_mu.singer.toLowerCase().includes(ming_cheng.toLowerCase()) || ming_cheng.toLowerCase().includes(qu_mu.singer.toLowerCase()))
    const ping_tai_qu_mu_lie_biao = qu_mu_lie_biao.length ? qu_mu_lie_biao : jie_guo.list
    const zhuan_ji_lie_biao = new Map<string, ArtistAlbumItem>()
    for (const qu_mu of ping_tai_qu_mu_lie_biao) {
      const zhuan_ji_ming_cheng = qu_mu.albumName?.trim()
      if (!zhuan_ji_ming_cheng) continue
      const zhuan_ji_dui_xiang = zhuan_ji_lie_biao.get(zhuan_ji_ming_cheng) ?? { id: String(qu_mu.albumId ?? zhuan_ji_ming_cheng), name: zhuan_ji_ming_cheng, cover: qu_mu.img, trackCount: 0, tracks: [] }
      zhuan_ji_dui_xiang.trackCount += 1
      zhuan_ji_dui_xiang.tracks.push(qu_mu)
      if (!zhuan_ji_dui_xiang.cover && qu_mu.img) zhuan_ji_dui_xiang.cover = qu_mu.img
      zhuan_ji_lie_biao.set(zhuan_ji_ming_cheng, zhuan_ji_dui_xiang)
    }
    return { name: ming_cheng, source: lai_yuan, avatar: ping_tai_qu_mu_lie_biao[0]?.img, totalTracks: ping_tai_qu_mu_lie_biao.length, tracks: ping_tai_qu_mu_lie_biao, albums: [...zhuan_ji_lie_biao.values()] }
  }

  async officialInfo(qu_mu: Track): Promise<OfficialSongInfo> {
    const lai_yuan = typeof qu_mu.source === 'string' ? qu_mu.source : ''
    const ge_qu_biao_shi = [qu_mu.songId, qu_mu.songmid, qu_mu.meta?.songId, qu_mu.id].find(shu_zhi =>
      typeof shu_zhi === 'string' ? shu_zhi.trim() !== '' : typeof shu_zhi === 'number' && Number.isFinite(shu_zhi))
    const biao_shi_biao_shi_2 = zhuan_zi_fu_chuan(ge_qu_biao_shi)
    const wang_ye_di_zhi = !biao_shi_biao_shi_2 ? undefined : lai_yuan === 'wy' ? `https://music.163.com/song?id=${encodeURIComponent(biao_shi_biao_shi_2)}` : lai_yuan === 'tx' ? `https://y.qq.com/n/ryqq/songDetail/${encodeURIComponent(biao_shi_biao_shi_2)}` : lai_yuan === 'kw' ? `https://www.kuwo.cn/play_detail/${encodeURIComponent(biao_shi_biao_shi_2)}` : lai_yuan === 'kg' ? `https://www.kugou.com/song/#${encodeURIComponent(biao_shi_biao_shi_2)}` : lai_yuan === 'mg' ? `https://music.migu.cn/v3/music/song/${encodeURIComponent(biao_shi_biao_shi_2)}` : undefined
    const { name: ming_cheng, singer: ge_shou_2, albumName: zhuan_ji_ming_cheng, interval: shi_chang, img: tu_pian } = readTrackMetadata(qu_mu, lai_yuan)
    const yin_zhi_shu_zu = Array.isArray(qu_mu.types) ? qu_mu.types : Array.isArray(qu_mu.meta?.qualitys) ? qu_mu.meta.qualitys : []
    const yin_zhi_lie_biao = yin_zhi_shu_zu.flatMap(tiao_mu => typeof tiao_mu?.type === 'string' && tiao_mu.type.trim() ? [tiao_mu.type] : [])
    return { name: ming_cheng, singer: ge_shou_2, albumName: zhuan_ji_ming_cheng, interval: shi_chang, source: lai_yuan, songId: biao_shi_biao_shi_2 || undefined, picUrl: tu_pian, webUrl: wang_ye_di_zhi, qualities: yin_zhi_lie_biao }
  }

  async recommendations(shou_xuan_ping_tai?: OnlineMusicSource, xuan_xiang: { refresh?: boolean; mode?: RecommendationMode } = {}): Promise<RecommendResult> {
    const zhuang_tai = this.du_qu_cun_chu()
    const lai_yuan = shou_xuan_ping_tai ?? (zhuang_tai.recentTracks.find(qu_mu => zai_xian_ping_tai_lie_biao.includes(qu_mu.source as any))?.source as OnlineMusicSource | undefined) ?? 'wy'
    const dang_qian_shi_jian = Date.now()
    const ri_qi = ben_di_ri_qi(dang_qian_shi_jian)
    const dang_qian_mo_shi = normalizeRecommendationMode(xuan_xiang.mode ?? zhuang_tai.recommendationFeedback?.mode)
    const huan_cun_xiang = zhuang_tai.dailyRecommendationCache
    const yi_biao_ji_bu_xi_huan = (qu_mu: Track, fan_kui_zhuang_tai = zhuang_tai.recommendationFeedback): boolean => {
      const jian_ming = `${qu_mu.source}:${qu_mu.id}`
      const jiu_ban_jian = `${qu_mu.name}@${qu_mu.singer}`
      return Boolean(fan_kui_zhuang_tai?.dislikedTrackIds?.includes(qu_mu.id) || zhuang_tai.dislikeList?.includes(jian_ming) || zhuang_tai.dislikeList?.includes(jiu_ban_jian))
    }
    const huan_cun_mo_shi = normalizeRecommendationMode(huan_cun_xiang?.mode ?? huan_cun_xiang?.result?.mode)
    if (!xuan_xiang.refresh && huan_cun_xiang?.date === ri_qi && huan_cun_xiang.source === lai_yuan && huan_cun_mo_shi === dang_qian_mo_shi) {
      return { ...huan_cun_xiang.result, mode: dang_qian_mo_shi, songs: huan_cun_xiang.result.songs.filter(qu_mu => !yi_biao_ji_bu_xi_huan(qu_mu)) }
    }

    const ting_ge_xin_hao_lie_biao = buildSignalsFromState(zhuang_tai)
    const tui_jian_gong_ying_qi = this.chuang_jian_tui_jian_gong_ying_qi(lai_yuan)
    const chu_shi_fan_kui_shi_jian = zhuang_tai.recommendationFeedback?.updatedAt ?? 0
    let fan_kui_zhuang_tai = zhuang_tai.recommendationFeedback ?? createEmptyFeedbackState(dang_qian_shi_jian)
    if (fan_kui_zhuang_tai.mode !== dang_qian_mo_shi) {
      fan_kui_zhuang_tai = recordFeedbackAction(fan_kui_zhuang_tai, { type: 'set_mode', mode: dang_qian_mo_shi, now: dang_qian_shi_jian })
    }
    const xia_yi_ye = huan_cun_xiang?.date === ri_qi && huan_cun_xiang.source === lai_yuan && huan_cun_mo_shi === dang_qian_mo_shi ? Math.max(1, huan_cun_xiang.page + 1) : 1
    const [tui_jian_jie_guo, ge_dan_lie_biao] = await Promise.all([
      recommendTracks(tui_jian_gong_ying_qi, ting_ge_xin_hao_lie_biao, { now: dang_qian_shi_jian, feedback: fan_kui_zhuang_tai, mode: dang_qian_mo_shi, page: xia_yi_ye, limit: 30, maxResults: 160 }),
      recommendPlaylists(tui_jian_gong_ying_qi, ting_ge_xin_hao_lie_biao, { now: dang_qian_shi_jian, feedback: fan_kui_zhuang_tai, mode: dang_qian_mo_shi, page: xia_yi_ye, limit: 12, maxResults: 60 }),
    ])
    const ge_qu_lie_biao = tui_jian_jie_guo.map(tiao_mu => zhuan_zhuo_mian_qu_mu(tiao_mu.track)).filter(qu_mu => !yi_biao_ji_bu_xi_huan(qu_mu, fan_kui_zhuang_tai)).slice(0, 30)
    const qu_mu_li_you_ying_she: Record<string, string[]> = {}
    for (const tiao_mu of tui_jian_jie_guo) {
      const qu_mu = zhuan_zhuo_mian_qu_mu(tiao_mu.track)
      const li_you_lie_biao = tiao_mu.reasons.map(tui_jian_li_you => tui_jian_li_you.text)
      qu_mu_li_you_ying_she[`${qu_mu.source}:${qu_mu.id}`] = li_you_lie_biao
      qu_mu_li_you_ying_she[qu_mu.id] = li_you_lie_biao
    }
    const ting_ge_bao_gao = computeListeningReport((zhuang_tai.listeningEvents ?? []).map(ting_ge_shi_jian => ({ ...ting_ge_shi_jian })), 'year')
    const shou_xiang = ting_ge_xin_hao_lie_biao[0]?.track
    const jie_guo: RecommendResult = {
      songs: ge_qu_lie_biao,
      playlists: ge_dan_lie_biao.map(gui_fan_qu_mu => {
        const yuan_shi_shu_ju = gui_fan_qu_mu.raw && typeof gui_fan_qu_mu.raw === 'object' ? gui_fan_qu_mu.raw as PlaylistCard : undefined
        const bo_fang_ci_shu = yuan_shi_shu_ju?.playCount ?? (gui_fan_qu_mu.playCount != null && Number.isFinite(gui_fan_qu_mu.playCount) ? String(gui_fan_qu_mu.playCount) : undefined)
        return { ...(yuan_shi_shu_ju ?? {}), id: gui_fan_qu_mu.id, name: gui_fan_qu_mu.name, source: gui_fan_qu_mu.source as OnlineMusicSource, cover: gui_fan_qu_mu.cover ?? '', author: gui_fan_qu_mu.author, desc: gui_fan_qu_mu.desc, total: gui_fan_qu_mu.total, playCount: bo_fang_ci_shu }
      }),
      topLanguage: ting_ge_bao_gao.topLanguage?.id ?? (shou_xiang ? inferTrackLanguage(zhuan_zhuo_mian_qu_mu(shou_xiang)) : ''),
      topStyle: ting_ge_bao_gao.topStyle?.id ?? (shou_xiang ? inferTrackStyles(zhuan_zhuo_mian_qu_mu(shou_xiang))[0] : ''),
      source: lai_yuan,
      mode: dang_qian_mo_shi,
      reasonsByTrackId: qu_mu_li_you_ying_she,
      dailyDate: ri_qi,
      timeBucket: getTimeBucket(dang_qian_shi_jian),
      isColdStart: ting_ge_xin_hao_lie_biao.length === 0,
    }
    // 异步召回完成后重读最新状态再合并曝光，避免覆盖并发期间产生的不喜欢/跳过/模式切换反馈
    const zui_xin_zhuang_tai = this.du_qu_cun_chu()
    let zui_xin_fan_kui = zui_xin_zhuang_tai.recommendationFeedback ?? fan_kui_zhuang_tai
    const qi_jian_wu_xin_geng_xin = (zui_xin_zhuang_tai.recommendationFeedback?.updatedAt ?? 0) === chu_shi_fan_kui_shi_jian
    if (xuan_xiang.mode && qi_jian_wu_xin_geng_xin && zui_xin_fan_kui.mode !== dang_qian_mo_shi) {
      zui_xin_fan_kui = recordFeedbackAction(zui_xin_fan_kui, { type: 'set_mode', mode: dang_qian_mo_shi, now: dang_qian_shi_jian })
    }
    const guo_lv_hou_ge_qu = ge_qu_lie_biao.filter(qu_mu => !yi_biao_ji_bu_xi_huan(qu_mu, zui_xin_fan_kui))
    jie_guo.songs = guo_lv_hou_ge_qu
    const pu_guang_ji_lu = guo_lv_hou_ge_qu.reduce((dang_qian_xiang, qu_mu) => recordFeedbackAction(dang_qian_xiang, { type: 'impression', track: zhuan_gui_fan_qu_mu(qu_mu), now: dang_qian_shi_jian }), zui_xin_fan_kui)
    const bu_ding: Partial<Store> = { recommendationFeedback: pu_guang_ji_lu }
    const zui_xin_mo_shi = normalizeRecommendationMode(pu_guang_ji_lu.mode)
    if (!xuan_xiang.mode || zui_xin_mo_shi === dang_qian_mo_shi) {
      bu_ding.dailyRecommendationCache = { date: ri_qi, source: lai_yuan, mode: dang_qian_mo_shi, result: jie_guo, page: xia_yi_ye }
    }
    this.cun_chu.patch(bu_ding)
    return jie_guo
  }

  async fmNext(shou_xuan_ping_tai?: OnlineMusicSource, xuan_xiang: { reset?: boolean; mode?: RecommendationMode } = {}): Promise<FMNextResult> {
    const zhuang_tai = this.du_qu_cun_chu()
    const lai_yuan = shou_xuan_ping_tai ?? 'wy'
    const dang_qian_mo_shi = normalizeRecommendationMode(xuan_xiang.mode ?? zhuang_tai.recommendationFeedback?.mode)
    if (!xuan_xiang.reset && this.fmSession && this.man_you_ping_tai === lai_yuan && this.fmSession.state.mode === dang_qian_mo_shi && this.fmSession.queue.length >= 15) {
      const jie_guo = this.chu_dui_man_you_qu_mu(this.man_you_hui_hua_id)
      if (this.fmSession.queue.length < 20) void this.bu_chong_man_you_dui_lie(lai_yuan, this.man_you_hui_hua_id)
      return jie_guo
    }
    if (xuan_xiang.reset || !this.fmSession || this.man_you_ping_tai !== lai_yuan || this.fmSession.state.mode !== dang_qian_mo_shi) {
      this.man_you_hui_hua_id += 1
      this.fmSession = createFMSession([], { state: { mode: dang_qian_mo_shi } })
      this.man_you_ping_tai = lai_yuan
      this.man_you_bu_chi_ren_wu = null
      this.man_you_bu_chong_ji_he = null
      this.man_you_li_you_biao.clear()
    }
    const qing_qiu_hui_hua_biao_shi = this.man_you_hui_hua_id
    await this.que_bao_man_you_dui_lie(lai_yuan, qing_qiu_hui_hua_biao_shi, zhuang_tai)
    return this.chu_dui_man_you_qu_mu(qing_qiu_hui_hua_biao_shi)
  }

  private chu_dui_man_you_qu_mu(hui_hua_biao_shi_4 = this.man_you_hui_hua_id): FMNextResult {
    if (!this.fmSession || this.man_you_hui_hua_id !== hui_hua_biao_shi_4) return { tracks: [], reasonsByTrackId: {}, timeBucket: getTimeBucket(Date.now()), consecutiveSkips: 0, mode: 'balanced' }
    const ben_pi_qu_mu = this.fmSession.queue.splice(0, 15)
    this.fmSession.history = [...this.fmSession.history, ...ben_pi_qu_mu].slice(-100)
    // 记录跨批次下发的歌手冷却滑窗与 FM 曝光疲劳
    const dang_qian_shi_jian = Date.now()
    if (ben_pi_qu_mu.length) {
      recordFMRecentArtists(this.fmSession.state, ben_pi_qu_mu)
      const zhuang_tai = this.du_qu_cun_chu()
      const ji_chu_fan_kui = zhuang_tai.recommendationFeedback ?? createEmptyFeedbackState(dang_qian_shi_jian)
      const geng_xin_pu_guang = ben_pi_qu_mu.reduce(
        (lei_ji, qu_mu) => recordFeedbackAction(lei_ji, { type: 'impression', track: qu_mu, now: dang_qian_shi_jian }),
        ji_chu_fan_kui,
      )
      this.cun_chu.patch({ recommendationFeedback: geng_xin_pu_guang })
    }
    const qu_mu_li_you_ying_she: Record<string, string[]> = {}
    for (const qu_mu of ben_pi_qu_mu) {
      const jian_ming = `${qu_mu.source}:${qu_mu.id}`
      const li_you_lie_biao = this.man_you_li_you_biao.get(jian_ming) ?? []
      qu_mu_li_you_ying_she[jian_ming] = li_you_lie_biao
      qu_mu_li_you_ying_she[qu_mu.id] = li_you_lie_biao
    }
    return {
      tracks: ben_pi_qu_mu.map(zhuan_zhuo_mian_qu_mu),
      reasonsByTrackId: qu_mu_li_you_ying_she,
      timeBucket: getTimeBucket(dang_qian_shi_jian),
      consecutiveSkips: this.fmSession.state.consecutiveSkips,
      mode: this.fmSession.state.mode ?? 'balanced',
    }
  }

  private async tian_chong_man_you_dui_lie(lai_yuan: OnlineMusicSource, hui_hua_biao_shi_3: number, zhuang_tai = this.du_qu_cun_chu()): Promise<void> {
    const mu_biao_hui_hua = this.fmSession
    if (!mu_biao_hui_hua || this.man_you_hui_hua_id !== hui_hua_biao_shi_3) return
    const ting_ge_xin_hao_lie_biao = buildSignalsFromState(zhuang_tai)
    const tui_jian_gong_ying_qi = this.chuang_jian_tui_jian_gong_ying_qi(lai_yuan)
    const fan_kui_zhuang_tai = zhuang_tai.recommendationFeedback ?? createEmptyFeedbackState(Date.now())
    const dang_qian_mo_shi = normalizeRecommendationMode(mu_biao_hui_hua.state.mode ?? fan_kui_zhuang_tai.mode)
    const hua_xiang = buildUserProfile(ting_ge_xin_hao_lie_biao, { feedback: fan_kui_zhuang_tai, now: Date.now(), mode: dang_qian_mo_shi })
    const ye_ma = mu_biao_hui_hua.history.length > 0 ? Math.floor(mu_biao_hui_hua.history.length / 15) + 1 : 1
    const tui_jian_jie_guo = await recommendTracks(tui_jian_gong_ying_qi, ting_ge_xin_hao_lie_biao, { now: Date.now(), feedback: fan_kui_zhuang_tai, mode: dang_qian_mo_shi, page: ye_ma, limit: 60, maxResults: 180 })
    // 校验会话标识：若期间已切换音源、重置或切换推荐模式，立即丢弃过期补池结果
    if (this.man_you_hui_hua_id !== hui_hua_biao_shi_3 || this.fmSession !== mu_biao_hui_hua) return
    mu_biao_hui_hua.state.mode = dang_qian_mo_shi
    mu_biao_hui_hua.state.seedArtistKeys = hua_xiang.seedArtistKeys ?? []
    const yi_zhi_ji_he = new Set([...mu_biao_hui_hua.history, ...mu_biao_hui_hua.queue].map(qu_mu => `${qu_mu.source}:${qu_mu.id}`))
    for (const tiao_mu of tui_jian_jie_guo) {
      const qu_mu = zhuan_zhuo_mian_qu_mu(tiao_mu.track)
      const jian_ming = `${qu_mu.source}:${qu_mu.id}`
      if (!yi_zhi_ji_he.has(jian_ming)) {
        mu_biao_hui_hua.queue.push(zhuan_gui_fan_qu_mu(qu_mu))
        yi_zhi_ji_he.add(jian_ming)
      }
      this.man_you_li_you_biao.set(jian_ming, tiao_mu.reasons.map(tui_jian_li_you => tui_jian_li_you.text))
    }
    const pai_xu_hou_lie_biao = rerankFMQueue(mu_biao_hui_hua, {
      mode: dang_qian_mo_shi,
      seedArtistKeys: hua_xiang.seedArtistKeys,
      isSparseHistory: hua_xiang.isSparseHistory,
    })
    mu_biao_hui_hua.queue = pai_xu_hou_lie_biao
  }

  private async bu_chong_man_you_dui_lie(lai_yuan: OnlineMusicSource, hui_hua_biao_shi_2: number): Promise<void> {
    if (this.man_you_hui_hua_id !== hui_hua_biao_shi_2) return
    if (this.man_you_bu_chong_ji_he) return this.man_you_bu_chong_ji_he
    const ren_wu = this.que_bao_man_you_dui_lie(lai_yuan, hui_hua_biao_shi_2).finally(() => {
      if (this.man_you_bu_chong_ji_he === ren_wu) this.man_you_bu_chong_ji_he = null
    })
    this.man_you_bu_chong_ji_he = ren_wu
    await ren_wu
  }

  private async que_bao_man_you_dui_lie(lai_yuan: OnlineMusicSource, hui_hua_biao_shi: number, zhuang_tai = this.du_qu_cun_chu()): Promise<void> {
    if (this.man_you_hui_hua_id !== hui_hua_biao_shi) return
    if (this.man_you_bu_chi_ren_wu) return this.man_you_bu_chi_ren_wu
    const ren_wu = this.tian_chong_man_you_dui_lie(lai_yuan, hui_hua_biao_shi, zhuang_tai).finally(() => {
      if (this.man_you_bu_chi_ren_wu === ren_wu) this.man_you_bu_chi_ren_wu = null
    })
    this.man_you_bu_chi_ren_wu = ren_wu
    await ren_wu
  }

  recordRecommendationFeedback(zai_he: RecommendationFeedbackPayload): void {
    const dang_qian_shi_jian = Date.now()
    const zhuang_tai = this.du_qu_cun_chu()
    const qu_mu = zai_he.track ? zhuan_gui_fan_qu_mu(zai_he.track) : undefined
    const dang_qian_xiang = zhuang_tai.recommendationFeedback ?? createEmptyFeedbackState(dang_qian_shi_jian)
    let fan_kui_zhuang_tai = dang_qian_xiang
    if (zai_he.type === 'set_mode' && zai_he.mode) fan_kui_zhuang_tai = recordFeedbackAction(dang_qian_xiang, { type: 'set_mode', mode: zai_he.mode, now: dang_qian_shi_jian })
    else if (zai_he.type === 'dislike_track') fan_kui_zhuang_tai = recordFeedbackAction(dang_qian_xiang, { type: 'dislike_track', track: qu_mu, now: dang_qian_shi_jian })
    else if (zai_he.type === 'dislike_artist') fan_kui_zhuang_tai = recordFeedbackAction(dang_qian_xiang, { type: 'dislike_artist', track: qu_mu, artist: zai_he.artist, now: dang_qian_shi_jian })
    else if (zai_he.type === 'skip_fast') fan_kui_zhuang_tai = recordFeedbackAction(dang_qian_xiang, { type: 'skip', track: qu_mu, now: dang_qian_shi_jian })
    else if (zai_he.type === 'impression') fan_kui_zhuang_tai = recordFeedbackAction(dang_qian_xiang, { type: 'impression', track: qu_mu, now: dang_qian_shi_jian })
    else if (zai_he.type === 'complete' || zai_he.type === 'like') fan_kui_zhuang_tai = recordFeedbackAction(dang_qian_xiang, { type: 'exploration_success', now: dang_qian_shi_jian })
    const bu_ding_dui_xiang: Partial<Store> = { recommendationFeedback: fan_kui_zhuang_tai }
    if (zai_he.type === 'set_mode' && zai_he.mode && this.fmSession && this.fmSession.state.mode !== normalizeRecommendationMode(zai_he.mode)) {
      this.man_you_hui_hua_id += 1
      this.fmSession = null
      this.man_you_bu_chi_ren_wu = null
      this.man_you_bu_chong_ji_he = null
      this.man_you_li_you_biao.clear()
    }
    if (zai_he.type === 'dislike_track' && zai_he.track) {
      const jiu_ban_jian = `${zai_he.track.name}@${zai_he.track.singer}`
      bu_ding_dui_xiang.dislikeList = [...new Set([...(zhuang_tai.dislikeList ?? []), jiu_ban_jian])].slice(-500)
      if (zhuang_tai.dailyRecommendationCache) {
        bu_ding_dui_xiang.dailyRecommendationCache = { ...zhuang_tai.dailyRecommendationCache, result: { ...zhuang_tai.dailyRecommendationCache.result, songs: zhuang_tai.dailyRecommendationCache.result.songs.filter(tiao_mu => tiao_mu.id !== zai_he.track?.id && `${tiao_mu.name}@${tiao_mu.singer}` !== jiu_ban_jian) } }
      }
    }
    this.cun_chu.patch(bu_ding_dui_xiang)
    if (this.fmSession && qu_mu) {
      const ting_ge_shi_jian = zai_he.type === 'dislike_track' ? 'dislike' : zai_he.type === 'skip_fast' ? 'skip_fast' : zai_he.type === 'complete' ? 'complete' : zai_he.type === 'like' ? 'like' : null
      if (ting_ge_shi_jian) applyFMFeedback(this.fmSession, { event: ting_ge_shi_jian, track: qu_mu, elapsedSeconds: zai_he.elapsedSeconds })
    }
  }

  private async jie_xi_wy_zhong_zi_id(zhong_zi: CanonicalTrack): Promise<string | null> {
    const yuan_shi_biao_shi = String((zhong_zi.raw as any)?.songmid ?? (zhong_zi.raw as any)?.songId ?? zhong_zi.id ?? '').replace(/^wy_/, '').trim()
    if (zhong_zi.source === 'wy' && /^\d+$/.test(yuan_shi_biao_shi)) return yuan_shi_biao_shi
    const cha_xun = `${zhong_zi.name} ${zhong_zi.singer}`.trim()
    if (!cha_xun) return null
    return this.huan_cun_dui_xiang(`wy-seed-id:${cha_xun.toLowerCase()}`, async () => {
      try {
        const jie_guo = await this.search(cha_xun, 'wy', 1)
        const shou_xiang = jie_guo.list[0]
        const pi_pei_biao_shi = String(shou_xiang?.songmid ?? shou_xiang?.songId ?? shou_xiang?.id ?? '').replace(/^wy_/, '').trim()
        return /^\d+$/.test(pi_pei_biao_shi) ? pi_pei_biao_shi : null
      } catch {
        return null
      }
    }, 6 * 60 * 60_000, 24 * 60 * 60_000)
  }

  private chuang_jian_tui_jian_gong_ying_qi(lai_yuan: OnlineMusicSource): RecommendationProvider {
    return {
      searchSongs: async (cha_xun_can_shu, ye_ma, mei_ye_tiao_shu) => (await this.search(cha_xun_can_shu, lai_yuan, ye_ma)).list.slice(0, mei_ye_tiao_shu).map(zhuan_gui_fan_qu_mu),
      searchPlaylists: async (cha_xun_can_shu, ye_ma, mei_ye_tiao_shu) => (await this.searchPlaylists(cha_xun_can_shu, lai_yuan, ye_ma)).list.slice(0, mei_ye_tiao_shu).map(zhuan_gui_fan_ge_dan),
      getPlaylistTracks: async (ge_dan_shu_ju, mei_ye_tiao_shu = 100) => {
        const ge_dan_lai_yuan = (zai_xian_ping_tai_lie_biao.includes(ge_dan_shu_ju.source as any) ? ge_dan_shu_ju.source : lai_yuan) as OnlineMusicSource
        return (await this.playlist(ge_dan_lai_yuan, ge_dan_shu_ju.id, 1)).list.slice(0, mei_ye_tiao_shu).map(zhuan_gui_fan_qu_mu)
      },
      getSimilarSongs: async (zhong_zi, shang_xian = 15) => {
        // 策略：网易云优先；若网易云返回不足（如无版权灰歌），自动按需补位 QQ 相似曲
        const qu_zhong_ying_she = new Map<string, CanonicalTrack>()
        const zhui_jia = (lie_biao: CanonicalTrack[]) => {
          for (const xiang of lie_biao) {
            const jian = getTrackDedupeKey(xiang)
            if (jian && !qu_zhong_ying_she.has(jian)) qu_zhong_ying_she.set(jian, xiang)
          }
        }
        const bian_liang_wy_biao_shi_2 = await this.jie_xi_wy_zhong_zi_id(zhong_zi)
        if (bian_liang_wy_biao_shi_2 && sdk_ping_tai_biao.wy?.simi?.getSimilarSongs) {
          const wy_jie_guo = await this.huan_cun_dui_xiang(`simi:songs:wy:${bian_liang_wy_biao_shi_2}:${shang_xian}`, async () => {
            try {
              const xiang_ying = await sdk_ping_tai_biao.wy.simi.getSimilarSongs(bian_liang_wy_biao_shi_2, shang_xian)
              return gui_fan_xiang_ying(xiang_ying, 'wy').list.map(zhuan_gui_fan_qu_mu)
            } catch {
              return []
            }
          }, 30 * 60_000, 4 * 60 * 60_000)
          zhui_jia(wy_jie_guo)
        }
        if (qu_zhong_ying_she.size < 5 && sdk_ping_tai_biao.tx?.simi?.getSimilarSongs) {
          const tx_jian = `${zhong_zi.source === 'tx' ? zhong_zi.id : ''}:${zhong_zi.name}:${zhong_zi.singer}`.toLowerCase()
          const tx_jie_guo = await this.huan_cun_dui_xiang(`simi:songs:tx:${tx_jian}:${shang_xian}`, async () => {
            try {
              const yuan_shi_bian_liang_tx_biao_shi = zhong_zi.source === 'tx' ? ((zhong_zi.raw as any)?.songId ?? (zhong_zi.raw as any)?.meta?.songId ?? zhong_zi.id) : undefined
              const xiang_ying = await sdk_ping_tai_biao.tx.simi.getSimilarSongs({ songId: yuan_shi_bian_liang_tx_biao_shi, name: zhong_zi.name, singer: zhong_zi.singer }, shang_xian)
              return gui_fan_xiang_ying(xiang_ying, 'tx').list.map(zhuan_gui_fan_qu_mu)
            } catch {
              return []
            }
          }, 30 * 60_000, 4 * 60 * 60_000)
          zhui_jia(tx_jie_guo)
        }
        return [...qu_zhong_ying_she.values()].slice(0, shang_xian)
      },
      getSimilarPlaylists: async (zhong_zi, shang_xian = 8) => {
        const bian_liang_wy_biao_shi = await this.jie_xi_wy_zhong_zi_id(zhong_zi)
        if (!bian_liang_wy_biao_shi || !sdk_ping_tai_biao.wy?.simi?.getSimilarPlaylists) return []
        return this.huan_cun_dui_xiang(`simi:playlists:wy:${bian_liang_wy_biao_shi}:${shang_xian}`, async () => {
          try {
            const xiang_ying = await sdk_ping_tai_biao.wy.simi.getSimilarPlaylists(bian_liang_wy_biao_shi, shang_xian)
            const lie_biao = Array.isArray(xiang_ying?.list) ? xiang_ying.list : []
            return lie_biao.map((xiang: any) => zhuan_gui_fan_ge_dan({
              id: zhuan_zi_fu_chuan(xiang.id),
              name: zhuan_zi_fu_chuan(xiang.name),
              cover: zhuan_zi_fu_chuan(xiang.img ?? xiang.cover),
              author: zhuan_zi_fu_chuan(xiang.author),
              desc: zhuan_zi_fu_chuan(xiang.desc),
              playCount: xiang.playCount != null ? String(xiang.playCount) : xiang.play_count,
              total: Number(xiang.total ?? 0) || undefined,
              source: 'wy',
              tags: Array.isArray(xiang.tags) ? xiang.tags : [],
            }))
          } catch {
            return []
          }
        }, 30 * 60_000, 4 * 60 * 60_000)
      },
      getChartTracks: async (mei_ye_tiao_shu = 100) => {
        const bang_dan_lie_biao = await this.charts(lai_yuan)
        if (!bang_dan_lie_biao[0]) return []
        return (await this.chartTracks(lai_yuan, bang_dan_lie_biao[0].bangid, 1)).list.slice(0, mei_ye_tiao_shu).map(zhuan_gui_fan_qu_mu)
      },
      getHotPlaylists: async (mei_ye_tiao_shu = 30) => (await this.playlists(lai_yuan, undefined, 1)).list.slice(0, mei_ye_tiao_shu).map(zhuan_gui_fan_ge_dan),
    }
  }

  private gui_fan_ping_lun(tiao_mu: any): CommentItem {
    const yong_hu = (tiao_mu.user && typeof tiao_mu.user === 'object' ? tiao_mu.user : null) ?? (tiao_mu.u && typeof tiao_mu.u === 'object' ? tiao_mu.u : null) ?? {}
    const hui_fu_lie_biao = tiao_mu.beReplied ?? tiao_mu.reply ?? tiao_mu.replies ?? tiao_mu.SubComments ?? tiao_mu.middlecommentcontent ?? []
    const qq_ni_cheng = typeof tiao_mu.rootcommentnick === 'string'
      ? tiao_mu.rootcommentnick.replace(/^@/, '')
      : (typeof tiao_mu.replynick === 'string' ? tiao_mu.replynick.replace(/^@/, '') : '')
    const yuan_shi_shi_jian = tiao_mu.time ?? tiao_mu.PubTime
    const shi_jian_hao_miao = yuan_shi_shi_jian != null && Number.isFinite(Number(yuan_shi_shi_jian))
      ? (String(yuan_shi_shi_jian).length <= 10 ? Number(yuan_shi_shi_jian) * 1000 : Number(yuan_shi_shi_jian))
      : null
    const yuan_shi_wen_ben = zhuan_zi_fu_chuan(
      tiao_mu.content ?? tiao_mu.Content ?? tiao_mu.text ?? tiao_mu.comment ?? tiao_mu.rootcommentcontent ?? tiao_mu.subcommentcontent,
    ).replace(/\\n/g, '\n')
    const hui_fu_gui_fan = Array.isArray(hui_fu_lie_biao)
      ? hui_fu_lie_biao.filter(Boolean).map((hui_fu_xiang: any) => this.gui_fan_ping_lun(hui_fu_xiang)).filter(xiang => xiang.text)
      : []
    const zhi_wen_hou_bei = `${tiao_mu.SeqNo ?? ''}_${tiao_mu.PubTime ?? yuan_shi_shi_jian ?? ''}_${yuan_shi_wen_ben.slice(0, 24)}`
    return {
      id: zhuan_zi_fu_chuan(
        tiao_mu.commentId ?? tiao_mu.id ?? tiao_mu.cid ?? tiao_mu.CmId ?? tiao_mu.subcommentid ?? (tiao_mu.rootcommentid ? `${tiao_mu.rootcommentid}_${tiao_mu.commentid ?? ''}` : zhi_wen_hou_bei),
      ),
      text: yuan_shi_wen_ben,
      userName: zhuan_zi_fu_chuan(yong_hu.nickname ?? yong_hu.nick ?? tiao_mu.userName ?? tiao_mu.Nick ?? tiao_mu.nick ?? qq_ni_cheng) || '匿名听友',
      avatar: yong_hu.avatarUrl ?? yong_hu.avatar ?? tiao_mu.avatar ?? tiao_mu.Avatar ?? tiao_mu.avatarurl,
      timeStr: tiao_mu.timeStr ?? (shi_jian_hao_miao ? new Date(shi_jian_hao_miao).toLocaleString() : undefined),
      likedCount: Number(tiao_mu.likedCount ?? tiao_mu.likeCount ?? tiao_mu.PraiseNum ?? tiao_mu.praisenum ?? 0) || 0,
      reply: hui_fu_gui_fan.length ? hui_fu_gui_fan : undefined,
    }
  }

  private ping_lun_wang_ye_lian_jie(lai_yuan: 'wy' | 'tx', qu_mu: Track): string {
    const biao_shi_biao_shi = lai_yuan === 'wy'
      ? String(qu_mu.songmid ?? qu_mu.songId ?? qu_mu.meta?.songId ?? qu_mu.id).replace(/^wy_/, '')
      : String(qu_mu.songmid ?? qu_mu.meta?.songId ?? qu_mu.songId ?? qu_mu.id).replace(/^tx_/, '')
    return lai_yuan === 'wy' ? `https://music.163.com/song?id=${encodeURIComponent(biao_shi_biao_shi)}` : `https://y.qq.com/n/ryqq/songDetail/${encodeURIComponent(biao_shi_biao_shi)}`
  }

  async search(guan_jian_ci: string, lai_yuan: string, ye_ma = 1, xuan_xiang?: { refresh?: boolean }): Promise<SearchResult> {
    return this.huan_cun_dui_xiang(`search:${lai_yuan}:${guan_jian_ci.trim().toLowerCase()}:${ye_ma}`, () => this.sou_suo_xin_xian(guan_jian_ci, lai_yuan, ye_ma), 3 * 60_000, 15 * 60_000, xuan_xiang?.refresh)
  }

  private async sou_suo_xin_xian(guan_jian_ci: string, lai_yuan: string, ye_ma = 1): Promise<SearchResult> {
    try {
      const jie_guo = await sdk_ping_tai_biao[lai_yuan]?.musicSearch?.search(guan_jian_ci, ye_ma, 30)
      const gui_fan_jie_guo = gui_fan_xiang_ying(jie_guo, lai_yuan)
      return { ...gui_fan_jie_guo, source: lai_yuan as SearchResult['source'] }
    } catch (cuo_wu) {
      if (lai_yuan !== 'wy') throw cuo_wu
      return wang_yi_yun_sou_suo_hou_bei(guan_jian_ci, ye_ma)
    }
  }

  async lyric(qu_mu: Track, xuan_xiang?: { refresh?: boolean }): Promise<{ lyric: string; tlyric?: string; rlyric?: string; lxlyric?: string }> {
    const shi_ben_di = qu_mu.source === 'local' || Boolean(qu_mu.filePath)
    const zi_dai_ge_ci = qu_mu.lrc?.trim()
      ? {
          lyric: qu_mu.lrc,
          ...(qu_mu.tlyric ? { tlyric: qu_mu.tlyric } : {}),
          ...(qu_mu.rlyric ? { rlyric: qu_mu.rlyric } : {}),
          ...(qu_mu.lxlyric ? { lxlyric: qu_mu.lxlyric } : {}),
        }
      : null

    if (shi_ben_di && !xuan_xiang?.refresh) {
      if (zi_dai_ge_ci) return zi_dai_ge_ci
      const ben_di_wen_jian_ge_ci = await du_qu_tong_ming_ge_ci_wen_jian(qu_mu.filePath)
      if (ben_di_wen_jian_ge_ci) return { lyric: ben_di_wen_jian_ge_ci }
    }

    let mu_biao_qu_mu: Track | null = qu_mu
    let huan_cun_jian = `lyric:${qu_mu.source}:${qu_mu.id}`
    if (shi_ben_di) {
      mu_biao_qu_mu = this.huan_yuan_ben_di_zai_xian_qu_mu(qu_mu)
      if (mu_biao_qu_mu) {
        huan_cun_jian = `lyric:${mu_biao_qu_mu.source}:${mu_biao_qu_mu.id}`
      } else {
        if (!qu_mu.name?.trim()) return zi_dai_ge_ci ?? { lyric: '' }
        huan_cun_jian = `lyric:local:${qu_mu.id}:${qu_mu.name.trim().toLowerCase()}:${(qu_mu.singer ?? '').trim().toLowerCase()}`
      }
    }

    const jie_guo = await this.huan_cun_dui_xiang(
      huan_cun_jian,
      () => (mu_biao_qu_mu ? this.ge_ci_xin_xian(mu_biao_qu_mu) : this.kua_ping_tai_ge_ci_xin_xian(qu_mu, ['wy', 'tx', 'kw', 'kg', 'mg'])),
      30 * 60_000,
      24 * 60 * 60_000,
      xuan_xiang?.refresh,
    )
    if (!jie_guo.lyric?.trim()) {
      this.jie_kou_huan_cun.delete(huan_cun_jian)
      if (shi_ben_di) {
        if (zi_dai_ge_ci) return zi_dai_ge_ci
        const ben_di_wen_jian_ge_ci = await du_qu_tong_ming_ge_ci_wen_jian(qu_mu.filePath)
        if (ben_di_wen_jian_ge_ci) return { lyric: ben_di_wen_jian_ge_ci }
      }
    }
    return jie_guo
  }

  private huan_yuan_ben_di_zai_xian_qu_mu(qu_mu: Track): Track | null {
    const yuan_lai_yuan = qu_mu.meta?.originSource
    if (shi_zai_xian_ping_tai(yuan_lai_yuan)) {
      const { filePath: _lu_jing, ...qi_yu_yuan_shu_ju } = qu_mu.meta ?? {}
      const yuan_ge_qu_mid = qu_mu.meta?.originSongmid ?? qu_mu.songmid ?? qu_mu.meta?.songId
      const yuan_biao_shi = zhuan_zi_fu_chuan(qu_mu.meta?.originId ?? yuan_ge_qu_mid ?? qu_mu.id).trim() || qu_mu.id
      return {
        ...qu_mu,
        id: yuan_biao_shi,
        source: yuan_lai_yuan,
        songmid: yuan_ge_qu_mid,
        songId: qu_mu.songId ?? qu_mu.meta?.id ?? qu_mu.meta?.songId,
        lrcUrl: qu_mu.lrcUrl ?? qu_mu.meta?.lrcUrl,
        mrcUrl: qu_mu.mrcUrl ?? qu_mu.meta?.mrcUrl,
        trcUrl: qu_mu.trcUrl ?? qu_mu.meta?.trcUrl,
        hash: qu_mu.hash ?? qu_mu.meta?.hash,
        strMediaMid: qu_mu.strMediaMid ?? qu_mu.meta?.strMediaMid,
        copyrightId: qu_mu.copyrightId ?? qu_mu.meta?.copyrightId,
        filePath: undefined,
        meta: {
          ...qi_yu_yuan_shu_ju,
          ...(yuan_ge_qu_mid != null ? { songId: yuan_ge_qu_mid } : {}),
        },
      }
    }
    if (qu_mu.filePath) {
      const bi_jiao_jian = gui_fan_lu_jing_jian(qu_mu.filePath)
      const pi_pei_xia_zai = (this.du_qu_cun_chu().downloads ?? []).find(
        ji_lu => Boolean(ji_lu.filePath) && gui_fan_lu_jing_jian(ji_lu.filePath) === bi_jiao_jian && shi_zai_xian_ping_tai(ji_lu.track?.source),
      )
      if (pi_pei_xia_zai?.track) {
        const { filePath: _lu_jing_2, ...qi_yu_yuan_shu_ju_2 } = pi_pei_xia_zai.track.meta ?? {}
        return {
          ...pi_pei_xia_zai.track,
          filePath: undefined,
          meta: qi_yu_yuan_shu_ju_2,
        }
      }
    }
    return null
  }

  private pi_pei_ge_ci_qu_mu(yuan_qu: Track, hou_xuan_lie_biao: Track[]): Track | null {
    if (!hou_xuan_lie_biao.length) return null
    const jing_que = yin_yue_sdk.rankMusicVersions(yuan_qu, hou_xuan_lie_biao)
    if (jing_que[0]) return jing_que[0]
    const gui_yi = (wen_ben: unknown) => String(wen_ben ?? '')
      .toLowerCase()
      .replace(/[(（[【][^()（）[\]【】]*[)）\]】]/g, '')
      .replace(/[\s'’"“”,，、.。!！?？:：;；_\-/&|]+/g, '')
    const fen_ge_shou = (wen_ben: unknown) => String(wen_ben ?? '')
      .toLowerCase()
      .split(/、|,|，|\/|&|\+|;/)
      .map(xiang => gui_yi(xiang))
      .filter(Boolean)
    const shi_za_yin = (biao_ti: string) => /伴奏|纯音乐|无人声|dj版|remix|翻唱|cover|karaoke|instrumental/i.test(biao_ti)
    const mu_biao_biao_ti = gui_yi(yuan_qu.name)
    if (!mu_biao_biao_ti) return null
    const mu_biao_ge_shou = fen_ge_shou(yuan_qu.singer)
    const yuan_shi_za_yin = shi_za_yin(yuan_qu.name)
    let zui_jia: Track | null = null
    let zui_gao_fen = -Infinity
    for (const hou_xuan of hou_xuan_lie_biao) {
      const hou_xuan_biao_ti = gui_yi(hou_xuan.name)
      if (!hou_xuan_biao_ti) continue
      const biao_ti_jing_que = hou_xuan_biao_ti === mu_biao_biao_ti
      const duan_chang = Math.min(hou_xuan_biao_ti.length, mu_biao_biao_ti.length)
      const chang_du_bi = duan_chang / Math.max(hou_xuan_biao_ti.length, mu_biao_biao_ti.length)
      const biao_ti_bao_han = !biao_ti_jing_que && duan_chang >= 3 && chang_du_bi >= 0.55 &&
        (hou_xuan_biao_ti.includes(mu_biao_biao_ti) || mu_biao_biao_ti.includes(hou_xuan_biao_ti))
      if (!biao_ti_jing_que && !biao_ti_bao_han) continue
      const hou_xuan_ge_shou = fen_ge_shou(hou_xuan.singer)
      let jing_que_ge_shou = 0
      let bao_han_ge_shou = 0
      for (const ge_shou of mu_biao_ge_shou) {
        if (hou_xuan_ge_shou.some(xiang => xiang === ge_shou)) {
          jing_que_ge_shou += 1
        } else if (ge_shou.length >= 2 && hou_xuan_ge_shou.some(xiang => xiang.length >= 2 && (xiang.includes(ge_shou) || ge_shou.includes(xiang)))) {
          bao_han_ge_shou += 1
        }
      }
      const ge_shou_ming_zhong = jing_que_ge_shou + bao_han_ge_shou
      if (mu_biao_ge_shou.length > 0 && ge_shou_ming_zhong === 0) continue
      if (mu_biao_ge_shou.length === 0 && !biao_ti_jing_que) continue
      let fen_shu = biao_ti_jing_que ? 60 : 35
      fen_shu += jing_que_ge_shou * 45 + bao_han_ge_shou * 30
      if (!yuan_shi_za_yin && shi_za_yin(hou_xuan.name)) fen_shu -= 30
      const zui_di_yu_zhi = mu_biao_ge_shou.length > 0 ? 80 : 60
      if (fen_shu < zui_di_yu_zhi) continue
      if (fen_shu > zui_gao_fen) {
        zui_gao_fen = fen_shu
        zui_jia = hou_xuan
      }
    }
    return zui_jia
  }

  private async kua_ping_tai_ge_ci_xin_xian(
    qu_mu: Track,
    ping_tai_lie_biao: readonly OnlineMusicSource[],
  ): Promise<{ lyric: string; tlyric?: string; rlyric?: string; lxlyric?: string }> {
    const guan_jian_ci = `${qu_mu.name} ${qu_mu.singer ?? ''}`.trim()
    if (!guan_jian_ci || !ping_tai_lie_biao.length) return { lyric: '' }
    let cha_zhao_jie_guo: { lyric: string; tlyric?: string; rlyric?: string; lxlyric?: string } | null = null
    let xia_yi_ge = 0
    const gong_zuo_xie_cheng = async (): Promise<void> => {
      while (!cha_zhao_jie_guo && xia_yi_ge < ping_tai_lie_biao.length) {
        const lai_yuan = ping_tai_lie_biao[xia_yi_ge++]
        try {
          const jie_guo = await this.search(guan_jian_ci, lai_yuan, 1)
          const pi_pei_qu_mu = this.pi_pei_ge_ci_qu_mu(qu_mu, jie_guo.list)
          if (!pi_pei_qu_mu) continue
          const hou_bei_jie_guo = await sdk_ping_tai_biao[lai_yuan]?.getLyric?.(this.zhuan_sdk_qu_mu(pi_pei_qu_mu))?.promise
          const qing_qiu_ti = jie_bao_shu_ju(hou_bei_jie_guo) ?? hou_bei_jie_guo ?? {}
          const ge_ci_shu_ju = typeof qing_qiu_ti === 'string' ? qing_qiu_ti : qing_qiu_ti.lyric ?? qing_qiu_ti.lrc?.lyric ?? ''
          if (ge_ci_shu_ju) {
            cha_zhao_jie_guo = { lyric: ge_ci_shu_ju, tlyric: qing_qiu_ti.tlyric, rlyric: qing_qiu_ti.rlyric, lxlyric: qing_qiu_ti.lxlyric }
          }
        } catch {
          // 继续尝试其他平台。
        }
      }
    }
    await Promise.all(Array.from({ length: Math.min(2, ping_tai_lie_biao.length) }, () => gong_zuo_xie_cheng()))
    return cha_zhao_jie_guo ?? { lyric: '' }
  }

  private async ge_ci_xin_xian(qu_mu: Track): Promise<{ lyric: string; tlyric?: string; rlyric?: string; lxlyric?: string }> {
    if (qu_mu.source === 'local' || qu_mu.filePath) {
      return this.kua_ping_tai_ge_ci_xin_xian(qu_mu, ['wy', 'tx', 'kw', 'kg', 'mg'])
    }
    try {
      const jie_guo = await sdk_ping_tai_biao[qu_mu.source]?.getLyric?.(this.zhuan_sdk_qu_mu(qu_mu))?.promise
      const qing_qiu_ti = jie_bao_shu_ju(jie_guo) ?? jie_guo ?? {}
      const ge_ci_shu_ju = typeof qing_qiu_ti === 'string' ? qing_qiu_ti : qing_qiu_ti.lyric ?? qing_qiu_ti.lrc?.lyric ?? ''
      if (ge_ci_shu_ju) return { lyric: ge_ci_shu_ju, tlyric: qing_qiu_ti.tlyric, rlyric: qing_qiu_ti.rlyric, lxlyric: qing_qiu_ti.lxlyric }
    } catch (cuo_wu) {
      if (qu_mu.source === 'mg' && qu_mu.lrcUrl) {
        try {
          const xiang_ying = await fetch(qu_mu.lrcUrl, { signal: AbortSignal.timeout(10000) })
          if (xiang_ying.ok) return { lyric: await xiang_ying.text() }
        } catch {
          // 继续跨平台兜底。
        }
      }
    }
    const hou_bei_ping_tai_lie_biao = zai_xian_ping_tai_lie_biao.filter(lai_yuan => lai_yuan !== qu_mu.source)
    return this.kua_ping_tai_ge_ci_xin_xian(qu_mu, hou_bei_ping_tai_lie_biao)
  }

  async pic(qu_mu: Track, xuan_xiang?: { refresh?: boolean }): Promise<string> {
    if (qu_mu.img) return qu_mu.img
    return this.huan_cun_dui_xiang(`pic:${qu_mu.source}:${qu_mu.id}`, async () => {
      const jie_guo = await sdk_ping_tai_biao[qu_mu.source]?.getPic?.(this.zhuan_sdk_qu_mu(qu_mu))
      const shu_zhi = typeof jie_guo === 'string' ? jie_guo : jie_bao_shu_ju(jie_guo)?.url ?? jie_bao_shu_ju(jie_guo)?.picUrl ?? ''
      return String(shu_zhi)
    }, 30 * 60_000, 24 * 60 * 60_000, xuan_xiang?.refresh)
  }

  async resolve(
    qu_mu: Track,
    xuan_xiang?: { quality?: AudioQuality; refresh?: boolean; excludeUrls?: string[]; skipDiskCache?: boolean; traceId?: string },
  ): Promise<ResolveResult> {
    if (qu_mu.source === 'local' || qu_mu.filePath) {
      if (!qu_mu.filePath) throw new Error('本地歌曲缺少文件路径')
      const di_zhi = this.yin_pin_dai_li.registerLocalFile(qu_mu.filePath)
      return {
        url: di_zhi,
        rawUrl: di_zhi,
        quality: 'local',
        source: 'local',
        cacheSource: 'local',
        timing: { resolveMs: 0, cacheHit: false, prerollHit: false, diskHit: false },
      }
    }
    const dang_qian_cun_chu = this.du_qu_cun_chu()
    const yin_zhi = xuan_xiang?.quality ?? (dang_qian_cun_chu.setting.playQuality as AudioQuality) ?? '320k'
    const xuan_zhong_yin_yuan_id = dang_qian_cun_chu.selectedApiId ?? ''
    const huan_cun_jian = buildAudioLogicalKey(qu_mu.source, qu_mu.id, yin_zhi, xuan_zhong_yin_yuan_id)
    const pai_chu_di_zhi_ji = new Set((xuan_xiang?.excludeUrls ?? []).filter((di_zhi): di_zhi is string => typeof di_zhi === 'string' && di_zhi.length > 0))
    const xu_yao_qiang_shua = Boolean(xuan_xiang?.refresh) || pai_chu_di_zhi_ji.size > 0
    const kai_shi_shi_jian = performance.now()

    this.qiang_zhan_di_you_yu_re(huan_cun_jian)

    if (xu_yao_qiang_shua) {
      const jiu_huan_cun = this.jie_xi_huan_cun.get(huan_cun_jian)
      if (jiu_huan_cun?.value.rawUrl) this.yin_pin_dai_li.evictPreroll?.(jiu_huan_cun.value.rawUrl)
      this.yin_pin_ci_pan_huan_cun?.evictByLogicalKey(huan_cun_jian)
      this.jie_xi_huan_cun.delete(huan_cun_jian)
      this.jin_xing_zhong_jie_xi_biao.delete(huan_cun_jian)
      this.jie_xi_dai_ci_biao.set(huan_cun_jian, (this.jie_xi_dai_ci_biao.get(huan_cun_jian) ?? 0) + 1)
      for (const shi_xiao_di_zhi of pai_chu_di_zhi_ji) this.yin_pin_dai_li.evictPreroll?.(shi_xiao_di_zhi)
    } else {
      // 1. 优先查 L2 完整音频磁盘缓存：0 联网请求、0 音源脚本、本地直播秒出声
      if (!xuan_xiang?.skipDiskCache && this.yin_pin_ci_pan_huan_cun?.isEnabled()) {
        const ci_pan_ming_zhong = this.yin_pin_ci_pan_huan_cun.getCompleteFile(huan_cun_jian, { requestedQuality: yin_zhi })
        if (ci_pan_ming_zhong) {
          try {
            const ben_di_dai_li_di_zhi = this.yin_pin_dai_li.registerLocalFile(ci_pan_ming_zhong.filePath)
            return {
              url: ben_di_dai_li_di_zhi,
              rawUrl: ci_pan_ming_zhong.filePath,
              quality: ci_pan_ming_zhong.actualQuality,
              source: ci_pan_ming_zhong.actualSource,
              apiId: ci_pan_ming_zhong.apiId,
              cacheSource: 'disk',
              timing: {
                resolveMs: Math.round(performance.now() - kai_shi_shi_jian),
                cacheHit: true,
                prerollHit: true,
                diskHit: true,
              },
            }
          } catch {
            this.yin_pin_ci_pan_huan_cun.evictByLogicalKey(huan_cun_jian)
          }
        }
      }
      // 2. 查内存 URL 缓存（若 skipDiskCache 如用于高音质下载，确保不命中先前降级后的低音质缓存）
      const huan_cun_xiang = this.jie_xi_huan_cun.get(huan_cun_jian)
      if (
        huan_cun_xiang &&
        huan_cun_xiang.expiresAt > Date.now() &&
        (!xuan_xiang?.skipDiskCache || huan_cun_xiang.value.quality === yin_zhi)
      ) {
        return {
          ...huan_cun_xiang.value,
          cacheSource: 'memory',
          timing: {
            resolveMs: Math.round(performance.now() - kai_shi_shi_jian),
            cacheHit: true,
            prerollHit: this.yin_pin_dai_li.hasPreroll(huan_cun_xiang.value.rawUrl),
            diskHit: false,
          },
        }
      }
    }

    const qing_qiu_dai_ci = this.jie_xi_dai_ci_biao.get(huan_cun_jian) ?? 0
    const gong_xiang_xiang = xu_yao_qiang_shua ? undefined : this.jin_xing_zhong_jie_xi_biao.get(huan_cun_jian)
    let ren_wu = gong_xiang_xiang?.promise
    if (!ren_wu) {
      const xin_ren_wu = this.jie_xi_xin_xian(qu_mu, yin_zhi, huan_cun_jian, qing_qiu_dai_ci, pai_chu_di_zhi_ji)
      ren_wu = xin_ren_wu
      if (!xu_yao_qiang_shua) {
        this.jin_xing_zhong_jie_xi_biao.set(huan_cun_jian, { promise: xin_ren_wu, directOnly: false })
        void xin_ren_wu.finally(() => {
          if (this.jin_xing_zhong_jie_xi_biao.get(huan_cun_jian)?.promise === xin_ren_wu) {
            this.jin_xing_zhong_jie_xi_biao.delete(huan_cun_jian)
          }
        }).catch(() => undefined)
      }
    }
    let jie_guo = await ren_wu
    if (!jie_guo && gong_xiang_xiang) {
      const zui_xin_dai_ci = this.jie_xi_dai_ci_biao.get(huan_cun_jian) ?? 0
      // 仅当共享的直连预热是“真实失败”而非“被取消”时，才直接跳到增量跨源；若被取消则照常执行完整直连+跨源
      const zhi_lian_zhen_shi_bai = gong_xiang_xiang.directOnly && !gong_xiang_xiang.wasAborted?.()
      const hou_bei_ren_wu = zhi_lian_zhen_shi_bai
        ? this.kua_ping_tai_zeng_liang_jie_xi(qu_mu, yin_zhi, huan_cun_jian, zui_xin_dai_ci, pai_chu_di_zhi_ji)
        : this.jie_xi_xin_xian(qu_mu, yin_zhi, huan_cun_jian, zui_xin_dai_ci, pai_chu_di_zhi_ji)
      this.jin_xing_zhong_jie_xi_biao.set(huan_cun_jian, { promise: hou_bei_ren_wu, directOnly: false })
      void hou_bei_ren_wu.finally(() => {
        if (this.jin_xing_zhong_jie_xi_biao.get(huan_cun_jian)?.promise === hou_bei_ren_wu) {
          this.jin_xing_zhong_jie_xi_biao.delete(huan_cun_jian)
        }
      }).catch(() => undefined)
      jie_guo = await hou_bei_ren_wu
    }
    if (!jie_guo) throw new Error('未获取到可播放地址（内置或当前音源节点可能暂不可用），请前往「自定义音源」导入/切换有效 LX 音源后重试')
    return {
      ...jie_guo,
      cacheSource: jie_guo.cacheSource ?? 'network',
      timing: {
        ...(jie_guo.timing ?? {}),
        resolveMs: Math.round(performance.now() - kai_shi_shi_jian),
        cacheHit: false,
        prerollHit: Boolean(jie_guo.timing?.prerollHit),
        diskHit: false,
      },
    }
  }

  async prefetch(
    qu_mu: Track,
    xuan_xiang?: { quality?: AudioQuality; depth?: 'url' | 'light' | 'full'; priority?: 'high' | 'normal' | 'low' },
  ): Promise<ResolveResult | null> {
    const dang_qian_cun_chu = this.du_qu_cun_chu()
    const yin_zhi = xuan_xiang?.quality ?? (dang_qian_cun_chu.setting.playQuality as AudioQuality) ?? '320k'
    if (qu_mu.source === 'local' || qu_mu.filePath) return this.resolve(qu_mu, { quality: yin_zhi })
    const shen_du = xuan_xiang?.depth ?? 'full'
    const you_xian_ji = xuan_xiang?.priority ?? 'normal'
    const you_xian_zhi = you_xian_ji === 'high' ? 2 : you_xian_ji === 'normal' ? 1 : 0
    const qu_mu_jian = `${qu_mu.source}:${qu_mu.id}`
    const huan_cun_jian = buildAudioLogicalKey(qu_mu.source, qu_mu.id, yin_zhi, dang_qian_cun_chu.selectedApiId ?? '')

    const jian_cha_yi_ming_zhong = (): ResolveResult | null => {
      if (this.yin_pin_ci_pan_huan_cun?.isEnabled()) {
        const ci_pan_ming_zhong = this.yin_pin_ci_pan_huan_cun.getCompleteFile(huan_cun_jian, { requestedQuality: yin_zhi })
        if (ci_pan_ming_zhong) {
          try {
            const ben_di_dai_li_di_zhi = this.yin_pin_dai_li.registerLocalFile(ci_pan_ming_zhong.filePath)
            return {
              url: ben_di_dai_li_di_zhi,
              rawUrl: ci_pan_ming_zhong.filePath,
              quality: ci_pan_ming_zhong.actualQuality,
              source: ci_pan_ming_zhong.actualSource,
              apiId: ci_pan_ming_zhong.apiId,
              cacheSource: 'disk',
              timing: { resolveMs: 0, cacheHit: true, prerollHit: true, diskHit: true },
            }
          } catch {
            this.yin_pin_ci_pan_huan_cun.evictByLogicalKey(huan_cun_jian)
          }
        }
      }
      const huan_cun_xiang = this.jie_xi_huan_cun.get(huan_cun_jian)
      if (huan_cun_xiang && huan_cun_xiang.expiresAt > Date.now()) {
        const yi_yu_re = this.yin_pin_dai_li.hasPreroll(huan_cun_xiang.value.rawUrl)
        if (shen_du === 'url' || yi_yu_re) {
          return {
            ...huan_cun_xiang.value,
            cacheSource: 'memory',
            timing: { resolveMs: 0, cacheHit: true, prerollHit: yi_yu_re, diskHit: false },
          }
        }
      }
      return null
    }

    const chu_ci_ming_zhong = jian_cha_yi_ming_zhong()
    if (chu_ci_ming_zhong) return chu_ci_ming_zhong

    if (this.yu_re_bing_fa_shu >= 2) {
      const huo_de_cao = await new Promise<boolean>(wan_cheng_hui_diao => {
        const deng_dai_xiang = {
          priority: you_xian_zhi,
          key: huan_cun_jian,
          trackKey: qu_mu_jian,
          canceled: false,
          resolve: wan_cheng_hui_diao,
        }
        const cha_ru_suo_yin = this.yu_re_deng_dai_dui_lie.findIndex(xiang => xiang.priority < you_xian_zhi)
        if (cha_ru_suo_yin === -1) this.yu_re_deng_dai_dui_lie.push(deng_dai_xiang)
        else this.yu_re_deng_dai_dui_lie.splice(cha_ru_suo_yin, 0, deng_dai_xiang)
      })
      if (!huo_de_cao) return null
    }

    this.yu_re_bing_fa_shu += 1
    const kong_zhi_qi = new AbortController()
    this.yu_re_kong_zhi_qi_biao.set(huan_cun_jian, { controller: kong_zhi_qi, priority: you_xian_ji, trackKey: qu_mu_jian })
    try {
      // 出队后二次检查缓存，避免排队期间已被其他预热或前台点播解析完成而重复发请求
      const er_ci_ming_zhong = jian_cha_yi_ming_zhong()
      if (er_ci_ming_zhong) return er_ci_ming_zhong

      let ren_wu = this.jin_xing_zhong_jie_xi_biao.get(huan_cun_jian)?.promise
      if (!ren_wu) {
        const qing_qiu_dai_ci = this.jie_xi_dai_ci_biao.get(huan_cun_jian) ?? 0
        const xin_ren_wu = this.jin_zhi_lian_jie_xi(qu_mu, yin_zhi, huan_cun_jian, qing_qiu_dai_ci, {
          depth: shen_du,
          signal: kong_zhi_qi.signal,
        })
        ren_wu = xin_ren_wu
        // 仅 depth === 'full' 允许共享为完整直连在途任务；light 单源试探失败不应阻止前台全源解析
        if (shen_du === 'full') {
          this.jin_xing_zhong_jie_xi_biao.set(huan_cun_jian, {
            promise: xin_ren_wu,
            directOnly: true,
            wasAborted: () => kong_zhi_qi.signal.aborted,
          })
          void xin_ren_wu.finally(() => {
            if (this.jin_xing_zhong_jie_xi_biao.get(huan_cun_jian)?.promise === xin_ren_wu) {
              this.jin_xing_zhong_jie_xi_biao.delete(huan_cun_jian)
            }
          }).catch(() => undefined)
        }
      }
      const jie_guo = await ren_wu
      return jie_guo
        ? {
            ...jie_guo,
            cacheSource: jie_guo.cacheSource ?? 'network',
            timing: {
              ...(jie_guo.timing ?? {}),
              resolveMs: 0,
              cacheHit: false,
              prerollHit: this.yin_pin_dai_li.hasPreroll(jie_guo.rawUrl),
              diskHit: false,
            },
          }
        : null
    } catch {
      return null
    } finally {
      if (this.yu_re_kong_zhi_qi_biao.get(huan_cun_jian)?.controller === kong_zhi_qi) {
        this.yu_re_kong_zhi_qi_biao.delete(huan_cun_jian)
      }
      this.yu_re_bing_fa_shu -= 1
      const xia_yi_xiang = this.yu_re_deng_dai_dui_lie.shift()
      if (xia_yi_xiang && !xia_yi_xiang.canceled) xia_yi_xiang.resolve(true)
    }
  }

  private huo_qu_pai_xu_yin_yuan(dang_qian_cun_chu: Store, ping_tai?: string): any[] {
    const nei_zhi_kai_guan = Array.isArray(dang_qian_cun_chu.setting.disabledBuiltinApiIds)
      ? dang_qian_cun_chu.setting.disabledBuiltinApiIds
      : dang_qian_cun_chu.setting.builtinApiEnabled === false
        ? false
        : true
    const yin_yuan_ji_lu_lie_biao = this.yin_yuan_guan_li_qi.getRuntimeList(dang_qian_cun_chu.userApis, nei_zhi_kai_guan).filter(yin_yuan_ji_lu => yin_yuan_ji_lu.enabled !== false)
    const yi_xuan_yin_yuan_biao_shi = dang_qian_cun_chu.selectedApiId ?? yin_yue_sdk.BUILTIN_USER_API_ID
    const yi_xuan_yin_yuan = yin_yuan_ji_lu_lie_biao.filter(yin_yuan_ji_lu => yin_yuan_ji_lu.id === yi_xuan_yin_yuan_biao_shi)
    const zi_ding_yi_yin_yuan = yin_yuan_ji_lu_lie_biao.filter(yin_yuan_ji_lu => yin_yuan_ji_lu.id !== yi_xuan_yin_yuan_biao_shi && yin_yuan_ji_lu.builtin !== true)
    const nei_zhi_yin_yuan = yin_yuan_ji_lu_lie_biao.filter(yin_yuan_ji_lu => yin_yuan_ji_lu.id !== yi_xuan_yin_yuan_biao_shi && yin_yuan_ji_lu.builtin === true)
    const ji_chu_pai_xu = [...yi_xuan_yin_yuan, ...zi_ding_yi_yin_yuan, ...nei_zhi_yin_yuan]
    return ping_tai ? this.yin_yuan_jian_kang.rankApis(ji_chu_pai_xu, ping_tai, yi_xuan_yin_yuan_biao_shi) : ji_chu_pai_xu
  }

  private xie_ru_jie_xi_huan_cun(huan_cun_jian: string, qing_qiu_dai_ci: number, shu_zhi: ResolveResult): void {
    if ((this.jie_xi_dai_ci_biao.get(huan_cun_jian) ?? 0) !== qing_qiu_dai_ci) return
    this.jie_xi_huan_cun.set(huan_cun_jian, { value: shu_zhi, expiresAt: Date.now() + 15 * 60 * 1000 })
  }

  private async jie_xi_xin_xian(
    qu_mu: Track,
    yin_zhi: AudioQuality,
    huan_cun_jian: string,
    qing_qiu_dai_ci: number,
    pai_chu_di_zhi_ji?: ReadonlySet<string>,
  ): Promise<ResolveResult | null> {
    const dang_qian_cun_chu = this.du_qu_cun_chu()
    const pai_xu_yin_yuan_lie_biao = this.huo_qu_pai_xu_yin_yuan(dang_qian_cun_chu, qu_mu.source)
    if (dang_qian_cun_chu.setting.autoSwitchSource === false) {
      const zhi_lian_jie_guo = await this.chang_shi_jie_xi(qu_mu, yin_zhi, pai_xu_yin_yuan_lie_biao, pai_chu_di_zhi_ji, {
        mode: 'stream',
        logicalKey: huan_cun_jian,
        requestedQuality: yin_zhi,
      })
      if (zhi_lian_jie_guo) {
        const shu_zhi: ResolveResult = { ...zhi_lian_jie_guo, source: qu_mu.source, cacheSource: 'network' }
        this.xie_ru_jie_xi_huan_cun(huan_cun_jian, qing_qiu_dai_ci, shu_zhi)
        return shu_zhi
      }
      return null
    }

    // 阶梯双轨抢跑：直连在 1200ms 内成功（wy/kw 等健康源通常 150ms 内出链）则零额外跨源请求；
    // 若原平台全线抖动超时（如 tx），1200ms 后立刻并行启动跨源换源，谁先出合法流立即 Abort 另一路。
    const zhi_lian_kong_zhi = new AbortController()
    const kua_yuan_kong_zhi = new AbortController()
    let kua_yuan_yi_qi_dong = false
    let kua_yuan_ding_shi_qi: ReturnType<typeof setTimeout> | undefined
    let yi_wan_cheng = false
    let sheng_chu_jie_guo: ResolveResult | null = null

    return await new Promise<ResolveResult | null>(wan_cheng_hui_diao => {
      let zhi_lian_jie_shu = false
      let kua_yuan_jie_shu = false

      const qing_li = (): void => {
        if (kua_yuan_ding_shi_qi) {
          clearTimeout(kua_yuan_ding_shi_qi)
          kua_yuan_ding_shi_qi = undefined
        }
      }
      const qu_xiao_gui_dao = (kong_zhi: AbortController): void => {
        if (!kong_zhi.signal.aborted) {
          const cuo_wu = new Error('另一轨道已胜出')
          cuo_wu.name = 'AbortError'
          kong_zhi.abort(cuo_wu)
        }
      }
      const jian_cha_quan_bai = (): void => {
        if (yi_wan_cheng) return
        if (zhi_lian_jie_shu && (!kua_yuan_yi_qi_dong || kua_yuan_jie_shu)) {
          yi_wan_cheng = true
          qing_li()
          wan_cheng_hui_diao(null)
        }
      }
      const qi_dong_kua_yuan = (): void => {
        if (yi_wan_cheng || kua_yuan_yi_qi_dong) return
        kua_yuan_yi_qi_dong = true
        qing_li()
        void this.kua_ping_tai_zeng_liang_jie_xi(qu_mu, yin_zhi, huan_cun_jian, qing_qiu_dai_ci, pai_chu_di_zhi_ji, kua_yuan_kong_zhi.signal)
          .then(kua_jie_guo => {
            kua_yuan_jie_shu = true
            if (yi_wan_cheng) {
              if (kua_jie_guo && sheng_chu_jie_guo && kua_jie_guo.rawUrl !== sheng_chu_jie_guo.rawUrl) {
                this.yin_pin_dai_li.evictPreroll?.(kua_jie_guo.rawUrl)
              }
              return
            }
            if (kua_jie_guo) {
              yi_wan_cheng = true
              sheng_chu_jie_guo = kua_jie_guo
              qing_li()
              qu_xiao_gui_dao(zhi_lian_kong_zhi)
              wan_cheng_hui_diao(kua_jie_guo)
              return
            }
            jian_cha_quan_bai()
          })
          .catch(() => {
            kua_yuan_jie_shu = true
            jian_cha_quan_bai()
          })
      }

      const zhi_lian_chao_shi = qu_mu.source === 'tx' ? 600 : 1200
      kua_yuan_ding_shi_qi = setTimeout(qi_dong_kua_yuan, zhi_lian_chao_shi)

      void this.chang_shi_jie_xi(qu_mu, yin_zhi, pai_xu_yin_yuan_lie_biao, pai_chu_di_zhi_ji, {
        mode: 'stream',
        signal: zhi_lian_kong_zhi.signal,
        logicalKey: huan_cun_jian,
        requestedQuality: yin_zhi,
      })
        .then(zhi_lian_jie_guo => {
          zhi_lian_jie_shu = true
          if (yi_wan_cheng) {
            if (zhi_lian_jie_guo && sheng_chu_jie_guo && zhi_lian_jie_guo.rawUrl !== sheng_chu_jie_guo.rawUrl) {
              this.yin_pin_dai_li.evictPreroll?.(zhi_lian_jie_guo.rawUrl)
            }
            return
          }
          if (zhi_lian_jie_guo) {
            yi_wan_cheng = true
            const shu_zhi: ResolveResult = { ...zhi_lian_jie_guo, source: qu_mu.source, cacheSource: 'network' }
            sheng_chu_jie_guo = shu_zhi
            qing_li()
            qu_xiao_gui_dao(kua_yuan_kong_zhi)
            this.xie_ru_jie_xi_huan_cun(huan_cun_jian, qing_qiu_dai_ci, shu_zhi)
            wan_cheng_hui_diao(shu_zhi)
            return
          }
          qi_dong_kua_yuan()
          jian_cha_quan_bai()
        })
        .catch(() => {
          zhi_lian_jie_shu = true
          qi_dong_kua_yuan()
          jian_cha_quan_bai()
        })
    })
  }

  private async kua_ping_tai_zeng_liang_jie_xi(
    qu_mu: Track,
    yin_zhi: AudioQuality,
    huan_cun_jian: string,
    qing_qiu_dai_ci: number,
    pai_chu_di_zhi_ji?: ReadonlySet<string>,
    wai_bu_xin_hao?: AbortSignal,
  ): Promise<ResolveResult | null> {
    if (wai_bu_xin_hao?.aborted) return null
    const dang_qian_cun_chu = this.du_qu_cun_chu()
    if (dang_qian_cun_chu.setting.autoSwitchSource === false) return null

    const mu_biao_ping_tai_lie_biao = zai_xian_ping_tai_lie_biao.filter(lai_yuan => lai_yuan !== qu_mu.source)
    if (mu_biao_ping_tai_lie_biao.length === 0) return null

    // 增量跨平台换源：不再等 4 个平台最慢的搜索返回；每个平台一返回立刻推送高分候选进入有限并发解析队列
    const kua_yuan_kong_zhi_qi = new AbortController()
    const xiang_ying_wai_bu = (): void => {
      if (!kua_yuan_kong_zhi_qi.signal.aborted) {
        const cuo_wu = new Error('跨源抢跑已取消')
        cuo_wu.name = 'AbortError'
        kua_yuan_kong_zhi_qi.abort(cuo_wu)
      }
    }
    if (wai_bu_xin_hao) {
      if (wai_bu_xin_hao.aborted) return null
      wai_bu_xin_hao.addEventListener('abort', xiang_ying_wai_bu, { once: true })
    }
    const dai_jie_xi_dui_lie: Array<{ track: Track; score: number }> = []
    const yi_ru_dui_qu_mu = new Set<string>()
    let wei_wan_cheng_sou_suo_shu = mu_biao_ping_tai_lie_biao.length
    let zheng_zai_jie_xi_shu = 0
    let sheng_chu_jie_guo: ResolveResult | null = null
    let huan_xing_lie_biao: Array<() => void> = []

    const huan_xing_suo_you = (): void => {
      const lie_biao = huan_xing_lie_biao
      huan_xing_lie_biao = []
      for (const han_shu of lie_biao) han_shu()
    }

    const guan_jian_ci = `${qu_mu.name} ${qu_mu.singer}`.trim()
    for (const lai_yuan of mu_biao_ping_tai_lie_biao) {
      void this.search(guan_jian_ci, lai_yuan, 1)
        .then(sou_suo_jie_guo => {
          if (sheng_chu_jie_guo || kua_yuan_kong_zhi_qi.signal.aborted) return
          const pi_pei_hou_xuan = yin_yue_sdk.rankMusicVersions(qu_mu, sou_suo_jie_guo.list)
          for (const hou_xuan_qu_mu of pi_pei_hou_xuan.slice(0, 3)) {
            const jian = `${hou_xuan_qu_mu.source}:${hou_xuan_qu_mu.id}`
            if (yi_ru_dui_qu_mu.has(jian)) continue
            yi_ru_dui_qu_mu.add(jian)
            const fen_shu = Number(yin_yue_sdk.musicVersionScore(qu_mu, hou_xuan_qu_mu)) || 0
            dai_jie_xi_dui_lie.push({ track: hou_xuan_qu_mu, score: fen_shu })
          }
          dai_jie_xi_dui_lie.sort((jia, yi) => yi.score - jia.score)
        })
        .catch(() => undefined)
        .finally(() => {
          wei_wan_cheng_sou_suo_shu -= 1
          huan_xing_suo_you()
        })
    }

    const gong_zuo_xie_cheng = async (): Promise<void> => {
      while (!sheng_chu_jie_guo && !kua_yuan_kong_zhi_qi.signal.aborted) {
        const xia_yi_ge = dai_jie_xi_dui_lie.shift()
        if (!xia_yi_ge) {
          if (wei_wan_cheng_sou_suo_shu <= 0) break
          await new Promise<void>(wan_cheng => huan_xing_lie_biao.push(wan_cheng))
          continue
        }
        zheng_zai_jie_xi_shu += 1
        try {
          const ping_tai_yin_yuan = this.huo_qu_pai_xu_yin_yuan(dang_qian_cun_chu, xia_yi_ge.track.source)
          const yi_qie_huan = await this.chang_shi_jie_xi(xia_yi_ge.track, yin_zhi, ping_tai_yin_yuan, pai_chu_di_zhi_ji, {
            mode: 'stream',
            signal: kua_yuan_kong_zhi_qi.signal,
            logicalKey: huan_cun_jian,
            requestedQuality: yin_zhi,
          })
          if (yi_qie_huan && !sheng_chu_jie_guo) {
            sheng_chu_jie_guo = {
              ...yi_qie_huan,
              switchedFrom: qu_mu.source,
              matchedTrack: xia_yi_ge.track,
              cacheSource: 'network',
            }
            if (!kua_yuan_kong_zhi_qi.signal.aborted) {
              const cuo_wu = new Error('跨源竞速已胜出')
              cuo_wu.name = 'AbortError'
              kua_yuan_kong_zhi_qi.abort(cuo_wu)
            }
            huan_xing_suo_you()
            return
          } else if (yi_qie_huan) {
            const yi_sheng = sheng_chu_jie_guo as ResolveResult | null
            if (yi_sheng && yi_qie_huan.rawUrl !== yi_sheng.rawUrl) {
              this.yin_pin_dai_li.evictPreroll?.(yi_qie_huan.rawUrl)
            }
          }
        } catch {
          // 忽略单个跨源候选解析失败或取消
        } finally {
          zheng_zai_jie_xi_shu -= 1
        }
      }
    }

    await Promise.all([gong_zuo_xie_cheng(), gong_zuo_xie_cheng()])
    if (wai_bu_xin_hao) wai_bu_xin_hao.removeEventListener('abort', xiang_ying_wai_bu)
    if (sheng_chu_jie_guo && !wai_bu_xin_hao?.aborted) {
      this.xie_ru_jie_xi_huan_cun(huan_cun_jian, qing_qiu_dai_ci, sheng_chu_jie_guo)
      return sheng_chu_jie_guo
    }
    return null
  }

  private async jin_zhi_lian_jie_xi(
    qu_mu: Track,
    shou_xuan_yin_yuan: AudioQuality,
    huan_cun_jian: string,
    qing_qiu_dai_ci: number,
    xuan_xiang?: { depth?: 'url' | 'light' | 'full'; signal?: AbortSignal },
  ): Promise<ResolveResult | null> {
    const shen_du = xuan_xiang?.depth ?? 'full'
    const pai_xu_yin_yuan = this.huo_qu_pai_xu_yin_yuan(this.du_qu_cun_chu(), qu_mu.source)
    const zhi_lian_jie_guo = await this.chang_shi_jie_xi(qu_mu, shou_xuan_yin_yuan, pai_xu_yin_yuan, undefined, {
      mode: 'preroll',
      prerollBytes: shen_du === 'light' ? 48 * 1024 : 256 * 1024,
      skipVerify: shen_du === 'url',
      maxApis: shen_du === 'light' ? 2 : undefined,
      signal: xuan_xiang?.signal,
      logicalKey: huan_cun_jian,
      requestedQuality: shou_xuan_yin_yuan,
    })
    if (!zhi_lian_jie_guo) return null
    const shu_zhi: ResolveResult = { ...zhi_lian_jie_guo, source: qu_mu.source, cacheSource: 'network' }
    this.xie_ru_jie_xi_huan_cun(huan_cun_jian, qing_qiu_dai_ci, shu_zhi)
    return shu_zhi
  }

  private async chang_shi_jie_xi(
    qu_mu: Track,
    shou_xuan_yin_yuan: AudioQuality,
    yin_yuan_ji_lu_lie_biao: any[],
    pai_chu_di_zhi_ji?: ReadonlySet<string>,
    xuan_xiang?: {
      mode?: 'stream' | 'preroll'
      prerollBytes?: number
      skipVerify?: boolean
      maxApis?: number
      signal?: AbortSignal
      logicalKey?: string
      requestedQuality?: AudioQuality
    },
  ): Promise<ResolveResult | null> {
    if (xuan_xiang?.signal?.aborted) return null
    const xian_zai = Date.now()
    const leng_que_zhong = yin_yuan_ji_lu_lie_biao.filter(yin_yuan_ji_lu =>
      this.yin_yuan_jian_kang.isCoolingDown(yin_yuan_ji_lu.id, qu_mu.source, xian_zai),
    )
    const ke_yong_lie_biao = leng_que_zhong.length === yin_yuan_ji_lu_lie_biao.length
      ? yin_yuan_ji_lu_lie_biao
      : yin_yuan_ji_lu_lie_biao.filter(yin_yuan_ji_lu => !leng_que_zhong.includes(yin_yuan_ji_lu))
    const pai_xu_jie_guo = xuan_xiang?.maxApis ? ke_yong_lie_biao.slice(0, xuan_xiang.maxApis) : ke_yong_lie_biao
    if (pai_xu_jie_guo.length === 0) return null

    const shi_qu_xiao_cuo_wu = (cuo_wu: unknown, xin_hao?: AbortSignal): boolean => {
      if (xin_hao?.aborted) return true
      if (cuo_wu instanceof Error && (cuo_wu.name === 'AbortError' || /已取消|被前台播放抢占|跨源竞速已胜出/.test(cuo_wu.message))) return true
      return false
    }

    const jie_xi_dan_yin_yuan = async (yin_yuan_ji_lu: any, dan_yuan_xin_hao?: AbortSignal): Promise<ResolveResult | null> => {
      if (dan_yuan_xin_hao?.aborted) return null
      let yu_dao_chao_shi = false
      let yu_dao_xian_liu = false
      try {
        const yi_jia_zai = await this.yin_yuan_guan_li_qi.ensureLoaded(yin_yuan_ji_lu)
        if (dan_yuan_xin_hao?.aborted) return null
        const neng_li_miao_shu = yi_jia_zai.runtime?.sources?.[qu_mu.source]
        if (!neng_li_miao_shu?.actions.includes('musicUrl')) return null
        const yin_zhi_lie_biao = yin_zhi_you_xian_shun_xu[shou_xuan_yin_yuan] ?? yin_zhi_you_xian_shun_xu['320k']
        const ke_yong_jie_guo = yin_zhi_lie_biao
          .filter(tiao_mu => neng_li_miao_shu.qualitys.length === 0 || neng_li_miao_shu.qualitys.includes(tiao_mu))
          .slice(0, pai_chu_di_zhi_ji?.size ? 4 : 2)
        if (ke_yong_jie_guo.length === 0) return null

        const dan_ci_chao_shi = pai_xu_jie_guo.length > 1 ? 3500 : 6000
        const dan_yuan_zong_yu_suan = pai_xu_jie_guo.length > 1 ? 4500 : 8000
        const dan_yuan_jie_zhi = performance.now() + dan_yuan_zong_yu_suan
        for (const hou_xuan_yin_zhi of ke_yong_jie_guo) {
          if (dan_yuan_xin_hao?.aborted) return null
          const sheng_yu_yu_suan = Math.round(dan_yuan_jie_zhi - performance.now())
          if (sheng_yu_yu_suan < 300) break
          const ben_ci_chao_shi = Math.min(dan_ci_chao_shi, sheng_yu_yu_suan)
          const api_qi_shi = performance.now()
          try {
            const yuan_shi_di_zhi = await this.yin_yuan_guan_li_qi.requestMusicUrl(
              yin_yuan_ji_lu.id,
              qu_mu.source,
              qu_mu,
              hou_xuan_yin_zhi,
              dan_yuan_xin_hao ? { timeoutMs: ben_ci_chao_shi, signal: dan_yuan_xin_hao } : ben_ci_chao_shi,
            )
            const api_hao_miao = Math.max(1, Math.round(performance.now() - api_qi_shi))
            if (dan_yuan_xin_hao?.aborted) return null
            if (pai_chu_di_zhi_ji?.has(yuan_shi_di_zhi)) continue
            if (isEncryptedAudioUrl(yuan_shi_di_zhi)) {
              // 加密直链（如 .mgg/.mflac/.qmc）直接拒绝，不参与判胜亦不写入缓存
              continue
            }

            let jiao_yan_jie_guo: { firstByteMs?: number; verifyMs?: number; cacheHit?: boolean } = {}
            if (!xuan_xiang?.skipVerify) {
              const qing_qiu_yin_zhi = xuan_xiang?.requestedQuality ?? shou_xuan_yin_yuan
              // 若发生音质降级（如请求 320k 拿到 128k），以实际音质构建落盘逻辑键，杜绝低音质长期污染高音质缓存
              const xie_pan_luo_ji_jian = xuan_xiang?.logicalKey
                ? (hou_xuan_yin_zhi === qing_qiu_yin_zhi
                    ? xuan_xiang.logicalKey
                    : buildAudioLogicalKey(qu_mu.source, qu_mu.id, hou_xuan_yin_zhi, this.du_qu_cun_chu().selectedApiId ?? ''))
                : undefined
              const huan_cun_shang_xia_wen: PrefetchCacheContext | undefined = xie_pan_luo_ji_jian
                ? {
                    logicalKey: xie_pan_luo_ji_jian,
                    actualSource: qu_mu.source,
                    actualId: qu_mu.id,
                    actualQuality: hou_xuan_yin_zhi,
                    requestedQuality: hou_xuan_yin_zhi,
                    apiId: yin_yuan_ji_lu.id,
                  }
                : undefined
              jiao_yan_jie_guo = await this.yin_pin_dai_li.prefetchAndVerify(yuan_shi_di_zhi, {
                mode: xuan_xiang?.mode ?? 'stream',
                prerollBytes: xuan_xiang?.prerollBytes,
                verifyBytes: 24 * 1024,
                signal: dan_yuan_xin_hao,
                cacheContext: huan_cun_shang_xia_wen,
              })
            }
            if (dan_yuan_xin_hao?.aborted) {
              // 若在最后微任务落败，立即清理已建立的孤儿流，防止后台空跑与误写盘
              this.yin_pin_dai_li.evictPreroll?.(yuan_shi_di_zhi)
              return null
            }

            this.yin_yuan_jian_kang.recordSuccess(yin_yuan_ji_lu.id, qu_mu.source, api_hao_miao, jiao_yan_jie_guo.firstByteMs)
            return {
              url: this.yin_pin_dai_li.wrapAudio(yuan_shi_di_zhi),
              rawUrl: yuan_shi_di_zhi,
              quality: hou_xuan_yin_zhi,
              source: qu_mu.source,
              apiId: yin_yuan_ji_lu.id,
              apiName: yin_yuan_ji_lu.name,
              timing: {
                resolveMs: 0,
                cacheHit: false,
                prerollHit: Boolean(jiao_yan_jie_guo.cacheHit),
                apiMs: api_hao_miao,
                firstByteMs: jiao_yan_jie_guo.firstByteMs,
                verifyMs: jiao_yan_jie_guo.verifyMs,
              },
            }
          } catch (cuo_wu) {
            if (shi_qu_xiao_cuo_wu(cuo_wu, dan_yuan_xin_hao)) return null
            const xiao_xi = cuo_wu instanceof Error ? cuo_wu.message : String(cuo_wu)
            if (/timeout|超时/i.test(xiao_xi)) yu_dao_chao_shi = true
            if (/429|rate.?limit|频繁|限流/i.test(xiao_xi)) yu_dao_xian_liu = true
          }
        }

        if (!dan_yuan_xin_hao?.aborted) {
          this.yin_yuan_jian_kang.recordFailure(yin_yuan_ji_lu.id, qu_mu.source, {
            timeout: yu_dao_chao_shi,
            rateLimited: yu_dao_xian_liu,
          })
        }
      } catch (cuo_wu) {
        if (shi_qu_xiao_cuo_wu(cuo_wu, dan_yuan_xin_hao)) return null
        const xiao_xi = cuo_wu instanceof Error ? cuo_wu.message : String(cuo_wu)
        this.yin_yuan_jian_kang.recordFailure(yin_yuan_ji_lu.id, qu_mu.source, {
          timeout: /timeout|超时/i.test(xiao_xi),
          rateLimited: /429|rate.?limit|频繁|限流/i.test(xiao_xi),
        })
      }
      return null
    }

    const chuang_jian_lian_dong_kong_zhi_qi = (): { controller: AbortController; detach: () => void } => {
      const kong_zhi_qi = new AbortController()
      const wai_bu = xuan_xiang?.signal
      const zhuan_fa = (): void => {
        if (!kong_zhi_qi.signal.aborted) {
          const cuo_wu = new Error('上层取消')
          cuo_wu.name = 'AbortError'
          kong_zhi_qi.abort(cuo_wu)
        }
      }
      if (wai_bu) {
        if (wai_bu.aborted) zhuan_fa()
        else wai_bu.addEventListener('abort', zhuan_fa, { once: true })
      }
      return {
        controller: kong_zhi_qi,
        detach: () => {
          if (wai_bu) wai_bu.removeEventListener('abort', zhuan_fa)
        },
      }
    }

    // 3 路滑动窗口阶梯并发竞速：第 1 路立即发起，第 2/3 路按阶梯或任一路失败立即补位；胜出即真实 Abort 其余所有在途请求
    if (pai_xu_jie_guo.length >= 2) {
      const bing_fa_shang_xian = Math.min(3, pai_xu_jie_guo.length)
      const jing_su_qi_shi = performance.now()
      const di_er_lu_yan_chi = this.yin_yuan_jian_kang.getHedgeDelayMs(pai_xu_jie_guo[0].id, qu_mu.source, xian_zai)
      const di_san_lu_yan_chi = Math.min(350, di_er_lu_yan_chi + 180)
      const kong_zhi_lie_biao: Array<{ controller: AbortController; detach: () => void } | null> = Array(pai_xu_jie_guo.length).fill(null)
      const ding_shi_qi_lie_biao: Array<ReturnType<typeof setTimeout>> = []
      let xia_yi_suo_yin = 0
      let zai_tu_shu = 0
      let yi_wan_cheng = false
      let sheng_chu_suo_yin = -1
      let sheng_chu_jie_guo: ResolveResult | null = null

      return await new Promise<ResolveResult | null>(wan_cheng_hui_diao => {
        const qing_li_ding_shi_qi = (): void => {
          while (ding_shi_qi_lie_biao.length) {
            const qi = ding_shi_qi_lie_biao.pop()
            if (qi) clearTimeout(qi)
          }
        }
        const zhong_zhi_qi_yu = (huo_sheng_suo_yin: number): void => {
          for (let suo_yin = 0; suo_yin < kong_zhi_lie_biao.length; suo_yin += 1) {
            const xiang = kong_zhi_lie_biao[suo_yin]
            if (!xiang) continue
            if (suo_yin !== huo_sheng_suo_yin && !xiang.controller.signal.aborted) {
              const cuo_wu = new Error('其他竞速音源已胜出')
              cuo_wu.name = 'AbortError'
              xiang.controller.abort(cuo_wu)
            }
          }
        }
        const qing_li_suo_you_jie_bang = (): void => {
          for (let suo_yin = 0; suo_yin < kong_zhi_lie_biao.length; suo_yin += 1) {
            kong_zhi_lie_biao[suo_yin]?.detach()
          }
        }
        const bu_wei_xia_yi_lu = (): void => {
          if (yi_wan_cheng) return
          if (xuan_xiang?.signal?.aborted) {
            if (zai_tu_shu === 0) {
              yi_wan_cheng = true
              qing_li_ding_shi_qi()
              qing_li_suo_you_jie_bang()
              wan_cheng_hui_diao(null)
            }
            return
          }
          if (xia_yi_suo_yin < pai_xu_jie_guo.length && zai_tu_shu < bing_fa_shang_xian) {
            qi_dong_zhi_ding_lu(xia_yi_suo_yin)
          } else if (zai_tu_shu === 0 && xia_yi_suo_yin >= pai_xu_jie_guo.length) {
            yi_wan_cheng = true
            qing_li_ding_shi_qi()
            qing_li_suo_you_jie_bang()
            wan_cheng_hui_diao(null)
          }
        }
        const qi_dong_zhi_ding_lu = (suo_yin: number): void => {
          if (yi_wan_cheng || suo_yin < xia_yi_suo_yin || suo_yin >= pai_xu_jie_guo.length) return
          if (xuan_xiang?.signal?.aborted) {
            if (zai_tu_shu === 0) {
              yi_wan_cheng = true
              qing_li_ding_shi_qi()
              qing_li_suo_you_jie_bang()
              wan_cheng_hui_diao(null)
            }
            return
          }
          xia_yi_suo_yin = suo_yin + 1
          zai_tu_shu += 1
          const kong_zhi = chuang_jian_lian_dong_kong_zhi_qi()
          kong_zhi_lie_biao[suo_yin] = kong_zhi
          const yin_yuan_ji_lu = pai_xu_jie_guo[suo_yin]
          void jie_xi_dan_yin_yuan(yin_yuan_ji_lu, kong_zhi.controller.signal)
            .then(shu_zhi => {
              zai_tu_shu -= 1
              kong_zhi.detach()
              if (yi_wan_cheng) {
                if (shu_zhi && sheng_chu_jie_guo && shu_zhi.rawUrl !== sheng_chu_jie_guo.rawUrl) {
                  this.yin_pin_dai_li.evictPreroll?.(shu_zhi.rawUrl)
                }
                return
              }
              if (shu_zhi) {
                yi_wan_cheng = true
                sheng_chu_suo_yin = suo_yin
                sheng_chu_jie_guo = shu_zhi
                qing_li_ding_shi_qi()
                zhong_zhi_qi_yu(sheng_chu_suo_yin)
                // 记录排在胜出者之前的已发起慢源（不记失败冷却，仅温和记录观测慢耗时）
                const deng_dai_hao_miao = Math.round(performance.now() - jing_su_qi_shi)
                for (let qian_suo_yin = 0; qian_suo_yin < sheng_chu_suo_yin; qian_suo_yin += 1) {
                  if (kong_zhi_lie_biao[qian_suo_yin]) {
                    this.yin_yuan_jian_kang.recordSlowLoss(pai_xu_jie_guo[qian_suo_yin].id, qu_mu.source, deng_dai_hao_miao)
                  }
                }
                qing_li_suo_you_jie_bang()
                wan_cheng_hui_diao(shu_zhi)
                return
              }
              bu_wei_xia_yi_lu()
            })
            .catch(() => {
              zai_tu_shu -= 1
              kong_zhi.detach()
              if (!yi_wan_cheng) bu_wei_xia_yi_lu()
            })
        }

        // 立即启动第 1 路
        qi_dong_zhi_ding_lu(0)
        // 第 2 路按自适应阶梯延迟启动
        if (pai_xu_jie_guo.length >= 2) {
          if (di_er_lu_yan_chi <= 0) qi_dong_zhi_ding_lu(1)
          else ding_shi_qi_lie_biao.push(setTimeout(() => { if (zai_tu_shu < bing_fa_shang_xian) qi_dong_zhi_ding_lu(1) }, di_er_lu_yan_chi))
        }
        // 第 3 路按稍短阶梯延迟启动，避免前 2 路同时挂起时干等
        if (pai_xu_jie_guo.length >= 3) {
          if (di_san_lu_yan_chi <= 0) qi_dong_zhi_ding_lu(2)
          else ding_shi_qi_lie_biao.push(setTimeout(() => { if (zai_tu_shu < bing_fa_shang_xian) qi_dong_zhi_ding_lu(2) }, di_san_lu_yan_chi))
        }
      })
    }

    for (const yin_yuan_ji_lu of pai_xu_jie_guo) {
      if (xuan_xiang?.signal?.aborted) return null
      const jie_guo = await jie_xi_dan_yin_yuan(yin_yuan_ji_lu, xuan_xiang?.signal)
      if (jie_guo) return jie_guo
    }
    return null
  }

  private zhuan_sdk_qu_mu(qu_mu: Track): any {
    const yuan_shu_ju = qu_mu.meta ?? {}
    const yuan_shi_songmid = qu_mu.songmid ?? yuan_shu_ju.songId
    const yuan_shi_ge_qu_biao_shi = qu_mu.source === 'tx'
      ? ([qu_mu.songId, (yuan_shu_ju as any).id].find(zhi => zhi != null && /^\d+$/.test(String(zhi).trim())))
      : (qu_mu.songId ?? yuan_shu_ju.songId)
    return { ...qu_mu, ...yuan_shu_ju, source: qu_mu.source, songmid: yuan_shi_songmid, songId: yuan_shi_ge_qu_biao_shi, id: qu_mu.id }
  }
}

type StoreLike = { get(): Store; getSnapshot?: () => Readonly<Store>; patch(values: Partial<Store>): Store }

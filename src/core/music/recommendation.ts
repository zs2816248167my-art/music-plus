import musicSdk from '@/utils/musicSdk'
import { toNewMusicInfo } from '@/utils'
import type { RecentTrack } from './library'
import type { ListInfoItem } from '@/store/songlist/state'
import type { Message } from '@/lang'
import {
  applyFMFeedback,
  buildUserProfile,
  createFMSession,
  getTrackDedupeKey,
  normalizeRecommendationMode,
  parsePlayCount,
  recommendPlaylists as recommendSharedPlaylists,
  recommendTracks as recommendSharedTracks,
  recordFMRecentArtists,
  rerankFMQueue,
} from '../../../shared/recommendation'
import type {
  CanonicalPlaylist,
  CanonicalTrack,
  FMFeedbackInput,
  FMSession,
  RecommendationFeedbackState,
  RecommendationMode,
  RecommendationProvider,
  ListeningSignal,
} from '../../../shared/recommendation'
import { MemoryLru } from '../../utils/memoryLru'

export interface Preference { id: string, weight: number }
export interface StylePreference extends Preference { averageDuration: number }
export interface ListeningProfile {
  artists: Array<Preference & { name: string }>
  languages: Preference[]
  styles: StylePreference[]
  albums: Array<Preference & { name: string }>
  averageDuration: number
  /** Weighted title/album terms used for item-to-item content recall. */
  tokens: Preference[]
  /** The strongest engaged tracks, used as local item-to-item seeds. */
  seedTracks: Array<{ id: string, features: TrackFeatures, weight: number }>
}
export interface RecommendedTrack {
  music: LX.Music.MusicInfo
  reasons: Array<keyof Message>
  reasonText?: string
  primaryChannel?: string
  isExploration?: boolean
  isNostalgia?: boolean
}
interface TrackSignals { name: string, singer: string, interval?: string | null, meta: { albumName?: string } }
interface TrackFeatures {
  artists: string[]
  album: string
  language: string
  styles: string[]
  tokens: string[]
  duration: number
}
interface CandidateContext { hits: number, bestRank: number, channels: Set<string> }

export type { RecommendationMode }
export interface RecommendationOptions {
  favorites?: LX.Music.MusicInfo[]
  userPlaylistTracks?: LX.Music.MusicInfo[]
  feedback?: RecommendationFeedbackState
  mode?: RecommendationMode
  dislikeRules?: string[]
  now?: number
  limit?: number
}

type RecommendationOptionsInput = RecommendationOptions | string[] | undefined
let si_ren_man_you_hui_hua: FMSession | null = null

export const MAX_RECOMMENDED_SONGS = 20

const tui_jian_huan_cun_bian_liang_ttl = 180_000
const tui_jian_huan_cun_bian_liang_stale = 120_000
const tui_jian_huan_cun = new MemoryLru<unknown>(120, tui_jian_huan_cun_bian_liang_ttl, tui_jian_huan_cun_bian_liang_stale)
const qing_qiu_shen_fen_ji_he = new WeakMap<object, number>()
let xia_yi_ge_qing_qiu_shen_fen = 1

const huo_qu_qing_qiu_shen_fen = (qing_qiu: unknown) => {
  if ((typeof qing_qiu != 'function' && typeof qing_qiu != 'object') || qing_qiu == null) return 'none'
  const mu_biao = qing_qiu
  let shen_fen = qing_qiu_shen_fen_ji_he.get(mu_biao)
  if (shen_fen == null) {
    shen_fen = xia_yi_ge_qing_qiu_shen_fen++
    qing_qiu_shen_fen_ji_he.set(mu_biao, shen_fen)
  }
  return String(shen_fen)
}

const yi_huan_cun_tui_jian_qing_qiu = async <Value>(jian: string, qing_qiu: unknown, jia_zai_qi: () => Value | PromiseLike<Value>) => {
  const huan_cun_jian = `${jian}:${huo_qu_qing_qiu_shen_fen(qing_qiu)}`
  return tui_jian_huan_cun.getOrLoad(huan_cun_jian, jia_zai_qi, { staleWhileRevalidateMs: tui_jian_huan_cun_bian_liang_stale }) as Promise<Value>
}

const yu_zhong_biao_qian_biao: Record<string, string> = {
  zh: '华语',
  yue: '粤语',
  en: '欧美',
  ja: '日语',
  ko: '韩语',
}
const feng_ge_biao_qian_biao: Record<string, string> = {
  rock: '摇滚',
  rap: '说唱',
  rnb: 'R&B',
  electronic: '电子',
  folk: '民谣',
  jazz: '爵士',
  classical: '古典',
  anime: 'ACG',
  instrumental: '纯音乐',
  pop: '流行',
  country: '乡村',
  metal: '金属',
}
const feng_ge_mo_shi_lie_biao: Array<[string, RegExp]> = [
  ['rnb', /r\s*&\s*b|rnb|rhythm\s+and\s+blues|节奏布鲁斯/i],
  ['rap', /hip[ -]?hop|rap|说唱|嘻哈/i],
  ['rock', /rock|摇滚|后摇|朋克/i],
  ['electronic', /electronic|edm|techno|house|电子|电音|舞曲/i],
  ['folk', /folk|民谣|民歌/i],
  ['jazz', /jazz|爵士|蓝调|blues/i],
  ['classical', /classical|古典|交响|协奏曲/i],
  ['anime', /anime|acg|动漫|动画原声|二次元/i],
  ['instrumental', /instrumental|纯音乐|轻音乐|器乐|钢琴曲|无歌词/i],
  ['country', /country|乡村音乐/i],
  ['metal', /metal|金属乐/i],
  ['pop', /pop|流行乐|流行歌曲/i],
]
const ge_shou_fen_ge_fu = /、|&|;|；|\/|,|，|\|/g

const qu_mu_wen_ben = (ge_qu: TrackSignals) => `${ge_qu.name} ${ge_qu.singer} ${ge_qu.meta.albumName ?? ''}`
const gui_fan_hua = (zhi: string) => zhi.toLowerCase().replace(/[\s.'’`()（）\u005b\u005d【】]/g, '')
const wen_ben_fen_ci_lie_biao = (zhi: string) => {
  const bu_fen_lie_biao = zhi.toLowerCase().match(/[a-z0-9]+|[\u3400-\u9fff]+/gi) ?? []
  const fen_ci_lie_biao: string[] = []
  for (const bu_fen of bu_fen_lie_biao) {
    if (/^[\u3400-\u9fff]+$/.test(bu_fen)) {
      if (bu_fen.length > 1) fen_ci_lie_biao.push(bu_fen)
      for (let suo_yin = 0; suo_yin < bu_fen.length - 1; suo_yin++) fen_ci_lie_biao.push(bu_fen.slice(suo_yin, suo_yin + 2))
    } else if (bu_fen.length > 1) {
      fen_ci_lie_biao.push(bu_fen)
    }
  }
  return [...new Set(fen_ci_lie_biao)]
}

export const getTrackLanguage = (ge_qu: TrackSignals): string => {
  const wen_ben = qu_mu_wen_ben(ge_qu)
  if (/粤语|广东歌|cantopop/i.test(wen_ben)) return 'yue'
  if (/日语|日本語|j[ -]?pop|动漫歌曲|anime/i.test(wen_ben) || /[\u3040-\u30ff]/.test(wen_ben)) return 'ja'
  if (/韩语|한국어|k[ -]?pop/i.test(wen_ben) || /[\uac00-\ud7af]/.test(wen_ben)) return 'ko'
  if (/欧美|英文|英语|western|english/i.test(wen_ben)) return 'en'
  if (/国语|华语|中文|普通话|mandopop/i.test(wen_ben) || /[\u3400-\u9fff]/.test(wen_ben)) return 'zh'
  if (/[a-z]/i.test(wen_ben)) return 'en'
  return ''
}

export const getTrackStyles = (ge_qu: TrackSignals) => {
  const wen_ben = qu_mu_wen_ben(ge_qu)
  return feng_ge_mo_shi_lie_biao.filter(([, mo_shi]) => mo_shi.test(wen_ben)).map(([biao_shi_biao_shi_4]) => biao_shi_biao_shi_4)
}

const qu_mu_shi_chang = (ge_qu: TrackSignals) => {
  if (!ge_qu.interval) return 0
  const bu_fen_lie_biao = ge_qu.interval.split(':').map(Number)
  if (bu_fen_lie_biao.some(bu_fen => !Number.isFinite(bu_fen))) return 0
  return bu_fen_lie_biao.reduce((zong_shu, bu_fen) => zong_shu * 60 + bu_fen, 0)
}

const huo_qu_qu_mu_te_zheng = (ge_qu: TrackSignals): TrackFeatures => ({
  artists: ge_qu.singer.split(ge_shou_fen_ge_fu).map(ming_cheng => gui_fan_hua(ming_cheng.trim())).filter(Boolean),
  album: gui_fan_hua(ge_qu.meta.albumName ?? ''),
  language: getTrackLanguage(ge_qu),
  styles: getTrackStyles(ge_qu),
  tokens: [...new Set([...wen_ben_fen_ci_lie_biao(ge_qu.name), ...wen_ben_fen_ci_lie_biao(ge_qu.meta.albumName ?? '')])],
  duration: qu_mu_shi_chang(ge_qu),
})

const chong_die_ping_fen = (zuo_ce: string[], you_ce: string[]) => {
  if (!zuo_ce.length || !you_ce.length) return 0
  const you_ce_she_zhi = new Set(you_ce)
  const jiao_ji = zuo_ce.filter(xiang => you_ce_she_zhi.has(xiang)).length
  return jiao_ji / Math.max(1, new Set([...zuo_ce, ...you_ce]).size)
}

/** Combines metadata similarity with recency-weighted seeds from engaged tracks; it does not train embeddings or use other listeners' data. */
const qu_mu_xiang_si_du = (zuo_ce: TrackFeatures, you_ce: TrackFeatures) => {
  const ge_shou = chong_die_ping_fen(zuo_ce.artists, you_ce.artists)
  const feng_ge = chong_die_ping_fen(zuo_ce.styles, you_ce.styles)
  const fen_ci = chong_die_ping_fen(zuo_ce.tokens, you_ce.tokens)
  const zhuan_ji = zuo_ce.album && you_ce.album && zuo_ce.album == you_ce.album ? 1 : 0
  const yu_zhong = zuo_ce.language && zuo_ce.language == you_ce.language ? 1 : 0
  return ge_shou * 0.3 + feng_ge * 0.24 + fen_ci * 0.18 + zhuan_ji * 0.14 + yu_zhong * 0.1
}

export const getListeningEvidence = (xiang: RecentTrack) => {
  const shi_chang = qu_mu_shi_chang(xiang.music)
  const shi_ce = (xiang.measuredSessions ?? 0) > 0
  const hui_hua_lie_biao = Math.max(1, shi_ce ? xiang.measuredSessions! : xiang.playCount ?? 1)
  const miao_shu = Math.max(0, (shi_ce ? xiang.measuredListenedSeconds : xiang.listenedSeconds) ?? 0)
  // Legacy cumulative time is divided by plays, never treated as one full listen.
  const bi_li = Math.min(1, Math.max(0, shi_ce
    ? (xiang.listenedRatioTotal ?? 0) / hui_hua_lie_biao
    : shi_chang ? miao_shu / (hui_hua_lie_biao * shi_chang) : 0))
  const ping_jun_miao_shu = miao_shu / hui_hua_lie_biao
  const he_ge = shi_chang > 0 ? bi_li >= 0.2 && ping_jun_miao_shu >= Math.min(30, shi_chang * 0.2) : ping_jun_miao_shu >= 60
  return { sessions: hui_hua_lie_biao, seconds: miao_shu, ratio: bi_li, eligible: he_ge }
}

export const getRecommendationProfileKey = (zui_jin: RecentTrack[]) => zui_jin.flatMap(xiang => {
  const yi_ju = getListeningEvidence(xiang)
  return yi_ju.eligible ? [`${xiang.music.id}:${Math.floor(yi_ju.ratio * 4)}:${Math.floor(Math.log2(1 + yi_ju.seconds / 60))}:${Math.floor(xiang.playedAt / 86_400_000)}`] : []
}).sort().join('|')

export const getRecommendationSource = (zui_jin: RecentTrack[]): 'wy' | 'tx' => {
  const quan_zhong_biao = { wy: 0, tx: 0 }
  for (const xiang of zui_jin) {
    const yi_ju = getListeningEvidence(xiang)
    if (yi_ju.eligible && (xiang.music.source == 'wy' || xiang.music.source == 'tx')) quan_zhong_biao[xiang.music.source] += yi_ju.ratio * Math.log2(1 + yi_ju.seconds)
  }
  return quan_zhong_biao.tx > quan_zhong_biao.wy ? 'tx' : 'wy'
}

export const buildListeningProfile = (zui_jin: RecentTrack[]): ListeningProfile => {
  const ge_shou_lie_biao = new Map<string, { id: string, name: string, weight: number }>()
  const zhuan_ji_lie_biao = new Map<string, { id: string, name: string, weight: number }>()
  const yu_zhong_lie_biao = new Map<string, number>()
  const feng_ge_lie_biao = new Map<string, { weight: number, durationTotal: number, durationWeight: number }>()
  const fen_ci_lie_biao = new Map<string, number>()
  const zhong_zi_qu_mu_lie_biao: Array<{ id: string, features: TrackFeatures, weight: number }> = []
  let shi_chang_zong_shu = 0
  let shi_chang_quan_zhong = 0
  const you_xu_zui_jin = [...zui_jin].sort((qian_xiang, hou_xiang) => hou_xiang.playedAt - qian_xiang.playedAt)
  for (const xiang of you_xu_zui_jin) {
    const yi_ju = getListeningEvidence(xiang)
    if (!yi_ju.eligible) continue
    const nian_ling_tian_shu_lie_biao = Math.max(0, (Date.now() - xiang.playedAt) / 86_400_000)
    const shi_xiao_quan_zhong = Math.max(0.25, 1 - nian_ling_tian_shu_lie_biao / 120)
    const ting_ge_quan_zhong = Math.min(2.5, Math.log2(1 + yi_ju.seconds / 60) * 0.65)
    const shi_chang = qu_mu_shi_chang(xiang.music)
    const wan_bo_bi_li = shi_chang ? yi_ju.ratio : 0.5
    const chong_fu_quan_zhong = Math.min(1.5, Math.log2(1 + yi_ju.sessions * wan_bo_bi_li) * 0.5)
    const quan_zhong = (1 + ting_ge_quan_zhong + chong_fu_quan_zhong) * shi_xiao_quan_zhong * wan_bo_bi_li ** 2
    const te_zheng = huo_qu_qu_mu_te_zheng(xiang.music)
    zhong_zi_qu_mu_lie_biao.push({ id: xiang.music.id, features: te_zheng, weight: quan_zhong })
    for (const fen_ci of te_zheng.tokens) fen_ci_lie_biao.set(fen_ci, (fen_ci_lie_biao.get(fen_ci) ?? 0) + quan_zhong)
    for (const yuan_shi_ge_shou of xiang.music.singer.split(ge_shou_fen_ge_fu).map(ming_cheng => ming_cheng.trim()).filter(Boolean)) {
      const jian = gui_fan_hua(yuan_shi_ge_shou)
      if (!jian) continue
      const dang_qian = ge_shou_lie_biao.get(jian)
      ge_shou_lie_biao.set(jian, { id: jian, name: dang_qian?.name ?? yuan_shi_ge_shou, weight: (dang_qian?.weight ?? 0) + quan_zhong })
    }
    const zhuan_ji_ming_cheng = xiang.music.meta.albumName?.trim()
    const zhuan_ji_jian = zhuan_ji_ming_cheng ? gui_fan_hua(zhuan_ji_ming_cheng) : ''
    if (zhuan_ji_jian) {
      const dang_qian_2 = zhuan_ji_lie_biao.get(zhuan_ji_jian)
      zhuan_ji_lie_biao.set(zhuan_ji_jian, { id: zhuan_ji_jian, name: dang_qian_2?.name ?? zhuan_ji_ming_cheng, weight: (dang_qian_2?.weight ?? 0) + quan_zhong })
    }
    const yu_zhong = getTrackLanguage(xiang.music)
    if (yu_zhong) yu_zhong_lie_biao.set(yu_zhong, (yu_zhong_lie_biao.get(yu_zhong) ?? 0) + quan_zhong)
    const qu_mu_feng_ge_lie_biao = getTrackStyles(xiang.music)
    for (const feng_ge of qu_mu_feng_ge_lie_biao) {
      const dang_qian_3 = feng_ge_lie_biao.get(feng_ge) ?? { weight: 0, durationTotal: 0, durationWeight: 0 }
      dang_qian_3.weight += quan_zhong
      if (shi_chang) {
        dang_qian_3.durationTotal += shi_chang * quan_zhong
        dang_qian_3.durationWeight += quan_zhong
      }
      feng_ge_lie_biao.set(feng_ge, dang_qian_3)
    }
    if (shi_chang) {
      shi_chang_zong_shu += shi_chang * quan_zhong
      shi_chang_quan_zhong += quan_zhong
    }
  }
  const an_quan_zhong = <T extends string>(zhi_lie_biao: Map<T, number>) => [...zhi_lie_biao].map(([biao_shi_biao_shi_3, quan_zhong]) => ({ id: biao_shi_biao_shi_3, weight: quan_zhong })).sort((qian_xiang, hou_xiang) => hou_xiang.weight - qian_xiang.weight)
  return {
    artists: [...ge_shou_lie_biao.values()].sort((qian_xiang, hou_xiang) => hou_xiang.weight - qian_xiang.weight).slice(0, 6),
    languages: an_quan_zhong(yu_zhong_lie_biao),
    styles: [...feng_ge_lie_biao].map(([biao_shi_biao_shi_2, tong_ji]) => ({
      id: biao_shi_biao_shi_2,
      weight: tong_ji.weight,
      averageDuration: tong_ji.durationWeight ? tong_ji.durationTotal / tong_ji.durationWeight : 0,
    })).sort((qian_xiang, hou_xiang) => hou_xiang.weight - qian_xiang.weight),
    albums: [...zhuan_ji_lie_biao.values()].sort((qian_xiang, hou_xiang) => hou_xiang.weight - qian_xiang.weight).slice(0, 4),
    averageDuration: shi_chang_quan_zhong ? shi_chang_zong_shu / shi_chang_quan_zhong : 0,
    tokens: an_quan_zhong(fen_ci_lie_biao).slice(0, 24),
    seedTracks: zhong_zi_qu_mu_lie_biao.sort((qian_xiang, hou_xiang) => hou_xiang.weight - qian_xiang.weight).slice(0, 12),
  }
}

export const scoreRecommendedTrack = (ge_qu: TrackSignals, hua_xiang: ListeningProfile) => {
  const te_zheng = huo_qu_qu_mu_te_zheng(ge_qu)
  const ge_shou_ming_cheng_lie_biao = te_zheng.artists
  const ge_shou_quan_zhong = hua_xiang.artists.length ? hua_xiang.artists[0].weight : 0
  const ge_shou_pi_pei = ge_shou_quan_zhong
    ? Math.min(1, hua_xiang.artists.reduce((ping_fen, ge_shou, suo_yin) => ping_fen + (ge_shou_ming_cheng_lie_biao.includes(gui_fan_hua(ge_shou.name)) ? (ge_shou.weight / ge_shou_quan_zhong) * Math.pow(0.72, suo_yin) : 0), 0))
    : 0
  const yu_zhong = te_zheng.language
  const yu_zhong_quan_zhong = hua_xiang.languages[0]?.weight ?? 0
  const yu_zhong_pi_pei = yu_zhong_quan_zhong
    ? Math.min(1, hua_xiang.languages.reduce((ping_fen, xiang, suo_yin) => ping_fen + (xiang.id == yu_zhong ? (xiang.weight / yu_zhong_quan_zhong) * Math.pow(0.7, suo_yin) : 0), 0))
    : 0
  const feng_ge_lie_biao = te_zheng.styles
  const bang_shou_feng_ge_quan_zhong = hua_xiang.styles[0]?.weight ?? 0
  const pi_pei_feng_ge_lie_biao = hua_xiang.styles.filter(feng_ge => feng_ge_lie_biao.includes(feng_ge.id))
  const feng_ge_pi_pei = bang_shou_feng_ge_quan_zhong
    ? Math.min(1, pi_pei_feng_ge_lie_biao.reduce((ping_fen, feng_ge) => ping_fen + feng_ge.weight / bang_shou_feng_ge_quan_zhong, 0))
    : 0
  const shi_chang = te_zheng.duration
  // Duration is a tie-breaker for listeners with a clear long-form preference;
  // it should not overpower language/style matches or affect unrelated genres.
  const shi_chang_pi_pei = shi_chang && hua_xiang.averageDuration && pi_pei_feng_ge_lie_biao.length && hua_xiang.averageDuration >= 300
    ? Math.max(0, 1 - Math.abs(shi_chang - hua_xiang.averageDuration) / Math.max(hua_xiang.averageDuration, 180))
    : 0
  const zhuan_ji_pi_pei = hua_xiang.albums.some(zhuan_ji => te_zheng.album == gui_fan_hua(zhuan_ji.name)) ? 1 : 0
  const fen_ci_quan_zhong = hua_xiang.tokens[0]?.weight ?? 0
  const fen_ci_pi_pei = fen_ci_quan_zhong
    ? Math.min(1, hua_xiang.tokens.reduce((ping_fen, fen_ci, suo_yin) => ping_fen + (te_zheng.tokens.includes(fen_ci.id) ? fen_ci.weight / fen_ci_quan_zhong * Math.pow(0.86, suo_yin) : 0), 0))
    : 0
  const zhong_zi_quan_zhong = hua_xiang.seedTracks.reduce((zong_he, zhong_zi) => zong_he + zhong_zi.weight, 0)
  const nei_rong_pi_pei = zhong_zi_quan_zhong
    ? Math.min(1, hua_xiang.seedTracks.reduce((ping_fen, zhong_zi, suo_yin) => ping_fen + qu_mu_xiang_si_du(te_zheng, zhong_zi.features) * zhong_zi.weight * Math.pow(0.84, suo_yin), 0) / zhong_zi_quan_zhong)
    : 0
  // Artist identity is one signal among several. Content and item-to-item
  // similarity deliberately have comparable influence to avoid artist bubbles.
  return ge_shou_pi_pei * 3.2 + yu_zhong_pi_pei * 1.8 + feng_ge_pi_pei * 2.3 + shi_chang_pi_pei * 0.8 + zhuan_ji_pi_pei * 0.9 + fen_ci_pi_pei * 0.8 + nei_rong_pi_pei * 3.1
}

export const rankRecommendedTracks = (qu_mu_lie_biao: LX.Music.MusicInfo[], hua_xiang: ListeningProfile, tan_suo_ids: ReadonlySet<string> = new Set(), hou_xuan_contexts: ReadonlyMap<string, CandidateContext> = new Map()): RecommendedTrack[] => {
  const yi_pai_xu = [...qu_mu_lie_biao].map((ge_qu, suo_yin) => {
    const te_zheng = huo_qu_qu_mu_te_zheng(ge_qu)
    return {
      music: ge_qu,
      features: te_zheng,
      artistKeys: te_zheng.artists,
      albumKey: te_zheng.album,
      score: scoreRecommendedTrack(ge_qu, hua_xiang),
      index: suo_yin,
      isExploration: tan_suo_ids.has(ge_qu.id),
      context: hou_xuan_contexts.get(ge_qu.id),
    }
  })
  const ge_shou_ji_shu_biao = new Map<string, number>()
  const zhuan_ji_ji_shu_biao = new Map<string, number>()
  const yi_xuan: RecommendedTrack[] = []
  const yi_xuan_te_zheng: TrackFeatures[] = []
  let tan_suo_yi_xuan = false
  while (yi_xuan.length < MAX_RECOMMENDED_SONGS && yi_pai_xu.length) {
    let zui_jia_suo_yin = -1
    let zui_jia_ping_fen = Number.NEGATIVE_INFINITY
    const shi_fou_you_rong_liang = (hou_xuan: typeof yi_pai_xu[number]) => {
      return !hou_xuan.artistKeys.some(jian => (ge_shou_ji_shu_biao.get(jian) ?? 0) >= 2) && (!hou_xuan.albumKey || (zhuan_ji_ji_shu_biao.get(hou_xuan.albumKey) ?? 0) < 2)
    }
    const tan_suo_ke_yong = yi_pai_xu.some(hou_xuan => hou_xuan.isExploration && shi_fou_you_rong_liang(hou_xuan))
    const ge_xing_hua_ke_yong = yi_pai_xu.some(hou_xuan => !hou_xuan.isExploration && shi_fou_you_rong_liang(hou_xuan))
    const xu_yao_tan_suo = yi_xuan.length >= 4 && !tan_suo_yi_xuan && tan_suo_ke_yong
    for (let suo_yin = 0; suo_yin < yi_pai_xu.length; suo_yin++) {
      const hou_xuan = yi_pai_xu[suo_yin]
      if (xu_yao_tan_suo && !hou_xuan.isExploration) continue
      if (yi_xuan.length < 4 && ge_xing_hua_ke_yong && hou_xuan.isExploration) continue
      const ge_shou_jian_lie_biao = hou_xuan.artistKeys
      const zhuan_ji_jian = hou_xuan.albumKey
      if (ge_shou_jian_lie_biao.some(jian => (ge_shou_ji_shu_biao.get(jian) ?? 0) >= 2)) continue
      if (zhuan_ji_jian && (zhuan_ji_ji_shu_biao.get(zhuan_ji_jian) ?? 0) >= 2) continue
      const hou_xuan_te_zheng = hou_xuan.features
      let xiang_si_du_zhuan_yi_xuan = 0
      for (let yi_xuan_suo_yin = 0; yi_xuan_suo_yin < yi_xuan_te_zheng.length; yi_xuan_suo_yin++) {
        const xiang_si_du = qu_mu_xiang_si_du(hou_xuan_te_zheng, yi_xuan_te_zheng[yi_xuan_suo_yin])
        if (xiang_si_du > xiang_si_du_zhuan_yi_xuan) xiang_si_du_zhuan_yi_xuan = xiang_si_du
      }
      const shang_xia_wen = hou_xuan.context
      const zhao_hui_prior = shang_xia_wen
        ? Math.min(1, shang_xia_wen.hits / 3) * 0.55 + Math.min(1, shang_xia_wen.channels.size / 3) * 0.35 + Math.max(0, 1 - shang_xia_wen.bestRank / 15) * 0.2
        : 0
      const duo_yang_xing_cheng_fa = ge_shou_jian_lie_biao.reduce((zong_shu, jian) => zong_shu + (ge_shou_ji_shu_biao.get(jian) ?? 0) * 0.85, 0) + (zhuan_ji_ji_shu_biao.get(zhuan_ji_jian) ?? 0) * 0.5 + xiang_si_du_zhuan_yi_xuan * 0.95
      const ping_fen = hou_xuan.score + zhao_hui_prior - duo_yang_xing_cheng_fa
      if (zui_jia_suo_yin < 0 || ping_fen > zui_jia_ping_fen || (ping_fen == zui_jia_ping_fen && hou_xuan.index < yi_pai_xu[zui_jia_suo_yin].index)) {
        zui_jia_ping_fen = ping_fen
        zui_jia_suo_yin = suo_yin
      }
    }
    if (zui_jia_suo_yin < 0) break
    const [hou_xuan_2] = yi_pai_xu.splice(zui_jia_suo_yin, 1)
    for (const ge_shou_jian of hou_xuan_2.artistKeys) ge_shou_ji_shu_biao.set(ge_shou_jian, (ge_shou_ji_shu_biao.get(ge_shou_jian) ?? 0) + 1)
    if (hou_xuan_2.albumKey) zhuan_ji_ji_shu_biao.set(hou_xuan_2.albumKey, (zhuan_ji_ji_shu_biao.get(hou_xuan_2.albumKey) ?? 0) + 1)
    tan_suo_yi_xuan ||= hou_xuan_2.isExploration
    yi_xuan_te_zheng.push(hou_xuan_2.features)
    yi_xuan.push({ music: hou_xuan_2.music, reasons: getRecommendationReasons(hou_xuan_2.music, hua_xiang) })
  }
  return yi_xuan
}

export const getRecommendationReasons = (ge_qu: LX.Music.MusicInfo, hua_xiang: ListeningProfile) => {
  const li_you_lie_biao: Array<keyof Message> = []
  const ge_shou_lie_biao = huo_qu_qu_mu_te_zheng(ge_qu).artists
  if (hua_xiang.artists.some(ge_shou => ge_shou_lie_biao.includes(gui_fan_hua(ge_shou.name)))) li_you_lie_biao.push('ui_recommend_reason_artist')
  if (getTrackLanguage(ge_qu) && getTrackLanguage(ge_qu) == hua_xiang.languages[0]?.id) li_you_lie_biao.push('ui_recommend_reason_language')
  if (getTrackStyles(ge_qu).includes(hua_xiang.styles[0]?.id ?? '')) li_you_lie_biao.push('ui_recommend_reason_style')
  return li_you_lie_biao.slice(0, 2)
}

export const rankRecommendedPlaylists = (ge_dan_lie_biao: ListInfoItem[], hua_xiang: ListeningProfile) => [...ge_dan_lie_biao].sort((qian_xiang, hou_xiang) => ge_dan_ping_fen(hou_xiang, hua_xiang) - ge_dan_ping_fen(qian_xiang, hua_xiang))

const ge_dan_ping_fen = (ge_dan: ListInfoItem, hua_xiang: ListeningProfile) => {
  const wen_ben = `${ge_dan.name} ${ge_dan.desc ?? ''} ${ge_dan.author ?? ''}`
  const gui_fan_jie_guo = gui_fan_hua(wen_ben)
  return scoreRecommendedTrack({
    name: wen_ben,
    singer: hua_xiang.artists.filter(ge_shou => gui_fan_jie_guo.includes(gui_fan_hua(ge_shou.name))).map(ge_shou => ge_shou.name).join('、'),
    interval: '',
    meta: { albumName: hua_xiang.albums.find(zhuan_ji => gui_fan_jie_guo.includes(gui_fan_hua(zhuan_ji.name)))?.name ?? '' },
  }, hua_xiang)
}

const zhuan_gui_fan_qu_mu = (ge_qu: LX.Music.MusicInfo): CanonicalTrack => ({
  id: String(ge_qu.id),
  source: String(ge_qu.source ?? ''),
  name: ge_qu.name,
  singer: ge_qu.singer,
  albumName: ge_qu.meta?.albumName ?? undefined,
  interval: ge_qu.interval ?? undefined,
  img: ge_qu.meta?.picUrl ?? undefined,
  raw: ge_qu,
})

const zhuan_ge_qu_xin_xi = (qu_mu: CanonicalTrack): LX.Music.MusicInfo => {
  if (qu_mu.raw && typeof qu_mu.raw === 'object' && 'id' in qu_mu.raw) return qu_mu.raw as LX.Music.MusicInfo
  const ge_qu = {
    id: qu_mu.id,
    name: qu_mu.name,
    singer: qu_mu.singer,
    source: qu_mu.source as LX.OnlineSource,
    interval: typeof qu_mu.interval === 'string' ? qu_mu.interval : null,
    meta: { songId: qu_mu.id, albumName: qu_mu.albumName ?? '', picUrl: qu_mu.img ?? null },
  } as unknown as LX.Music.MusicInfo
  return ge_qu
}

const zhuan_gui_fan_ge_dan = (xiang: ListInfoItem & { tags?: string[], playCount?: number }): CanonicalPlaylist => ({
  id: String(xiang.id),
  source: String(xiang.source ?? ''),
  name: xiang.name,
  author: xiang.author,
  desc: xiang.desc,
  cover: xiang.img,
  playCount: parsePlayCount(xiang.playCount ?? xiang.play_count),
  total: Number(xiang.total ?? 0) || undefined,
  tags: Array.isArray(xiang.tags) ? xiang.tags : undefined,
  raw: xiang,
})

const zhuan_lie_biao_xin_xi_xiang = (xiang: CanonicalPlaylist): ListInfoItem => {
  if (xiang.raw && typeof xiang.raw === 'object' && 'id' in xiang.raw) return xiang.raw as ListInfoItem
  const ge_dan: ListInfoItem = {
    id: xiang.id,
    source: xiang.source as LX.OnlineSource,
    name: xiang.name,
    author: xiang.author ?? '',
    desc: xiang.desc,
    img: xiang.cover,
    play_count: xiang.playCount == null ? undefined : String(xiang.playCount),
    total: xiang.total == null ? undefined : String(xiang.total),
  }
  return ge_dan
}

const jie_xi_bian_liang_wy_shu_zi_biao_shi = async(zhong_zi: CanonicalTrack): Promise<string | null> => {
  const yuan_shi_meta = (zhong_zi.raw as { meta?: { songId?: string | number } } | undefined)?.meta
  const hou_xuan_biao_shi = String(yuan_shi_meta?.songId ?? zhong_zi.id ?? '').replace(/^wy_/, '').trim()
  if (zhong_zi.source === 'wy' && /^\d+$/.test(hou_xuan_biao_shi)) return hou_xuan_biao_shi
  const wy_sou_suo_mo_kuai = musicSdk.wy?.musicSearch
  const cha_xun = `${zhong_zi.name} ${zhong_zi.singer}`.trim()
  if (!wy_sou_suo_mo_kuai?.search || !cha_xun) return null
  return yi_huan_cun_tui_jian_qing_qiu(`provider:wy-seed-id:${cha_xun.toLowerCase()}`, wy_sou_suo_mo_kuai, async() => {
    try {
      const jie_guo = await wy_sou_suo_mo_kuai.search(cha_xun, 1, 3)
      const lie_biao = Array.isArray(jie_guo) ? jie_guo : jie_guo?.list
      const shou_xiang = Array.isArray(lie_biao) ? lie_biao[0] as { songmid?: string | number, id?: string | number } | undefined : undefined
      const pi_pei_biao_shi = String(shou_xiang?.songmid ?? shou_xiang?.id ?? '').replace(/^wy_/, '').trim()
      return /^\d+$/.test(pi_pei_biao_shi) ? pi_pei_biao_shi : null
    } catch { return null }
  })
}

export const getDefaultRecommendationChartId = (lai_yuan: LX.OnlineSource): string => {
  const bang_dan_lie_biao = (musicSdk[lai_yuan] as { leaderboard?: { list?: Array<{ id?: string, name?: string, bangid?: string | number }> } } | undefined)?.leaderboard?.list
  if (Array.isArray(bang_dan_lie_biao) && bang_dan_lie_biao.length) {
    const re_ge = bang_dan_lie_biao.find(xiang => /热歌|飙升|流行/.test(xiang?.name ?? ''))
    const mu_biao = re_ge ?? bang_dan_lie_biao[0]
    if (mu_biao?.bangid != null && String(mu_biao.bangid).trim()) return String(mu_biao.bangid)
  }
  if (lai_yuan === 'wy') return '3778678'
  if (lai_yuan === 'tx') return '26'
  return '1'
}

const chuang_jian_tui_jian_gong_ying_qi = (lai_yuan: LX.OnlineSource): RecommendationProvider => {
  const yin_yuan = musicSdk[lai_yuan]
  return {
    searchSongs: async(cha_xun, ye_ma, shang_xian) => {
      const sou_suo = yin_yuan?.musicSearch?.search
      if (!sou_suo) return []
      return yi_huan_cun_tui_jian_qing_qiu(`provider:songs:${lai_yuan}:${JSON.stringify([cha_xun, ye_ma, shang_xian])}`, sou_suo, async() => {
        const jie_guo = await sou_suo.call(yin_yuan.musicSearch, cha_xun, ye_ma, shang_xian)
        const lie_biao = Array.isArray(jie_guo) ? jie_guo : jie_guo?.list
        if (!Array.isArray(lie_biao)) return []
        return lie_biao.flatMap((xiang: unknown) => {
          if (!xiang || typeof xiang !== 'object') return []
          try {
            const ge_qu = toNewMusicInfo(xiang)
            return ge_qu.id && ge_qu.name && ge_qu.singer ? [zhuan_gui_fan_qu_mu(ge_qu)] : []
          } catch { return [] }
        })
      })
    },
    searchPlaylists: async(cha_xun, ye_ma, shang_xian) => {
      const sou_suo = yin_yuan?.songList?.search
      if (!sou_suo) return []
      return yi_huan_cun_tui_jian_qing_qiu(`provider:playlists:${lai_yuan}:${JSON.stringify([cha_xun, ye_ma, shang_xian])}`, sou_suo, async() => {
        const jie_guo = await sou_suo.call(yin_yuan.songList, cha_xun, ye_ma, shang_xian)
        const lie_biao = Array.isArray(jie_guo) ? jie_guo : jie_guo?.list
        if (!Array.isArray(lie_biao)) return []
        return lie_biao.flatMap((xiang: unknown) => {
          if (!xiang || typeof xiang !== 'object') return []
          const ge_dan = xiang as ListInfoItem
          return ge_dan.id && ge_dan.name ? [zhuan_gui_fan_ge_dan({ ...ge_dan, source: ge_dan.source ?? lai_yuan })] : []
        })
      })
    },
    getPlaylistTracks: async(ge_dan, shang_xian = 80) => {
      const ge_dan_lai_yuan = (ge_dan.source && ge_dan.source in musicSdk ? ge_dan.source : lai_yuan) as LX.OnlineSource
      const mu_biao_yin_yuan = musicSdk[ge_dan_lai_yuan] ?? yin_yuan
      const xiang_qing = mu_biao_yin_yuan?.songList?.getListDetail
      if (!xiang_qing) return []
      const mu_biao_shang_xian = Math.max(1, Math.min(80, Math.trunc(shang_xian)))
      return yi_huan_cun_tui_jian_qing_qiu(`provider:playlist-tracks:${ge_dan_lai_yuan}:${JSON.stringify([ge_dan.id, mu_biao_shang_xian])}`, xiang_qing, async() => {
        // 网易云传条数上限避免拉取 n=100000 巨型歌单 JSON 阻塞 JS 线程
        const jie_guo = ge_dan_lai_yuan === 'wy'
          ? await (xiang_qing as (id: string, page: number, retry?: number, limit?: number) => Promise<any>).call(mu_biao_yin_yuan.songList, ge_dan.id, 1, 0, mu_biao_shang_xian)
          : await xiang_qing.call(mu_biao_yin_yuan.songList, ge_dan.id, 1)
        const lie_biao = Array.isArray(jie_guo) ? jie_guo : jie_guo?.list
        if (!Array.isArray(lie_biao)) return []
        return lie_biao.slice(0, mu_biao_shang_xian).flatMap((xiang: unknown) => {
          if (!xiang || typeof xiang !== 'object') return []
          try {
            const ge_qu = toNewMusicInfo(xiang)
            return ge_qu.id && ge_qu.name && ge_qu.singer ? [zhuan_gui_fan_qu_mu(ge_qu)] : []
          } catch { return [] }
        })
      })
    },
    getSimilarSongs: async(zhong_zi, shang_xian = 15) => {
      // 策略：网易云优先；若网易云返回不足（如无版权灰歌），自动按需补位 QQ 相似曲
      const qu_zhong_ying_she = new Map<string, CanonicalTrack>()
      const zhui_jia = (lie_biao: CanonicalTrack[]) => {
        for (const xiang of lie_biao) {
          const jian = getTrackDedupeKey(xiang)
          if (jian && !qu_zhong_ying_she.has(jian)) qu_zhong_ying_she.set(jian, xiang)
        }
      }
      const wy_simi = (musicSdk.wy as { simi?: { getSimilarSongs?: (id: string, limit: number) => Promise<{ list?: unknown[] }> } } | undefined)?.simi
      const bian_liang_wy_biao_shi_2 = wy_simi?.getSimilarSongs ? await jie_xi_bian_liang_wy_shu_zi_biao_shi(zhong_zi) : null
      if (wy_simi?.getSimilarSongs && bian_liang_wy_biao_shi_2) {
        const wy_jie_guo = await yi_huan_cun_tui_jian_qing_qiu(`provider:simi-songs:wy:${bian_liang_wy_biao_shi_2}:${shang_xian}`, wy_simi, async() => {
          try {
            const jie_guo = await wy_simi.getSimilarSongs!(bian_liang_wy_biao_shi_2, shang_xian)
            const lie_biao = Array.isArray(jie_guo?.list) ? jie_guo.list : []
            return lie_biao.flatMap((xiang: unknown) => {
              if (!xiang || typeof xiang !== 'object') return []
              try {
                const ge_qu = toNewMusicInfo(xiang)
                return ge_qu.id && ge_qu.name && ge_qu.singer ? [zhuan_gui_fan_qu_mu(ge_qu)] : []
              } catch { return [] }
            })
          } catch { return [] }
        })
        zhui_jia(wy_jie_guo)
      }
      const tx_simi = (musicSdk.tx as { simi?: { getSimilarSongs?: (seed: unknown, limit: number) => Promise<{ list?: unknown[] }> } } | undefined)?.simi
      if (qu_zhong_ying_she.size < 5 && tx_simi?.getSimilarSongs) {
        const tx_jian = `${zhong_zi.source === 'tx' ? zhong_zi.id : ''}:${zhong_zi.name}:${zhong_zi.singer}`.toLowerCase()
        const tx_jie_guo = await yi_huan_cun_tui_jian_qing_qiu(`provider:simi-songs:tx:${tx_jian}:${shang_xian}`, tx_simi, async() => {
          try {
            const yuan_shi_meta = (zhong_zi.raw as { meta?: { songId?: string | number } } | undefined)?.meta
            const yuan_shi_bian_liang_tx_biao_shi = zhong_zi.source === 'tx' ? (yuan_shi_meta?.songId ?? zhong_zi.id) : undefined
            const jie_guo = await tx_simi.getSimilarSongs!({ songId: yuan_shi_bian_liang_tx_biao_shi, name: zhong_zi.name, singer: zhong_zi.singer }, shang_xian)
            const lie_biao = Array.isArray(jie_guo?.list) ? jie_guo.list : []
            return lie_biao.flatMap((xiang: unknown) => {
              if (!xiang || typeof xiang !== 'object') return []
              try {
                const ge_qu = toNewMusicInfo(xiang)
                return ge_qu.id && ge_qu.name && ge_qu.singer ? [zhuan_gui_fan_qu_mu(ge_qu)] : []
              } catch { return [] }
            })
          } catch { return [] }
        })
        zhui_jia(tx_jie_guo)
      }
      return [...qu_zhong_ying_she.values()].slice(0, shang_xian)
    },
    getSimilarPlaylists: async(zhong_zi, shang_xian = 8) => {
      const wy_simi = (musicSdk.wy as { simi?: { getSimilarPlaylists?: (id: string, limit: number) => Promise<{ list?: unknown[] }> } } | undefined)?.simi
      if (!wy_simi?.getSimilarPlaylists) return []
      const bian_liang_wy_biao_shi = await jie_xi_bian_liang_wy_shu_zi_biao_shi(zhong_zi)
      if (!bian_liang_wy_biao_shi) return []
      return yi_huan_cun_tui_jian_qing_qiu(`provider:simi-playlists:wy:${bian_liang_wy_biao_shi}:${shang_xian}`, wy_simi, async() => {
        try {
          const jie_guo = await wy_simi.getSimilarPlaylists!(bian_liang_wy_biao_shi, shang_xian)
          const lie_biao = Array.isArray(jie_guo?.list) ? jie_guo.list : []
          return lie_biao.flatMap((xiang: unknown) => {
            if (!xiang || typeof xiang !== 'object') return []
            const ge_dan = xiang as ListInfoItem & { tags?: string[], playCount?: number }
            return ge_dan.id && ge_dan.name ? [zhuan_gui_fan_ge_dan({ ...ge_dan, source: 'wy' })] : []
          })
        } catch { return [] }
      })
    },
    getChartTracks: async(shang_xian = 60) => {
      const huo_qu_lie_biao = yin_yuan?.leaderboard?.getList
      if (!huo_qu_lie_biao) return []
      const bang_dan_id = getDefaultRecommendationChartId(lai_yuan)
      const mu_biao_shang_xian = Math.max(1, Math.min(80, Math.trunc(shang_xian)))
      return yi_huan_cun_tui_jian_qing_qiu(`provider:chart:${lai_yuan}:${bang_dan_id}:${mu_biao_shang_xian}`, huo_qu_lie_biao, async() => {
        try {
          const jie_guo = lai_yuan === 'wy'
            ? await (huo_qu_lie_biao as (id: string, page: number, retry?: number, limit?: number) => Promise<any>).call(yin_yuan.leaderboard, bang_dan_id, 1, 0, mu_biao_shang_xian)
            : await huo_qu_lie_biao.call(yin_yuan.leaderboard, bang_dan_id, 1)
          const lie_biao = Array.isArray(jie_guo) ? jie_guo : jie_guo?.list
          if (!Array.isArray(lie_biao)) return []
          return lie_biao.slice(0, mu_biao_shang_xian).flatMap((xiang: unknown) => {
            if (!xiang || typeof xiang !== 'object') return []
            try {
              const ge_qu = toNewMusicInfo(xiang)
              return ge_qu.id && ge_qu.name && ge_qu.singer ? [zhuan_gui_fan_qu_mu(ge_qu)] : []
            } catch { return [] }
          })
        } catch { return [] }
      })
    },
    getHotPlaylists: async(shang_xian = 30) => {
      const sou_suo = yin_yuan?.songList?.search
      if (!sou_suo) return []
      return yi_huan_cun_tui_jian_qing_qiu(`provider:hot-playlists:${lai_yuan}:${shang_xian}`, sou_suo, async() => {
        try {
          const jie_guo = await sou_suo.call(yin_yuan.songList, '热门歌曲', 1, shang_xian)
          const lie_biao = Array.isArray(jie_guo) ? jie_guo : jie_guo?.list
          return Array.isArray(lie_biao) ? lie_biao.filter(Boolean).map((xiang: ListInfoItem) => zhuan_gui_fan_ge_dan({ ...xiang, source: xiang.source ?? lai_yuan })) : []
        } catch { return [] }
      })
    },
  }
}

const gou_jian_gong_xiang_xin_hao_lie_biao = (zui_jin: RecentTrack[], xuan_xiang: RecommendationOptions): ListeningSignal[] => {
  const dang_qian_shi_jian = xuan_xiang.now ?? Date.now()
  const xin_hao_lie_biao: ListeningSignal[] = zui_jin.map(xiang => ({
    track: zhuan_gui_fan_qu_mu(xiang.music),
    playedAt: xiang.playedAt,
    playCount: xiang.playCount,
    listenedSeconds: xiang.listenedSeconds,
    measuredSessions: xiang.measuredSessions,
    measuredListenedSeconds: xiang.measuredListenedSeconds,
    listenedRatioTotal: xiang.listenedRatioTotal,
    completedCount: xiang.completedCount,
  }))
  for (const ge_qu of xuan_xiang.favorites ?? []) xin_hao_lie_biao.push({ track: zhuan_gui_fan_qu_mu(ge_qu), playedAt: dang_qian_shi_jian, isFavorite: true, playCount: 1, listenedSeconds: 120 })
  for (const ge_qu_2 of xuan_xiang.userPlaylistTracks ?? []) xin_hao_lie_biao.push({ track: zhuan_gui_fan_qu_mu(ge_qu_2), playedAt: dang_qian_shi_jian, inUserPlaylist: true, playCount: 1, listenedSeconds: 90 })
  return xin_hao_lie_biao
}

const jie_xi_tui_jian_can_shu = (pai_chu_huo_xuan_xiang: RecommendationOptionsInput, ye_ma_huo_xuan_xiang: number | RecommendationOptions | string[], chuan_ru_xuan_xiang?: RecommendationOptions) => {
  const pai_chu_ids = [...(Array.isArray(pai_chu_huo_xuan_xiang) ? pai_chu_huo_xuan_xiang : []), ...(Array.isArray(ye_ma_huo_xuan_xiang) ? ye_ma_huo_xuan_xiang : [])]
  const ye_ma = typeof ye_ma_huo_xuan_xiang === 'number' ? ye_ma_huo_xuan_xiang : 1
  const xuan_xiang = {
    ...(typeof pai_chu_huo_xuan_xiang === 'object' && !Array.isArray(pai_chu_huo_xuan_xiang) ? pai_chu_huo_xuan_xiang : {}),
    ...(typeof ye_ma_huo_xuan_xiang === 'object' && !Array.isArray(ye_ma_huo_xuan_xiang) ? ye_ma_huo_xuan_xiang : {}),
    ...(chuan_ru_xuan_xiang ?? {}),
  }
  return { excludedIds: pai_chu_ids, page: ye_ma, options: xuan_xiang }
}

const jiu_ban_li_you_jian_lie_biao = (li_you_lie_biao: Array<{ legacyKey?: string }>): Array<keyof Message> => li_you_lie_biao.map(li_you => li_you.legacyKey).filter(Boolean) as Array<keyof Message>

const tui_jian_cha_xun_lie_biao = (zui_jin: RecentTrack[], hua_xiang: ListeningProfile) => {
  const ji_hua_lie_biao: Array<{ query: string, channel: string }> = []
  const tian_jia = (cha_xun: string, tong_dao: string) => {
    const qu_kong_bai = cha_xun.trim()
    if (qu_kong_bai) ji_hua_lie_biao.push({ query: qu_kong_bai, channel: tong_dao })
  }
  for (const ge_shou of hua_xiang.artists.slice(0, 4)) tian_jia(ge_shou.name, 'artist')
  const yu_zhong = yu_zhong_biao_qian_biao[hua_xiang.languages[0]?.id ?? '']
  for (const feng_ge of hua_xiang.styles.slice(0, 2).map(feng_ge => feng_ge_biao_qian_biao[feng_ge.id]).filter(Boolean)) tian_jia([feng_ge, yu_zhong].filter(Boolean).join(' '), 'style')
  for (const zhuan_ji of hua_xiang.albums.slice(0, 2)) tian_jia(zhuan_ji.name, 'album')
  const zhong_zi_qu_mu_lie_biao = zui_jin
    .filter(xiang => getListeningEvidence(xiang).eligible)
    .sort((qian_xiang, hou_xiang) => hou_xiang.playedAt - qian_xiang.playedAt)
    .slice(0, 2)
    .map(xiang => `${xiang.music.name} ${xiang.music.singer}`.trim())
  for (const zhong_zi of zhong_zi_qu_mu_lie_biao) tian_jia(zhong_zi, 'item-to-item')
  const tan_suo_cha_xun_lie_biao = zui_jin.length
    ? [...new Set([yu_zhong ? `热门${yu_zhong}` : '热门歌曲', '新歌推荐'])]
    : ['热门歌曲', '新歌推荐']
  for (const cha_xun of tan_suo_cha_xun_lie_biao) tian_jia(cha_xun, 'exploration')
  const ji_hua_an_cha_xun = new Map<string, { query: string, channel: string }>()
  for (const ji_hua of ji_hua_lie_biao) if (!ji_hua_an_cha_xun.has(ji_hua.query)) ji_hua_an_cha_xun.set(ji_hua.query, ji_hua)
  const wei_yi_ji_hua_lie_biao = [...ji_hua_an_cha_xun.values()].slice(0, 12)
  return { uniqueQueries: wei_yi_ji_hua_lie_biao.map(ji_hua => ji_hua.query), explorationQueries: tan_suo_cha_xun_lie_biao, plans: wei_yi_ji_hua_lie_biao }
}

export async function getRecommendedSongs(zui_jin: RecentTrack[], lai_yuan: LX.OnlineSource, pai_chu_ids?: string[], ye_ma?: number, xuan_xiang?: RecommendationOptions): Promise<RecommendedTrack[]>
export async function getRecommendedSongs(zui_jin: RecentTrack[], lai_yuan: LX.OnlineSource, xuan_xiang?: RecommendationOptions, ye_ma?: number): Promise<RecommendedTrack[]>
export async function getRecommendedSongs(zui_jin: RecentTrack[], lai_yuan: LX.OnlineSource, pai_chu_huo_xuan_xiang: RecommendationOptionsInput = [], ye_ma_huo_xuan_xiang: number | RecommendationOptions = 1, chuan_ru_xuan_xiang?: RecommendationOptions): Promise<RecommendedTrack[]> {
  const { excludedIds: pai_chu_ids, page: ye_ma, options: xuan_xiang } = jie_xi_tui_jian_can_shu(pai_chu_huo_xuan_xiang, ye_ma_huo_xuan_xiang, chuan_ru_xuan_xiang)
  if (Object.keys(xuan_xiang).length) {
    const gong_ying_qi = chuang_jian_tui_jian_gong_ying_qi(lai_yuan)
    const dang_qian_mo_shi = normalizeRecommendationMode(xuan_xiang.mode ?? xuan_xiang.feedback?.mode)
    const gong_xiang = await recommendSharedTracks(gong_ying_qi, gou_jian_gong_xiang_xin_hao_lie_biao(zui_jin, xuan_xiang), {
      feedback: xuan_xiang.feedback,
      mode: dang_qian_mo_shi,
      dislikeRules: xuan_xiang.dislikeRules,
      now: xuan_xiang.now,
      page: ye_ma,
      limit: xuan_xiang.limit ?? MAX_RECOMMENDED_SONGS,
      maxResults: Math.max(MAX_RECOMMENDED_SONGS * 4, 60),
    })
    const pai_chu = new Set([...zui_jin.map(xiang => xiang.music.id), ...pai_chu_ids])
    return gong_xiang
      .filter(xiang => !pai_chu.has(xiang.track.id))
      .slice(0, xuan_xiang.limit ?? MAX_RECOMMENDED_SONGS)
      .map(xiang => ({
        music: zhuan_ge_qu_xin_xi(xiang.track),
        reasons: jiu_ban_li_you_jian_lie_biao(xiang.reasons),
        reasonText: xiang.reasons.map(li_you => li_you.text).join(' · ') || undefined,
        primaryChannel: xiang.primaryChannel,
        isExploration: xiang.isExploration,
        isNostalgia: xiang.isNostalgia,
      }))
  }
  const hua_xiang = buildListeningProfile(zui_jin)
  const ge_qu_sou_suo = musicSdk[lai_yuan]?.musicSearch
  if (!ge_qu_sou_suo?.search) return []
  const { plans: ji_hua_lie_biao } = tui_jian_cha_xun_lie_biao(zui_jin, hua_xiang)
  const ye_shu = ye_ma > 1 ? [ye_ma, 1] : [1]
  const qing_qiu_lie_biao = ji_hua_lie_biao.flatMap(ji_hua => ye_shu.map(sou_suo_ye_ma => ({ ...ji_hua, searchPage: sou_suo_ye_ma })))
  const jie_guo_lie_biao = await Promise.allSettled(qing_qiu_lie_biao.map(async({ query: cha_xun, searchPage: sou_suo_ye_ma }) => yi_huan_cun_tui_jian_qing_qiu(
    `legacy:songs:${lai_yuan}:${JSON.stringify([cha_xun, sou_suo_ye_ma, 15])}`,
    ge_qu_sou_suo.search,
    () => ge_qu_sou_suo.search(cha_xun, sou_suo_ye_ma, 15),
  )))
  if (jie_guo_lie_biao.every(jie_guo => jie_guo.status == 'rejected')) throw new Error('Song recommendations unavailable')
  const pai_chu_2 = new Set([...zui_jin.map(xiang => xiang.music.id), ...pai_chu_ids])
  const hou_xuan_lie_biao = new Map<string, LX.Music.MusicInfo>()
  const tan_suo_hou_xuan_ids = new Set<string>()
  const ge_xing_hua_hou_xuan_ids = new Set<string>()
  const hou_xuan_contexts = new Map<string, CandidateContext>()
  for (let suo_yin = 0; suo_yin < jie_guo_lie_biao.length; suo_yin++) {
    const jie_guo = jie_guo_lie_biao[suo_yin]
    if (jie_guo.status != 'fulfilled') continue
    const lie_biao = jie_guo.value?.list
    if (!Array.isArray(lie_biao)) continue
    for (const xiang of lie_biao) {
      if (!xiang || typeof xiang != 'object') continue
      let ge_qu: LX.Music.MusicInfoOnline
      try {
        ge_qu = toNewMusicInfo(xiang) as LX.Music.MusicInfoOnline
      } catch {
        continue
      }
      if (!ge_qu.id || !ge_qu.name || !ge_qu.singer || pai_chu_2.has(ge_qu.id)) continue
      hou_xuan_lie_biao.set(ge_qu.id, ge_qu)
      const qing_qiu = qing_qiu_lie_biao[suo_yin]
      const shang_xia_wen = hou_xuan_contexts.get(ge_qu.id) ?? { hits: 0, bestRank: Number.MAX_SAFE_INTEGER, channels: new Set<string>() }
      shang_xia_wen.hits += 1
      shang_xia_wen.bestRank = Math.min(shang_xia_wen.bestRank, lie_biao.indexOf(xiang))
      shang_xia_wen.channels.add(qing_qiu.channel)
      hou_xuan_contexts.set(ge_qu.id, shang_xia_wen)
      if (qing_qiu.channel == 'exploration') tan_suo_hou_xuan_ids.add(ge_qu.id)
      else ge_xing_hua_hou_xuan_ids.add(ge_qu.id)
    }
  }
  const tan_suo_ids = new Set([...tan_suo_hou_xuan_ids].filter(biao_shi_biao_shi => !ge_xing_hua_hou_xuan_ids.has(biao_shi_biao_shi)))
  return rankRecommendedTracks([...hou_xuan_lie_biao.values()], hua_xiang, tan_suo_ids, hou_xuan_contexts)
}

export async function getRecommendedPlaylists(zui_jin: RecentTrack[], pai_chu_ids?: string[], ye_ma?: number, xuan_xiang?: RecommendationOptions): Promise<ListInfoItem[]>
export async function getRecommendedPlaylists(zui_jin: RecentTrack[], xuan_xiang?: RecommendationOptions, ye_ma?: number): Promise<ListInfoItem[]>
export async function getRecommendedPlaylists(zui_jin: RecentTrack[], pai_chu_huo_xuan_xiang: RecommendationOptionsInput = [], ye_ma_huo_xuan_xiang: number | RecommendationOptions | string[] = 1, chuan_ru_xuan_xiang?: RecommendationOptions): Promise<ListInfoItem[]> {
  const { excludedIds: pai_chu_ids, page: ye_ma, options: xuan_xiang } = jie_xi_tui_jian_can_shu(pai_chu_huo_xuan_xiang, ye_ma_huo_xuan_xiang, chuan_ru_xuan_xiang)
  if (Object.keys(xuan_xiang).length) {
    const lai_yuan = getRecommendationSource(zui_jin)
    const dang_qian_mo_shi = normalizeRecommendationMode(xuan_xiang.mode ?? xuan_xiang.feedback?.mode)
    const gong_xiang = await recommendSharedPlaylists(chuang_jian_tui_jian_gong_ying_qi(lai_yuan), gou_jian_gong_xiang_xin_hao_lie_biao(zui_jin, xuan_xiang), {
      feedback: xuan_xiang.feedback,
      mode: dang_qian_mo_shi,
      dislikeRules: xuan_xiang.dislikeRules,
      now: xuan_xiang.now,
      page: ye_ma,
      limit: xuan_xiang.limit ?? 8,
      maxResults: 40,
    })
    const pai_chu = new Set(pai_chu_ids)
    return gong_xiang.map(zhuan_lie_biao_xin_xi_xiang).filter(xiang => !pai_chu.has(`${xiang.source}_${xiang.id}`)).slice(0, xuan_xiang.limit ?? 8)
  }
  const hua_xiang = buildListeningProfile(zui_jin)
  const { plans: ji_hua_lie_biao, explorationQueries: tan_suo_cha_xun_lie_biao } = tui_jian_cha_xun_lie_biao(zui_jin, hua_xiang)
  const ge_xing_hua_cha_xun_lie_biao = [
    ...ji_hua_lie_biao.filter(ji_hua => ji_hua.channel == 'style').slice(0, 2),
    ...ji_hua_lie_biao.filter(ji_hua => ji_hua.channel == 'album').slice(0, 1),
    ...ji_hua_lie_biao.filter(ji_hua => ji_hua.channel == 'item-to-item').slice(0, 1),
    ...ji_hua_lie_biao.filter(ji_hua => ji_hua.channel == 'artist').slice(0, 1),
  ].slice(0, 4).map(ji_hua => ji_hua.query)
  const cha_xun_lie_biao = [...new Set([...ge_xing_hua_cha_xun_lie_biao, ...tan_suo_cha_xun_lie_biao])]
  const ye_shu = ye_ma > 1 ? [ye_ma, 1] : [1]
  const lai_yuan_lie_biao = [getRecommendationSource(zui_jin), getRecommendationSource(zui_jin) == 'wy' ? 'tx' : 'wy'] as const
  const qing_qiu_lie_biao = lai_yuan_lie_biao.flatMap(lai_yuan => cha_xun_lie_biao.flatMap(cha_xun => ye_shu.map(sou_suo_ye_ma => ({ source: lai_yuan, query: cha_xun, searchPage: sou_suo_ye_ma }))))
  const jie_guo_lie_biao = await Promise.allSettled(qing_qiu_lie_biao.map(async({ source: lai_yuan, query: cha_xun, searchPage: sou_suo_ye_ma }) => {
    const sou_suo = musicSdk[lai_yuan].songList.search
    return yi_huan_cun_tui_jian_qing_qiu(
      `legacy:playlists:${lai_yuan}:${JSON.stringify([cha_xun, sou_suo_ye_ma, 15])}`,
      sou_suo,
      () => sou_suo.call(musicSdk[lai_yuan].songList, cha_xun, sou_suo_ye_ma, 15),
    )
  }))
  if (jie_guo_lie_biao.every(jie_guo => jie_guo.status == 'rejected')) throw new Error('Playlist recommendations unavailable')
  const pai_chu_2 = new Set(pai_chu_ids)
  const hou_xuan_lie_biao = new Map<string, ListInfoItem>()
  const tan_suo = new Set<string>()
  jie_guo_lie_biao.forEach((jie_guo, suo_yin) => {
    if (jie_guo.status != 'fulfilled' || !Array.isArray(jie_guo.value?.list)) return
    const { source: lai_yuan, query: cha_xun } = qing_qiu_lie_biao[suo_yin]
    for (const xiang of jie_guo.value.list as ListInfoItem[]) {
      if (!xiang?.id || !xiang.name || xiang.source != lai_yuan) continue
      const jian = `${lai_yuan}_${xiang.id}`
      if (pai_chu_2.has(jian)) continue
      hou_xuan_lie_biao.set(jian, xiang)
      if (tan_suo_cha_xun_lie_biao.includes(cha_xun)) tan_suo.add(jian)
    }
  })
  const yi_pai_xu = rankRecommendedPlaylists([...hou_xuan_lie_biao.values()], hua_xiang)
  const jie_guo: ListInfoItem[] = []
  const zuo_zhe_lie_biao = new Map<string, number>()
  while (yi_pai_xu.length && jie_guo.length < 8) {
    const tan_suo_suo_yin = jie_guo.length == 4 ? yi_pai_xu.findIndex(xiang => tan_suo.has(`${xiang.source}_${xiang.id}`) && (zuo_zhe_lie_biao.get(xiang.author) ?? 0) < 2) : -1
    const [xiang] = yi_pai_xu.splice(tan_suo_suo_yin >= 0 ? tan_suo_suo_yin : 0, 1)
    if (xiang.author && (zuo_zhe_lie_biao.get(xiang.author) ?? 0) >= 2) continue
    jie_guo.push(xiang)
    if (xiang.author) zuo_zhe_lie_biao.set(xiang.author, (zuo_zhe_lie_biao.get(xiang.author) ?? 0) + 1)
  }
  return jie_guo
}

export const getTopLanguage = (hua_xiang: ListeningProfile) => hua_xiang.languages[0]?.id ?? ''

export const getPrivateFMRecommendations = async(zui_jin: RecentTrack[], lai_yuan: LX.OnlineSource, xuan_xiang: RecommendationOptions = {}): Promise<RecommendedTrack[]> => {
  const gong_ying_qi = chuang_jian_tui_jian_gong_ying_qi(lai_yuan)
  const dang_qian_mo_shi = normalizeRecommendationMode(xuan_xiang.mode ?? xuan_xiang.feedback?.mode)
  const xin_hao_lie_biao = gou_jian_gong_xiang_xin_hao_lie_biao(zui_jin, xuan_xiang)
  const hua_xiang = buildUserProfile(xin_hao_lie_biao, { feedback: xuan_xiang.feedback, now: xuan_xiang.now, mode: dang_qian_mo_shi })
  const gong_xiang = await recommendSharedTracks(gong_ying_qi, xin_hao_lie_biao, {
    feedback: xuan_xiang.feedback,
    mode: dang_qian_mo_shi,
    dislikeRules: xuan_xiang.dislikeRules,
    now: xuan_xiang.now,
    page: 1,
    limit: Math.max(xuan_xiang.limit ?? 30, 20),
    maxResults: 80,
  })
  const dui_lie = gong_xiang.map(xiang => xiang.track)
  const jiu_zhuang_tai = si_ren_man_you_hui_hua?.state
  si_ren_man_you_hui_hua = createFMSession(dui_lie, {
    state: { ...jiu_zhuang_tai, mode: dang_qian_mo_shi, seedArtistKeys: hua_xiang.seedArtistKeys ?? [] },
    history: si_ren_man_you_hui_hua?.history,
  })
  const chong_pai_hou = rerankFMQueue(si_ren_man_you_hui_hua, {
    limit: xuan_xiang.limit ?? 30,
    mode: dang_qian_mo_shi,
    seedArtistKeys: hua_xiang.seedArtistKeys,
    isSparseHistory: hua_xiang.isSparseHistory,
  })
  recordFMRecentArtists(si_ren_man_you_hui_hua.state, chong_pai_hou.slice(0, 15))
  return chong_pai_hou.map(qu_mu => {
    const xiang = gong_xiang.find(hou_xuan => hou_xuan.track.id === qu_mu.id)
    return {
      music: zhuan_ge_qu_xin_xi(qu_mu),
      reasons: xiang ? jiu_ban_li_you_jian_lie_biao(xiang.reasons) : [],
      reasonText: xiang?.reasons.map(li_you => li_you.text).join(' · ') ?? '私人漫游为你挑选',
      primaryChannel: xiang?.primaryChannel,
      isExploration: xiang?.isExploration,
      isNostalgia: xiang?.isNostalgia,
    }
  })
}

export const applyPrivateFMFeedback = (shi_jian: FMFeedbackInput, qu_mu?: LX.Music.MusicInfo): RecommendedTrack[] => {
  if (!si_ren_man_you_hui_hua) return []
  const gui_fan = qu_mu ? zhuan_gui_fan_qu_mu(qu_mu) : undefined
  applyFMFeedback(si_ren_man_you_hui_hua, shi_jian, gui_fan)
  return rerankFMQueue(si_ren_man_you_hui_hua).map(xiang => ({ music: zhuan_ge_qu_xin_xi(xiang), reasons: [], reasonText: '私人漫游为你挑选' }))
}

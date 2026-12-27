import { DeviceEventEmitter, NativeModules } from 'react-native'
import BackgroundTimer from 'react-native-background-timer'
import { getAllKeys, getData, removeDataMultiple, saveData } from '@/plugins/storage'
import playerState from '@/store/player/state'
import settingState from '@/store/setting/state'
import { addListMusics, getListMusics } from '@/core/list'
import { playList } from '@/core/player/player'
import { LIST_IDS } from '@/config/constant'
import { getTrackLanguage, getTrackStyles } from './recommendation'
import { recordRecommendationFeedbackAction } from './recommendationFeedback'

export const LIBRARY_EVENT = 'lx_musicLibraryUpdated'
export const OPEN_LIBRARY = 'lx_openLibraryPlaylist'
export interface RecentTrack {
  music: LX.Music.MusicInfo
  playedAt: number
  firstPlayedAt?: number
  playCount?: number
  listenedSeconds?: number
  completedCount?: number
  measuredSessions?: number
  measuredListenedSeconds?: number
  listenedRatioTotal?: number
}
export interface DownloadStatus { status: number, reason: number, bytes: number, total: number, uri?: string }
export interface Folder { uri: string, name: string }
export interface DownloadJob { id: number, musicId: string, filename: string, title: string, folderName: string, music?: LX.Music.MusicInfo }
export interface DownloadBridge {
  chooseFolder: () => Promise<Folder | null>
  chooseCover: () => Promise<string | null>
  start: (url: string, filename: string, title: string, tree: string) => Promise<number>
  query: (id: number) => Promise<DownloadStatus>
  cancel: (id: number) => Promise<void>
  open: (id: number) => Promise<void>
}
export const downloader = NativeModules.LXMusicDownload as DownloadBridge
const zui_jin_2 = 'musicplus_recent_tracks'
const xia_zai_biao = 'musicplus_download_jobs'
const feng_mian_biao_2 = 'musicplus_playlist_covers'
const jian_ting_zhong_tian_qian_zhui = '@musicplus_listening_day__'
const jian_ting_bian_liang_tick_hao_miao = 15_000
const zui_da_jian_ting_bian_liang_tick_miao_zu = 30
const shi_jian_shua_pan_hao_miao = 60_000

export type ListeningReportPeriod = 'day' | 'week' | 'month' | 'year'

export interface ListeningTrack {
  id: string
  name: string
  singer: string
  source: string
  interval: string | null
  albumName: string
  picUrl?: string | null
}

export interface ListeningEventSegment {
  id: string
  startedAt: number
  track: ListeningTrack
  listenedSeconds: number
  completed: boolean
  startedHere: boolean
}

export interface ListeningDay {
  version: 1
  date: string
  events: ListeningEventSegment[]
}

export interface ListeningReportTrack {
  track: ListeningTrack
  playCount: number
  listenedSeconds: number
  completedCount: number
}

export interface ListeningReportTrend {
  date: string
  playCount: number
  listenedSeconds: number
  favoriteSong: string
}

export interface ListeningReport {
  period: ListeningReportPeriod
  startAt: number
  endAt: number
  playCount: number
  uniqueSongCount: number
  listenedSeconds: number
  topSong: ListeningReportTrack | null
  topArtist: { name: string, playCount: number } | null
  topLanguage: { id: string, playCount: number } | null
  topStyle: { id: string, playCount: number } | null
  hourDistribution: number[]
  trend: ListeningReportTrend[]
  hasEvents: boolean
}

const bu_qi = (zhi: number) => String(zhi).padStart(2, '0')
export const getListeningDayKey = (shi_jian_chuo: number) => {
  const ri_qi = new Date(shi_jian_chuo)
  return `${ri_qi.getFullYear()}-${bu_qi(ri_qi.getMonth() + 1)}-${bu_qi(ri_qi.getDate())}`
}
const ben_di_tian_kai_shi = (shi_jian_chuo: number) => {
  const ri_qi = new Date(shi_jian_chuo)
  ri_qi.setHours(0, 0, 0, 0)
  return ri_qi.getTime()
}
const yi_dong_ben_di_tian_shu_lie_biao = (shi_jian_chuo: number, tian_shu_lie_biao: number) => {
  const ri_qi = new Date(shi_jian_chuo)
  ri_qi.setDate(ri_qi.getDate() + tian_shu_lie_biao)
  return ri_qi.getTime()
}
const zhou_qi_fan_wei = (zhou_qi: ListeningReportPeriod, shi_jian_chuo: number) => {
  const dang_qian = new Date(shi_jian_chuo)
  if (zhou_qi == 'day') {
    const kai_shi = ben_di_tian_kai_shi(shi_jian_chuo)
    return { startAt: kai_shi, endAt: yi_dong_ben_di_tian_shu_lie_biao(kai_shi, 1) }
  }
  if (zhou_qi == 'week') {
    const kai_shi_2 = ben_di_tian_kai_shi(shi_jian_chuo)
    const zhou_yi_pian_yi = (new Date(kai_shi_2).getDay() + 6) % 7
    const zhou_yi = yi_dong_ben_di_tian_shu_lie_biao(kai_shi_2, -zhou_yi_pian_yi)
    return { startAt: zhou_yi, endAt: yi_dong_ben_di_tian_shu_lie_biao(zhou_yi, 7) }
  }
  if (zhou_qi == 'month') {
    const kai_shi_3 = new Date(dang_qian.getFullYear(), dang_qian.getMonth(), 1).getTime()
    return { startAt: kai_shi_3, endAt: new Date(dang_qian.getFullYear(), dang_qian.getMonth() + 1, 1).getTime() }
  }
  const kai_shi_4 = new Date(dang_qian.getFullYear(), 0, 1).getTime()
  return { startAt: kai_shi_4, endAt: new Date(dang_qian.getFullYear() + 1, 0, 1).getTime() }
}

export const getListeningPeriodRange = zhou_qi_fan_wei
const huo_qu_ting_ge_tian = async(ri_qi: string): Promise<ListeningDay> => {
  const zhi = await getData<ListeningDay>(jian_ting_zhong_tian_qian_zhui + ri_qi)
  return zhi && Array.isArray(zhi.events) ? zhi : { version: 1, date: ri_qi, events: [] }
}
const huo_qu_ting_ge_tian_shu_lie_biao = async(kai_shi_shi_jian: number, jie_shu_shi_jian: number) => {
  const ri_qi_lie_biao: string[] = []
  for (let tian = ben_di_tian_kai_shi(kai_shi_shi_jian); tian < jie_shu_shi_jian; tian = yi_dong_ben_di_tian_shu_lie_biao(tian, 1)) ri_qi_lie_biao.push(getListeningDayKey(tian))
  return Promise.all(ri_qi_lie_biao.map(huo_qu_ting_ge_tian))
}
const qu_mu_kuai_zhao = (ge_qu: LX.Music.MusicInfo): ListeningTrack => ({
  id: ge_qu.id,
  name: ge_qu.name,
  singer: ge_qu.singer,
  source: ge_qu.source,
  interval: ge_qu.interval,
  albumName: ge_qu.meta?.albumName ?? '',
  picUrl: ge_qu.meta?.picUrl ?? null,
})
const qu_mu_xin_hao_lie_biao = (qu_mu: ListeningTrack) => ({ name: qu_mu.name, singer: qu_mu.singer, interval: qu_mu.interval, meta: { albumName: qu_mu.albumName } })
const ge_shou_fen_ge_fu = /、|&|;|；|\/|,|，|\|/g
const bao_gao_ge_shou_ming_cheng_lie_biao = (ge_shou: string) => ge_shou.split(ge_shou_fen_ge_fu).map(zhi => zhi.trim()).filter(Boolean)
const bao_gao_qu_mu_jian = (qu_mu: ListeningTrack) => qu_mu.id || `${qu_mu.name}\u0000${qu_mu.singer}`

export const getListeningReport = async(zhou_qi: ListeningReportPeriod, shi_jian_chuo = Date.now()): Promise<ListeningReport> => {
  const { startAt: kai_shi_shi_jian, endAt: jie_shu_shi_jian } = zhou_qi_fan_wei(zhou_qi, shi_jian_chuo)
  const tian_shu_lie_biao = await huo_qu_ting_ge_tian_shu_lie_biao(kai_shi_shi_jian, jie_shu_shi_jian)
  const zai_fan_wei = tian_shu_lie_biao.flatMap(tian => tian.events)
  const qi_shi_lie_biao = zai_fan_wei.filter(shi_jian => shi_jian.startedHere && shi_jian.startedAt >= kai_shi_shi_jian && shi_jian.startedAt < jie_shu_shi_jian)
  const qu_mu_lie_biao = new Map<string, ListeningReportTrack>()
  const ge_shou_lie_biao = new Map<string, number>()
  const yu_zhong_lie_biao = new Map<string, number>()
  const feng_ge_lie_biao = new Map<string, number>()
  const xiao_shi_lie_biao = Array.from({ length: 24 }, () => 0)
  const qu_shi = tian_shu_lie_biao.map(tian => {
    const tian_qi_shi_lie_biao = tian.events.filter(shi_jian => shi_jian.startedHere)
    const tian_qu_mu_lie_biao = new Map<string, number>()
    for (const shi_jian of tian_qi_shi_lie_biao) tian_qu_mu_lie_biao.set(bao_gao_qu_mu_jian(shi_jian.track), (tian_qu_mu_lie_biao.get(bao_gao_qu_mu_jian(shi_jian.track)) ?? 0) + 1)
    const shou_cang = [...tian_qu_mu_lie_biao.entries()].sort((qian_xiang, hou_xiang) => hou_xiang[1] - qian_xiang[1])[0]
    return {
      date: tian.date,
      playCount: tian_qi_shi_lie_biao.length,
      listenedSeconds: tian.events.reduce((zong_shu, shi_jian) => zong_shu + Math.max(0, shi_jian.listenedSeconds), 0),
      favoriteSong: shou_cang ? tian.events.find(shi_jian => bao_gao_qu_mu_jian(shi_jian.track) == shou_cang[0])?.track.name ?? '' : '',
    }
  })
  let yi_ting_miao_shu = 0
  for (const shi_jian of zai_fan_wei) {
    yi_ting_miao_shu += Math.max(0, shi_jian.listenedSeconds)
    const jian = bao_gao_qu_mu_jian(shi_jian.track)
    const dang_qian = qu_mu_lie_biao.get(jian) ?? { track: shi_jian.track, playCount: 0, listenedSeconds: 0, completedCount: 0 }
    dang_qian.listenedSeconds += Math.max(0, shi_jian.listenedSeconds)
    if (shi_jian.startedHere) {
      dang_qian.playCount += 1
      const xiao_shi = new Date(shi_jian.startedAt).getHours()
      xiao_shi_lie_biao[xiao_shi] += 1
      for (const ge_shou of bao_gao_ge_shou_ming_cheng_lie_biao(shi_jian.track.singer)) ge_shou_lie_biao.set(ge_shou, (ge_shou_lie_biao.get(ge_shou) ?? 0) + 1)
      const yu_zhong = getTrackLanguage(qu_mu_xin_hao_lie_biao(shi_jian.track))
      if (yu_zhong) yu_zhong_lie_biao.set(yu_zhong, (yu_zhong_lie_biao.get(yu_zhong) ?? 0) + 1)
      for (const feng_ge of getTrackStyles(qu_mu_xin_hao_lie_biao(shi_jian.track))) feng_ge_lie_biao.set(feng_ge, (feng_ge_lie_biao.get(feng_ge) ?? 0) + 1)
    }
    if (shi_jian.completed) dang_qian.completedCount += 1
    qu_mu_lie_biao.set(jian, dang_qian)
  }
  const bang_shou_an_ci_shu = (ying_she: Map<string, number>) => {
    const xiang = [...ying_she.entries()].sort((qian_xiang, hou_xiang) => hou_xiang[1] - qian_xiang[1])[0]
    return xiang ? { id: xiang[0], playCount: xiang[1] } : null
  }
  const bang_shou_ge_qu = [...qu_mu_lie_biao.values()].sort((qian_xiang, hou_xiang) => hou_xiang.playCount - qian_xiang.playCount || hou_xiang.listenedSeconds - qian_xiang.listenedSeconds)[0] ?? null
  return {
    period: zhou_qi,
    startAt: kai_shi_shi_jian,
    endAt: jie_shu_shi_jian,
    playCount: qi_shi_lie_biao.length,
    uniqueSongCount: new Set(qi_shi_lie_biao.map(shi_jian => bao_gao_qu_mu_jian(shi_jian.track))).size,
    listenedSeconds: yi_ting_miao_shu,
    topSong: bang_shou_ge_qu,
    topArtist: (() => { const xiang = bang_shou_an_ci_shu(ge_shou_lie_biao); return xiang ? { name: xiang.id, playCount: xiang.playCount } : null })(),
    topLanguage: bang_shou_an_ci_shu(yu_zhong_lie_biao),
    topStyle: bang_shou_an_ci_shu(feng_ge_lie_biao),
    hourDistribution: xiao_shi_lie_biao,
    trend: qu_shi,
    hasEvents: zai_fan_wei.length > 0,
  }
}
// Serialize read-modify-write operations, including rapid track changes and cover selection.
let xie_ru_ren_wu: Promise<unknown> = Promise.resolve()
const xie_ru = async <T>(dong_zuo: () => Promise<T>): Promise<T> => {
  const jie_guo = xie_ru_ren_wu.then(dong_zuo)
  xie_ru_ren_wu = jie_guo.catch(() => {})
  return jie_guo
}
export const getRecentTracks = async() => await getData<RecentTrack[]>(zui_jin_2) ?? []
export interface ListeningTrackSummary {
  firstPlayedAt: number | null
  playCount: number
  listenedSeconds: number
}
export const getTrackListeningSummary = async(ge_qu_biao_shi_biao_shi: string): Promise<ListeningTrackSummary> => {
  const zui_jin = (await getRecentTracks()).find(xiang => xiang.music.id == ge_qu_biao_shi_biao_shi)
  const jian_lie_biao = (await getAllKeys()).filter(jian => jian.startsWith(jian_ting_zhong_tian_qian_zhui))
  let shou_ci_yi_bo_shi_jian: number | null = null
  let bo_fang_ci_shu = 0
  let yi_ting_miao_shu = 0
  const tian_shu_lie_biao = await Promise.all(jian_lie_biao.map(async jian => getData<ListeningDay>(jian)))
  for (const tian of tian_shu_lie_biao) {
    if (!tian?.events) continue
    for (const shi_jian of tian.events) {
      if (shi_jian.track.id != ge_qu_biao_shi_biao_shi) continue
      yi_ting_miao_shu += Math.max(0, shi_jian.listenedSeconds)
      if (!shi_jian.startedHere) continue
      bo_fang_ci_shu += 1
      if (shou_ci_yi_bo_shi_jian == null || shi_jian.startedAt < shou_ci_yi_bo_shi_jian) shou_ci_yi_bo_shi_jian = shi_jian.startedAt
    }
  }
  return {
    firstPlayedAt: shou_ci_yi_bo_shi_jian ?? zui_jin?.firstPlayedAt ?? null,
    playCount: Math.max(bo_fang_ci_shu, zui_jin?.playCount ?? 0),
    listenedSeconds: Math.max(yi_ting_miao_shu, zui_jin?.listenedSeconds ?? 0),
  }
}
export const getPlaylistCovers = async() => await getData<Record<string, string>>(feng_mian_biao_2) ?? {}
export const setPlaylistCover = async(biao_shi_biao_shi_2: string, di_zhi?: string) => xie_ru(async() => {
  const feng_mian_biao = await getPlaylistCovers()
  if (di_zhi) feng_mian_biao[biao_shi_biao_shi_2] = di_zhi
  else delete feng_mian_biao[biao_shi_biao_shi_2]
  await saveData(feng_mian_biao_2, feng_mian_biao)
  DeviceEventEmitter.emit(LIBRARY_EVENT)
})
export const getDownloadJobs = async(): Promise<DownloadJob[]> => {
  const ren_wu_lie_biao = await getData<DownloadJob[]>(xia_zai_biao) ?? []
  const shang_yi_ge = await getData<DownloadJob>('musicplus_latest_download')
  return shang_yi_ge && !ren_wu_lie_biao.some(ren_wu => ren_wu.id == shang_yi_ge.id) ? [shang_yi_ge, ...ren_wu_lie_biao] : ren_wu_lie_biao
}
export const saveDownloadJob = async(ren_wu: DownloadJob) => xie_ru(async() => {
  const ren_wu_lie_biao = await getDownloadJobs()
  await saveData(xia_zai_biao, [ren_wu, ...ren_wu_lie_biao.filter(xiang => xiang.id != ren_wu.id)])
  await saveData('musicplus_latest_download', ren_wu)
  DeviceEventEmitter.emit(LIBRARY_EVENT)
})
export const forgetDownloadJob = async(biao_shi_biao_shi: number) => xie_ru(async() => {
  await saveData(xia_zai_biao, (await getDownloadJobs()).filter(ren_wu => ren_wu.id != biao_shi_biao_shi))
  const shang_yi_ge = await getData<DownloadJob>('musicplus_latest_download')
  if (shang_yi_ge?.id == biao_shi_biao_shi) await saveData('musicplus_latest_download', null)
  DeviceEventEmitter.emit(LIBRARY_EVENT)
})
let zhui_zong_qing_li: (() => void) | null = null
let diu_qi_huo_yue_hui_hua: (() => void) | null = null

export const clearListeningHistory = async() => xie_ru(async() => {
  diu_qi_huo_yue_hui_hua?.()
  const jian_lie_biao = (await getAllKeys()).filter(jian => jian == zui_jin_2 || jian.startsWith(jian_ting_zhong_tian_qian_zhui))
  if (jian_lie_biao.length) await removeDataMultiple(jian_lie_biao)
  DeviceEventEmitter.emit(LIBRARY_EVENT)
})

export const startRecentTracking = () => {
  if (zhui_zong_qing_li) return zhui_zong_qing_li
  interface Session {
    music: LX.Music.MusicInfo
    listenedSeconds: number
    lastTickAt: number | null
    lastPosition: number | null
    ranges: Array<[number, number]>
    ratio: number
    timer: number | null
    completed: boolean
    eventId: string
    segmentDate: string
    segmentStartedAt: number
    segmentStartedHere: boolean
    segmentSeconds: number
    lastEventFlushAt: number
    feedbackRecorded: boolean
  }
  let hui_hua: Session | null = null
  let huo_yue = true
  const bao_cun_tong_ji = async(ge_qu: LX.Music.MusicInfo, geng_xin: Partial<Omit<RecentTrack, 'music' | 'playedAt'>>, yi_bo_shi_jian?: number) => {
    await xie_ru(async() => {
      const zui_jin = await getRecentTracks()
      const yi_cun = zui_jin.find(xiang => xiang.music.id == ge_qu.id)
      const xiang: RecentTrack = {
        music: ge_qu,
        playedAt: yi_bo_shi_jian ?? yi_cun?.playedAt ?? Date.now(),
        firstPlayedAt: yi_cun?.firstPlayedAt ?? yi_bo_shi_jian ?? Date.now(),
        playCount: (yi_cun?.playCount ?? 0) + (geng_xin.playCount ?? 0),
        listenedSeconds: (yi_cun?.listenedSeconds ?? 0) + (geng_xin.listenedSeconds ?? 0),
        completedCount: (yi_cun?.completedCount ?? 0) + (geng_xin.completedCount ?? 0),
        measuredSessions: (yi_cun?.measuredSessions ?? 0) + (geng_xin.measuredSessions ?? 0),
        measuredListenedSeconds: (yi_cun?.measuredListenedSeconds ?? 0) + (geng_xin.measuredListenedSeconds ?? 0),
        listenedRatioTotal: (yi_cun?.listenedRatioTotal ?? 0) + (geng_xin.listenedRatioTotal ?? 0),
      }
      await saveData(zui_jin_2, [xiang, ...zui_jin.filter(tiao_mu => tiao_mu.music.id != ge_qu.id)].slice(0, 100))
      if (huo_yue) DeviceEventEmitter.emit(LIBRARY_EVENT)
    })
  }
  const chi_jiu_hua_segment = (dang_qian: Session, qiang_zhi = false) => {
    const dang_qian_shi_jian = Date.now()
    if (!qiang_zhi && dang_qian_shi_jian - dang_qian.lastEventFlushAt < shi_jian_shua_pan_hao_miao) return
    dang_qian.lastEventFlushAt = dang_qian_shi_jian
    const ri_qi = dang_qian.segmentDate
    const kuai_zhao: ListeningEventSegment = {
      id: dang_qian.eventId,
      startedAt: dang_qian.segmentStartedAt,
      track: qu_mu_kuai_zhao(dang_qian.music),
      listenedSeconds: dang_qian.segmentSeconds,
      completed: dang_qian.completed,
      startedHere: dang_qian.segmentStartedHere,
    }
    void xie_ru(async() => {
      const tian = await huo_qu_ting_ge_tian(ri_qi)
      const suo_yin = tian.events.findIndex(shi_jian => shi_jian.id == kuai_zhao.id)
      const shi_jian_lie_biao = [...tian.events]
      if (suo_yin >= 0) shi_jian_lie_biao[suo_yin] = kuai_zhao
      else shi_jian_lie_biao.push(kuai_zhao)
      await saveData(jian_ting_zhong_tian_qian_zhui + ri_qi, { version: 1, date: ri_qi, events: shi_jian_lie_biao })
      if (huo_yue) DeviceEventEmitter.emit(LIBRARY_EVENT)
    }).catch(() => {})
  }
  const ge_qu_xin_xi = () => {
    const yuan_shi = playerState.playMusicInfo.musicInfo
    if (!yuan_shi) return null
    return 'progress' in yuan_shi ? yuan_shi.metadata.musicInfo : yuan_shi
  }
  const ting_zhi_ding_shi_qi = (dang_qian: Session) => {
    if (dang_qian.timer == null) return
    BackgroundTimer.clearInterval(dang_qian.timer)
    dang_qian.timer = null
  }
  const ji_ru_yi_jing_guo = (dang_qian: Session) => {
    if (dang_qian.lastTickAt == null) return
    const dang_qian_shi_jian = Date.now()
    const ri_qi = getListeningDayKey(dang_qian_shi_jian)
    if (ri_qi != dang_qian.segmentDate) {
      chi_jiu_hua_segment(dang_qian, true)
      dang_qian.segmentDate = ri_qi
      dang_qian.segmentStartedAt = dang_qian_shi_jian
      dang_qian.segmentStartedHere = false
      dang_qian.segmentSeconds = 0
      dang_qian.lastEventFlushAt = 0
    }
    const yi_jing_guo = Math.min(zui_da_jian_ting_bian_liang_tick_miao_zu, Math.max(0, (dang_qian_shi_jian - dang_qian.lastTickAt) / 1000))
    dang_qian.lastTickAt = dang_qian_shi_jian
    const wei_zhi = playerState.progress.nowPlayTime
    const shang_yi_ge = dang_qian.lastPosition
    dang_qian.lastPosition = wei_zhi
    const zeng_liang = shang_yi_ge == null ? 0 : wei_zhi - shang_yi_ge
    const bei_su = playerState.playRate > 0 ? playerState.playRate : 1
    // Require confirmed audio progress. Paused/buffering time and seek jumps
    // never become listening evidence; cap delayed background timer samples.
    if (!yi_jing_guo || shang_yi_ge == null || zeng_liang <= 0 || zeng_liang > yi_jing_guo * bei_su + 2) return
    const miao_shu = Math.min(yi_jing_guo, zeng_liang / bei_su)
    dang_qian.listenedSeconds += miao_shu
    dang_qian.ranges.push([shang_yi_ge, wei_zhi])
    dang_qian.ranges.sort((qian_xiang, hou_xiang) => qian_xiang[0] - hou_xiang[0])
    const he_bing_hou: Array<[number, number]> = []
    for (const fan_wei of dang_qian.ranges) {
      const shang_ci = he_bing_hou[he_bing_hou.length - 1]
      if (shang_ci && fan_wei[0] <= shang_ci[1]) shang_ci[1] = Math.max(shang_ci[1], fan_wei[1])
      else he_bing_hou.push([...fan_wei])
    }
    dang_qian.ranges = he_bing_hou
    const shi_chang = playerState.progress.maxPlayTime || jie_xi_shi_chang(dang_qian.music.interval)
    const fu_gai_lv = he_bing_hou.reduce((zong_shu, [kai_shi, jie_shu]) => zong_shu + Math.max(0, Math.min(jie_shu, shi_chang) - Math.max(0, kai_shi)), 0)
    const bi_li = shi_chang > 0 ? Math.min(1, fu_gai_lv / shi_chang) : 0
    const bi_li_zeng_liang = Math.max(0, bi_li - dang_qian.ratio)
    dang_qian.ratio = Math.max(dang_qian.ratio, bi_li)
    const yi_wan_cheng_ci_shu = !dang_qian.completed && bi_li >= 0.9 ? 1 : 0
    if (yi_wan_cheng_ci_shu) dang_qian.completed = true
    dang_qian.segmentSeconds += miao_shu
    void bao_cun_tong_ji(dang_qian.music, { listenedSeconds: miao_shu, measuredListenedSeconds: miao_shu, listenedRatioTotal: bi_li_zeng_liang, completedCount: yi_wan_cheng_ci_shu }).catch(() => {})
    chi_jiu_hua_segment(dang_qian)
  }
  const zan_ting_hui_hua = () => {
    if (!hui_hua) return
    if (ge_qu_xin_xi()?.id == hui_hua.music.id) ji_ru_yi_jing_guo(hui_hua)
    chi_jiu_hua_segment(hui_hua, true)
    hui_hua.lastTickAt = null
    ting_zhi_ding_shi_qi(hui_hua)
  }
  const jie_shu_hui_hua = () => {
    zan_ting_hui_hua()
    if (hui_hua && !hui_hua.feedbackRecorded) {
      hui_hua.feedbackRecorded = true
      const shi_chang = playerState.progress.maxPlayTime || jie_xi_shi_chang(hui_hua.music.interval)
      const bi_li = shi_chang > 0 ? hui_hua.ratio : 0
      if (hui_hua.listenedSeconds < 30 && bi_li < 0.15) {
        void recordRecommendationFeedbackAction({ type: 'skip', track: hui_hua.music as unknown as any }).catch(() => {})
      }
    }
    hui_hua = null
  }
  const diu_qi_hui_hua = () => {
    if (hui_hua) ting_zhi_ding_shi_qi(hui_hua)
    hui_hua = null
  }
  const jian_ting_bo_fang = () => {
    if (!(settingState?.setting?.['player.isListeningStatsEnabled'] ?? true)) {
      diu_qi_hui_hua()
      return
    }
    const ge_qu = ge_qu_xin_xi()
    if (!ge_qu) return
    if (hui_hua?.music.id != ge_qu.id) jie_shu_hui_hua()
    if (!hui_hua) {
      const dang_qian_shi_jian = Date.now()
      hui_hua = {
        music: ge_qu,
        listenedSeconds: 0,
        lastTickAt: null,
        lastPosition: null,
        ranges: [],
        ratio: 0,
        timer: null,
        completed: false,
        eventId: `${dang_qian_shi_jian.toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
        segmentDate: getListeningDayKey(dang_qian_shi_jian),
        segmentStartedAt: dang_qian_shi_jian,
        segmentStartedHere: true,
        segmentSeconds: 0,
        lastEventFlushAt: 0,
        feedbackRecorded: false,
      }
      void bao_cun_tong_ji(ge_qu, { playCount: 1, measuredSessions: 1 }, dang_qian_shi_jian).catch(() => {})
      chi_jiu_hua_segment(hui_hua, true)
    } else {
      const dang_qian_shi_jian_2 = Date.now()
      if (getListeningDayKey(dang_qian_shi_jian_2) != hui_hua.segmentDate) {
        chi_jiu_hua_segment(hui_hua, true)
        hui_hua.segmentDate = getListeningDayKey(dang_qian_shi_jian_2)
        hui_hua.segmentStartedAt = dang_qian_shi_jian_2
        hui_hua.segmentStartedHere = false
        hui_hua.segmentSeconds = 0
        hui_hua.lastEventFlushAt = 0
      }
    }
    if (hui_hua.lastTickAt != null) return
    hui_hua.lastTickAt = Date.now()
    hui_hua.lastPosition = playerState.progress.nowPlayTime
    hui_hua.timer = BackgroundTimer.setInterval(() => {
      if (!playerState.isPlay || playerState.playMusicInfo.musicInfo?.id != hui_hua?.music.id) {
        zan_ting_hui_hua()
        return
      }
      if (hui_hua) ji_ru_yi_jing_guo(hui_hua)
    }, jian_ting_bian_liang_tick_hao_miao)
  }
  const jian_ting_qu_mu_yi_bian_geng = () => {
    if (hui_hua?.music.id != ge_qu_xin_xi()?.id) jie_shu_hui_hua()
  }
  const jian_ting_yi_jie_shu = () => { jie_shu_hui_hua() }
  const jian_ting_ting_zhi = () => { jie_shu_hui_hua() }
  const jian_ting_tiao_zhuan = () => {
    if (!hui_hua) return
    ji_ru_yi_jing_guo(hui_hua)
    hui_hua.lastPosition = null
  }
  const jian_ting_tiao_zhuan_yi_wan_cheng = (wei_zhi: number) => {
    if (!hui_hua) return
    hui_hua.lastPosition = wei_zhi
    if (hui_hua.lastTickAt != null) hui_hua.lastTickAt = Date.now()
  }
  const jian_ting_she_zhi_yi_geng_xin: typeof global.state_event.configUpdated = (jian_lie_biao, she_zhi) => {
    if (!jian_lie_biao.includes('player.isListeningStatsEnabled')) return
    if (she_zhi['player.isListeningStatsEnabled'] === false) diu_qi_hui_hua()
  }
  const yi_chu_listeners = () => {
    jie_shu_hui_hua()
    huo_yue = false
    if (zhui_zong_qing_li == yi_chu_listeners) zhui_zong_qing_li = null
    if (diu_qi_huo_yue_hui_hua == diu_qi_hui_hua) diu_qi_huo_yue_hui_hua = null
    global.app_event.off('play', jian_ting_bo_fang)
    global.app_event.off('pause', zan_ting_hui_hua)
    global.app_event.off('musicToggled', jian_ting_qu_mu_yi_bian_geng)
    global.app_event.off('playerEnded', jian_ting_yi_jie_shu)
    global.app_event.off('stop', jian_ting_ting_zhi)
    global.app_event.off('error', zan_ting_hui_hua)
    global.app_event.off('playerWaiting', zan_ting_hui_hua)
    global.app_event.off('playerLoadstart', zan_ting_hui_hua)
    global.app_event.off('playerPlaying', jian_ting_bo_fang)
    global.app_event.off('setProgress', jian_ting_tiao_zhuan)
    global.app_event.off('seekCompleted', jian_ting_tiao_zhuan_yi_wan_cheng)
    global.state_event.off('configUpdated', jian_ting_she_zhi_yi_geng_xin)
  }
  zhui_zong_qing_li = yi_chu_listeners
  diu_qi_huo_yue_hui_hua = diu_qi_hui_hua
  global.app_event.on('play', jian_ting_bo_fang)
  global.app_event.on('pause', zan_ting_hui_hua)
  global.app_event.on('musicToggled', jian_ting_qu_mu_yi_bian_geng)
  global.app_event.on('playerEnded', jian_ting_yi_jie_shu)
  global.app_event.on('stop', jian_ting_ting_zhi)
  global.app_event.on('error', zan_ting_hui_hua)
  global.app_event.on('playerWaiting', zan_ting_hui_hua)
  global.app_event.on('playerLoadstart', zan_ting_hui_hua)
  global.app_event.on('playerPlaying', jian_ting_bo_fang)
  global.app_event.on('setProgress', jian_ting_tiao_zhuan)
  global.app_event.on('seekCompleted', jian_ting_tiao_zhuan_yi_wan_cheng)
  global.state_event.on('configUpdated', jian_ting_she_zhi_yi_geng_xin)
  if (playerState.isPlay) jian_ting_bo_fang()
  return yi_chu_listeners
}

const jie_xi_shi_chang = (shi_chang_wen_ben?: string | null) => {
  if (!shi_chang_wen_ben || shi_chang_wen_ben == '--/--') return 0
  const bu_fen_lie_biao = shi_chang_wen_ben.split(':').map(Number)
  if (bu_fen_lie_biao.some(bu_fen => !Number.isFinite(bu_fen))) return 0
  return bu_fen_lie_biao.reduce((zong_shu, bu_fen) => zong_shu * 60 + bu_fen, 0)
}
// Uses the existing playback engine/queue; no separate player for library entries.
export const playLibraryMusic = async(ge_qu: LX.Music.MusicInfo) => {
  await addListMusics(LIST_IDS.DEFAULT, [ge_qu], 'top')
  const ge_qu_lie_biao = await getListMusics(LIST_IDS.DEFAULT)
  await playList(LIST_IDS.DEFAULT, ge_qu_lie_biao.findIndex(xiang => xiang.id == ge_qu.id))
}

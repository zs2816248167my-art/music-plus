import musicSdk from '@/utils/musicSdk'
import { toNewMusicInfo } from '@/utils'
import { searchArtist, type ArtistSearchResult } from '@/core/music/artist'
import type { ListInfoItem } from '@/store/songlist/state'
import { getOfficialSongInfo } from '@/core/music/officialInfo'
import wyMusicDetail from '@/utils/musicSdk/wy/musicDetail'
import { rankSearchSongs } from './ranking'

export type SearchSort = 'relevance' | 'hot' | 'newest'
export type SearchSource = 'all' | 'tx' | 'wy'
export interface SearchSong { music: LX.Music.MusicInfoOnline, sourceRank?: number, heat?: number, publishedAt?: number }
interface RawSearchSong { songmid: string | number, searchMetadata?: { heat?: unknown, publishedAt?: unknown } }
export interface CombinedSearch {
  songs: SearchSong[]
  playlists: ListInfoItem[]
  artists: ArtistSearchResult[]
  more: Record<string, boolean>
  pages: Record<string, number>
  failures: string[]
  page: number
}
const lai_yuan_lie_biao = ['wy', 'tx'] as const
export const filterCombinedSearch = (jie_guo: CombinedSearch, lai_yuan: SearchSource): CombinedSearch => lai_yuan == 'all' ? jie_guo : {
  ...jie_guo,
  songs: jie_guo.songs.filter(xiang => xiang.music.source == lai_yuan),
  playlists: jie_guo.playlists.filter(xiang => xiang.source == lai_yuan),
  artists: jie_guo.artists.filter(xiang => xiang.artist.source == lai_yuan),
  more: Object.fromEntries(Object.entries(jie_guo.more).filter(([jian]) => jian.startsWith(`${lai_yuan}_`))),
  failures: jie_guo.failures.filter(jian => jian.startsWith(`${lai_yuan}_`)),
}
const shu_zhi = (zhi: unknown): number | undefined => {
  const jie_guo = Number(zhi)
  return zhi != null && zhi !== '' && Number.isFinite(jie_guo) && jie_guo >= 0 ? jie_guo : undefined
}
export const searchTimestamp = (zhi: unknown): number | undefined => {
  if (zhi == null || zhi === '' || zhi === 0) return
  const shu_zhi_hua = shu_zhi(zhi)
  const jie_guo = shu_zhi_hua != null ? shu_zhi_hua < 10_000_000_000 ? shu_zhi_hua * 1000 : shu_zhi_hua : Date.parse(String(zhi))
  return Number.isFinite(jie_guo) && jie_guo > 0 ? jie_guo : undefined
}
const wei_yi = <T>(lie_biao: T[], jian: (item: T) => string) => [...new Map(lie_biao.map(xiang => [jian(xiang), xiang])).values()]

export const searchCombined = async(wen_ben: string, ye_ma = 1, shang_yi_ge?: CombinedSearch): Promise<CombinedSearch> => {
  const jie_guo: CombinedSearch = {
    songs: ye_ma > 1 ? [...shang_yi_ge?.songs ?? []] : [],
    playlists: ye_ma > 1 ? [...shang_yi_ge?.playlists ?? []] : [],
    artists: ye_ma > 1 ? [...shang_yi_ge?.artists ?? []] : [],
    more: { ...shang_yi_ge?.more },
    pages: { ...shang_yi_ge?.pages },
    failures: [],
    page: ye_ma,
  }
  if (!wen_ben.trim()) return jie_guo
  const ren_wu_lie_biao = lai_yuan_lie_biao.flatMap(lai_yuan => (['songs', 'playlists', 'artists'] as const).map(async lei_xing => {
    const jian = `${lai_yuan}_${lei_xing}`
    if (lei_xing == 'artists') {
      if (ye_ma > 1) return
      const ge_shou = await searchArtist(wen_ben, lai_yuan)
      if (ge_shou) jie_guo.artists.push(ge_shou)
      return
    }
    if (ye_ma > 1 && shang_yi_ge?.more[jian] === false) return
    try {
      const lai_yuan_ye_ma = (ye_ma > 1 ? shang_yi_ge?.pages[jian] ?? 0 : 0) + 1
      const xiang_ying = lei_xing == 'songs'
        ? await musicSdk[lai_yuan].musicSearch.search(wen_ben, lai_yuan_ye_ma, 20)
        : await musicSdk[lai_yuan].songList.search(wen_ben, lai_yuan_ye_ma, 12)
      if (!Array.isArray(xiang_ying.list)) throw new Error('Invalid search response')
      const shang_xian = lei_xing == 'songs' ? 20 : 12
      jie_guo.more[jian] = xiang_ying.list.length > 0 && lai_yuan_ye_ma * shang_xian < xiang_ying.total
      jie_guo.pages[jian] = lai_yuan_ye_ma
      if (lei_xing == 'songs') {
        const yuan_shi_ge_qu_lie_biao = xiang_ying.list as RawSearchSong[]
        let xiang_qing_lie_biao = new Map<string, RawSearchSong>()
        if (lai_yuan == 'wy' && yuan_shi_ge_qu_lie_biao.length) {
          try {
            const xiang_qing = await wyMusicDetail.getList(yuan_shi_ge_qu_lie_biao.map(xiang => xiang.songmid))
            xiang_qing_lie_biao = new Map((xiang_qing.list as RawSearchSong[]).map(xiang => [String(xiang.songmid), xiang]))
          } catch { /* Keep search results when optional metadata is unavailable. */ }
        }
        const ge_qu_lie_biao = yuan_shi_ge_qu_lie_biao.map((xiang, suo_yin) => ({
          music: toNewMusicInfo(xiang) as LX.Music.MusicInfoOnline,
          sourceRank: (lai_yuan_ye_ma - 1) * shang_xian + suo_yin,
          heat: shu_zhi(xiang.searchMetadata?.heat ?? xiang_qing_lie_biao.get(String(xiang.songmid))?.searchMetadata?.heat),
          publishedAt: searchTimestamp(xiang.searchMetadata?.publishedAt ?? xiang_qing_lie_biao.get(String(xiang.songmid))?.searchMetadata?.publishedAt),
        }))
        jie_guo.songs.push(...ge_qu_lie_biao)
      } else jie_guo.playlists.push(...(xiang_ying.list as ListInfoItem[]))
    } catch {
      jie_guo.failures.push(jian)
      jie_guo.more[jian] = true
    }
  }))
  await Promise.all(ren_wu_lie_biao)
  if (jie_guo.failures.length == 4 && !jie_guo.songs.length && !jie_guo.playlists.length && !jie_guo.artists.length) throw new Error('两平台搜索暂时不可用，请重试')
  jie_guo.songs = wei_yi(jie_guo.songs, xiang => xiang.music.id)
  jie_guo.playlists = wei_yi(jie_guo.playlists, xiang => `${xiang.source}_${xiang.id}`)
  jie_guo.artists.sort((qian_xiang, hou_xiang) => lai_yuan_lie_biao.indexOf(qian_xiang.artist.source) - lai_yuan_lie_biao.indexOf(hou_xiang.artist.source))
  return jie_guo
}

const ri_qi_lie_biao = new Map<string, Promise<number | undefined>>()
export const enrichSearchDates = async(lie_biao: SearchSong[]): Promise<SearchSong[]> => {
  const jie_guo = [...lie_biao]
  let suo_yin = 0
  const gong_zuo_xie_cheng = async() => {
    while (suo_yin < jie_guo.length) {
      const dang_qian = suo_yin++
      const xiang = jie_guo[dang_qian]
      if (xiang.publishedAt != null) continue
      let dai_chu_li = ri_qi_lie_biao.get(xiang.music.id)
      if (!dai_chu_li) {
        dai_chu_li = getOfficialSongInfo(xiang.music).then(xin_xi => searchTimestamp(xin_xi.published)).catch(() => undefined)
        ri_qi_lie_biao.set(xiang.music.id, dai_chu_li)
      }
      jie_guo[dang_qian] = { ...xiang, publishedAt: await dai_chu_li }
    }
  }
  await Promise.all(Array.from({ length: Math.min(4, lie_biao.length) }, gong_zuo_xie_cheng))
  return jie_guo
}

const gui_fan_hua = (wen_ben: string) => wen_ben.toLowerCase().replace(/[\s\p{P}\p{S}]/gu, '')
const xiang_guan_du = (gui_fan_zhi: string, gui_fan_cha_xun: string) => {
  if (gui_fan_zhi == gui_fan_cha_xun) return 3
  return gui_fan_zhi.startsWith(gui_fan_cha_xun) ? 2 : gui_fan_zhi.includes(gui_fan_cha_xun) ? 1 : 0
}
const bo_fang_ci_shu = (zhi?: string) => {
  if (!zhi) return undefined
  const ci_shu = Number.parseFloat(zhi.replace(/,/g, ''))
  return Number.isFinite(ci_shu) ? ci_shu * (zhi.includes('亿') ? 100_000_000 : zhi.includes('万') ? 10_000 : 1) : undefined
}
// Cross-platform counters have different scales: compare their within-platform
// percentile. Unknown metrics sort last, with relevance as a stable tie-breaker.
export const sortSearchItems = <T>(lie_biao: T[], pai_xu: SearchSort, guan_jian_ci: string, zi_duan: (item: T) => { source: string, text: string, heat?: number, publishedAt?: number }): T[] => {
  const gui_fan_cha_xun = gui_fan_hua(guan_jian_ci)
  const tiao_mu_lie_biao = lie_biao.map((xiang, suo_yin) => {
    const tiao_mu = zi_duan(xiang)
    return {
      item: xiang,
      index: suo_yin,
      ...tiao_mu,
      relevanceScore: xiang_guan_du(gui_fan_hua(tiao_mu.text), gui_fan_cha_xun),
      metricScore: undefined as number | undefined,
    }
  })
  if (pai_xu == 'newest') {
    for (const tiao_mu of tiao_mu_lie_biao) tiao_mu.metricScore = tiao_mu.publishedAt
  } else if (pai_xu == 'hot') {
    const an_ping_tai_re_du = new Map<string, number[]>()
    for (const tiao_mu of tiao_mu_lie_biao) {
      if (tiao_mu.heat == null) continue
      let fen_zu = an_ping_tai_re_du.get(tiao_mu.source)
      if (!fen_zu) {
        fen_zu = []
        an_ping_tai_re_du.set(tiao_mu.source, fen_zu)
      }
      fen_zu.push(tiao_mu.heat)
    }
    for (const fen_zu of an_ping_tai_re_du.values()) fen_zu.sort((a, b) => a - b)
    for (const tiao_mu of tiao_mu_lie_biao) {
      if (tiao_mu.heat == null) continue
      const fen_zu = an_ping_tai_re_du.get(tiao_mu.source)!
      let zuo = 0
      let you = fen_zu.length
      while (zuo < you) {
        const zhong = (zuo + you) >> 1
        if (fen_zu[zhong] < tiao_mu.heat) zuo = zhong + 1
        else you = zhong
      }
      tiao_mu.metricScore = zuo / Math.max(1, fen_zu.length - 1)
    }
  }
  return tiao_mu_lie_biao.sort((qian_xiang, hou_xiang) => {
    if (pai_xu != 'relevance') {
      const zuo_ce = qian_xiang.metricScore
      const you_ce = hou_xiang.metricScore
      if (zuo_ce == null && you_ce != null) return 1
      if (zuo_ce != null && you_ce == null) return -1
      if (zuo_ce != null && you_ce != null && zuo_ce != you_ce) return you_ce - zuo_ce
    }
    return hou_xiang.relevanceScore - qian_xiang.relevanceScore || qian_xiang.index - hou_xiang.index
  }).map(tiao_mu => tiao_mu.item)
}
export const sortedSongs = (lie_biao: SearchSong[], pai_xu: SearchSort, wen_ben: string, ge_shou_lie_biao: ArtistSearchResult[] = []) => {
  const yi_pai_xu = rankSearchSongs(lie_biao, wen_ben, ge_shou_lie_biao)
  return pai_xu == 'relevance' ? yi_pai_xu : sortSearchItems(yi_pai_xu, pai_xu, wen_ben, xiang => ({ source: xiang.music.source, text: `${xiang.music.name} ${xiang.music.singer}`, heat: xiang.heat, publishedAt: xiang.publishedAt }))
}
export const sortedPlaylists = (lie_biao: ListInfoItem[], pai_xu: SearchSort, wen_ben: string) => sortSearchItems(lie_biao, pai_xu, wen_ben, xiang => ({ source: xiang.source, text: xiang.name, heat: bo_fang_ci_shu(xiang.play_count), publishedAt: searchTimestamp(xiang.time) }))

import { deduplicationList, toNewMusicInfo } from '@/utils'
import musicSdk from '@/utils/musicSdk'
import { type PlaylistImportSource } from './songlistImportInput'

export { resolvePlaylistImport } from './songlistImportInput'

const wang_yi_yun_zhu_ji = 'https://music.163.com'
const wang_yi_yun_yu_lan_shang_xian = 200
const wang_yi_yun_pi_liang_da_xiao = 100
const wang_yi_yun_cuo_wu_ti_shi = '暂时无法读取网易云歌单，请检查网络后重试'
const ge_dan_bu_ke_yong_ti_shi = '歌单不存在、未公开或暂时不可访问'

interface NetEaseEntry { id: number | string }
interface NetEaseResponse {
  code?: number
  playlist?: { name?: string, trackCount?: number, trackIds?: unknown[], tracks?: NetEaseEntry[] }
  songs?: NetEaseEntry[]
  privileges?: NetEaseEntry[]
}

const que_bao_wei_qu_xiao = (zhong_duan_xin_hao: AbortSignal) => {
  if (zhong_duan_xin_hao.aborted) throw new Error('已取消导入')
}

const shi_fou_bu_ke_yong = (zhuang_tai_ma?: number) => zhuang_tai_ma == 401 || zhuang_tai_ma == 403 || zhuang_tai_ma == 404

const qing_qiu_wang_yi_yun = async(jie_kou_lu_jing: string, zhong_duan_xin_hao: AbortSignal): Promise<NetEaseResponse> => {
  que_bao_wei_qu_xiao(zhong_duan_xin_hao)
  let xiang_ying: Response
  let xiang_ying_ti: NetEaseResponse | undefined
  try {
    xiang_ying = await fetch(`${wang_yi_yun_zhu_ji}${jie_kou_lu_jing}`, {
      signal: zhong_duan_xin_hao,
      credentials: 'omit',
      headers: { 'User-Agent': 'Mozilla/5.0', Referer: `${wang_yi_yun_zhu_ji}/`, Accept: 'application/json' },
    })
    if (xiang_ying.ok) xiang_ying_ti = await xiang_ying.json() as NetEaseResponse
  } catch {
    que_bao_wei_qu_xiao(zhong_duan_xin_hao)
    throw new Error(wang_yi_yun_cuo_wu_ti_shi)
  }
  que_bao_wei_qu_xiao(zhong_duan_xin_hao)
  if (shi_fou_bu_ke_yong(xiang_ying.status) || shi_fou_bu_ke_yong(xiang_ying_ti?.code)) throw new Error(ge_dan_bu_ke_yong_ti_shi)
  if (xiang_ying_ti?.code != 200) throw new Error(wang_yi_yun_cuo_wu_ti_shi)
  return xiang_ying_ti
}

const ti_qu_biao_shi = (tiao_mu: unknown): string => {
  const yuan_shi_biao_shi = tiao_mu && typeof tiao_mu == 'object' && 'id' in tiao_mu ? tiao_mu.id : tiao_mu
  if (typeof yuan_shi_biao_shi == 'number' && Number.isSafeInteger(yuan_shi_biao_shi) && yuan_shi_biao_shi > 0) return String(yuan_shi_biao_shi)
  return typeof yuan_shi_biao_shi == 'string' && /^[1-9]\d*$/.test(yuan_shi_biao_shi) ? yuan_shi_biao_shi : ''
}

const suo_yin_tiao_mu = (tiao_mu_lie_biao: NetEaseEntry[] | undefined, suo_yin_biao: Map<string, NetEaseEntry>) => {
  if (!Array.isArray(tiao_mu_lie_biao)) return
  for (const tiao_mu of tiao_mu_lie_biao) {
    const biao_shi = ti_qu_biao_shi(tiao_mu)
    if (biao_shi && typeof tiao_mu == 'object' && !suo_yin_biao.has(biao_shi)) suo_yin_biao.set(biao_shi, tiao_mu)
  }
}

const jia_zai_wang_yi_yun_ge_dan = async(ge_dan_biao_shi: string, zhong_duan_xin_hao: AbortSignal) => {
  // 旧 Linux 转发接口可能拦截匿名请求；公开歌单使用网页详情接口。
  const xiang_ying_ti = await qing_qiu_wang_yi_yun(`/api/v6/playlist/detail?id=${ge_dan_biao_shi}&n=${wang_yi_yun_yu_lan_shang_xian}`, zhong_duan_xin_hao)
  const ge_dan_shu_ju = xiang_ying_ti.playlist
  if (!ge_dan_shu_ju || (!Array.isArray(ge_dan_shu_ju.trackIds) && !Array.isArray(ge_dan_shu_ju.tracks))) throw new Error(wang_yi_yun_cuo_wu_ti_shi)

  const qu_mu_suo_yin_biao = new Map<string, NetEaseEntry>()
  const quan_xian_suo_yin_biao = new Map<string, NetEaseEntry>()
  suo_yin_tiao_mu(ge_dan_shu_ju.tracks, qu_mu_suo_yin_biao)
  suo_yin_tiao_mu(xiang_ying_ti.privileges, quan_xian_suo_yin_biao)

  // 详情可能只返回前几首曲目的资料，trackIds 才记录了完整顺序。
  const qu_mu_biao_shi_lie_biao = Array.isArray(ge_dan_shu_ju.trackIds) ? ge_dan_shu_ju.trackIds.map(ti_qu_biao_shi).filter(Boolean) : []
  const wan_zheng_shun_xu = [...new Set([...qu_mu_biao_shi_lie_biao, ...qu_mu_suo_yin_biao.keys()])]
  if (typeof ge_dan_shu_ju.trackCount == 'number' && ge_dan_shu_ju.trackCount > Math.max(qu_mu_biao_shi_lie_biao.length, wan_zheng_shun_xu.length)) throw new Error(wang_yi_yun_cuo_wu_ti_shi)
  const que_shi_biao_shi_lie_biao = wan_zheng_shun_xu.filter(ge_qu_biao_shi => !qu_mu_suo_yin_biao.has(ge_qu_biao_shi))
  for (let qi_shi_wei_zhi = 0; qi_shi_wei_zhi < que_shi_biao_shi_lie_biao.length; qi_shi_wei_zhi += wang_yi_yun_pi_liang_da_xiao) {
    const dang_qian_pi_ci = que_shi_biao_shi_lie_biao.slice(qi_shi_wei_zhi, qi_shi_wei_zhi + wang_yi_yun_pi_liang_da_xiao).map(ge_qu_biao_shi => ({ id: ge_qu_biao_shi }))
    const xiang_qing_xiang_ying = await qing_qiu_wang_yi_yun(`/api/v3/song/detail?c=${encodeURIComponent(JSON.stringify(dang_qian_pi_ci))}`, zhong_duan_xin_hao)
    if (!Array.isArray(xiang_qing_xiang_ying.songs)) throw new Error(wang_yi_yun_cuo_wu_ti_shi)
    suo_yin_tiao_mu(xiang_qing_xiang_ying.songs, qu_mu_suo_yin_biao)
    suo_yin_tiao_mu(xiang_qing_xiang_ying.privileges, quan_xian_suo_yin_biao)
  }

  const an_shun_xu_qu_mu = wan_zheng_shun_xu.flatMap(ge_qu_biao_shi => qu_mu_suo_yin_biao.get(ge_qu_biao_shi) ?? [])
  return {
    name: ge_dan_shu_ju.name,
    list: musicSdk.wy.songList.filterListDetail({
      playlist: { tracks: an_shun_xu_qu_mu },
      privileges: an_shun_xu_qu_mu.map(qu_mu => ({ ...quan_xian_suo_yin_biao.get(ti_qu_biao_shi(qu_mu)), id: qu_mu.id })),
    }),
  }
}

const jia_zai_qq_ge_dan = async(ge_dan_biao_shi: string, zhong_duan_xin_hao: AbortSignal) => {
  try {
    const xiang_qing = await musicSdk.tx.songList.getListDetail(ge_dan_biao_shi, 0, zhong_duan_xin_hao)
    return { name: xiang_qing.info.name, list: xiang_qing.list }
  } catch {
    que_bao_wei_qu_xiao(zhong_duan_xin_hao)
    throw new Error('暂时无法读取 QQ 音乐歌单，请确认歌单已公开后重试')
  }
}

export const loadPlaylistImport = async(yin_yuan: PlaylistImportSource, ge_dan_biao_shi: string, zhong_duan_xin_hao: AbortSignal) => {
  que_bao_wei_qu_xiao(zhong_duan_xin_hao)
  if (!/^\d+$/.test(ge_dan_biao_shi)) throw new Error('无法识别歌单 ID')
  const ge_dan_xiang_qing = yin_yuan == 'wy' ? await jia_zai_wang_yi_yun_ge_dan(ge_dan_biao_shi, zhong_duan_xin_hao) : await jia_zai_qq_ge_dan(ge_dan_biao_shi, zhong_duan_xin_hao)
  que_bao_wei_qu_xiao(zhong_duan_xin_hao)
  const ge_qu_lie_biao = deduplicationList(ge_dan_xiang_qing.list.map(toNewMusicInfo) as LX.Music.MusicInfoOnline[])
  if (!ge_qu_lie_biao.length) throw new Error('该歌单为空，或没有可导入的歌曲')
  const ge_dan_ming_cheng = typeof ge_dan_xiang_qing.name == 'string' ? ge_dan_xiang_qing.name.trim() : ''
  return { name: ge_dan_ming_cheng || `导入歌单 ${ge_dan_biao_shi}`, songs: ge_qu_lie_biao }
}

import type { Track } from './ipcTypes'

type TrackMetadata = Pick<Track, 'name' | 'singer' | 'albumName' | 'albumId' | 'img' | 'interval'> & { picUrl?: string }

const zhuan_wei_ji_lu = (shu_zhi: unknown): Record<string, unknown> | undefined =>
  shu_zhi !== null && typeof shu_zhi === 'object' && !Array.isArray(shu_zhi) ? shu_zhi as Record<string, unknown> : undefined

const shi_you_xiao_wen_ben = (shu_zhi: unknown): shu_zhi is string =>
  typeof shu_zhi === 'string' && shu_zhi.trim() !== '' && shu_zhi.trim() !== '[object Object]'

const shou_ge_wen_ben = (...hou_xuan: unknown[]): string | undefined => hou_xuan.find(shi_you_xiao_wen_ben)

const shi_you_xiao_biao_shi = (shu_zhi: unknown): shu_zhi is string | number => shi_you_xiao_wen_ben(shu_zhi) || (typeof shu_zhi === 'number' && Number.isFinite(shu_zhi))

const ge_shou_ming_cheng = (shu_zhi: unknown): string | undefined => Array.isArray(shu_zhi)
  ? shu_zhi.map(xiang => shou_ge_wen_ben(xiang, zhuan_wei_ji_lu(xiang)?.name)).filter(Boolean).join('、') || undefined
  : shou_ge_wen_ben(zhuan_wei_ji_lu(shu_zhi)?.name)

const shi_chang_wen_ben = (shu_zhi: unknown): string | undefined => typeof shu_zhi === 'number' && Number.isFinite(shu_zhi) ? String(shu_zhi) : shou_ge_wen_ben(shu_zhi)

const jie_xi_hao_miao_shu = (wen_ben: string | undefined): number | undefined => {
  if (!wen_ben || !/^\d+(?:\.\d+)?$/.test(wen_ben.trim())) return undefined
  const shu_zhi = Number(wen_ben)
  return Number.isFinite(shu_zhi) ? shu_zhi : undefined
}

const ge_shi_hua_hao_miao_shu = (hao_miao_shu: number): string => {
  const miao_shu = Math.round(hao_miao_shu / 1000)
  if (miao_shu <= 0) return '--/--'
  return `${String(Math.trunc(miao_shu / 60)).padStart(2, '0')}:${String(miao_shu % 60).padStart(2, '0')}`
}

export function readTrackMetadata(qu_mu: Record<string, unknown>, lai_yuan: string): TrackMetadata {
  const yuan_shu_ju = zhuan_wei_ji_lu(qu_mu.meta)
  const xin_ban_zhuan_ji = zhuan_wei_ji_lu(qu_mu.al)
  const jiu_ban_zhuan_ji = zhuan_wei_ji_lu(qu_mu.album)
  const yi_cun_zhuan_ji = zhuan_wei_ji_lu(qu_mu.albumName) ?? zhuan_wei_ji_lu(yuan_shu_ju?.albumName)
  const zhuan_ji_feng_mian = shou_ge_wen_ben(xin_ban_zhuan_ji?.picUrl, jiu_ban_zhuan_ji?.picUrl, yi_cun_zhuan_ji?.picUrl)
  const shi_chang = shi_chang_wen_ben(qu_mu.duration)
  const bo_fang_shi_chang = shi_chang_wen_ben(qu_mu.interval)
  // 网易云旧详情的 duration 是毫秒；旧版桌面端曾原样存进 interval。
  const jiu_ban_hao_miao_shu = lai_yuan === 'wy' ? jie_xi_hao_miao_shu(shi_chang) : undefined
  const xin_ban_hao_miao_shu = jie_xi_hao_miao_shu(shi_chang_wen_ben(qu_mu.dt))
  const shi_jiu_ban_hao_miao_fu_ben = jiu_ban_hao_miao_shu !== undefined && jie_xi_hao_miao_shu(bo_fang_shi_chang) === jiu_ban_hao_miao_shu
  return {
    name: shou_ge_wen_ben(qu_mu.name, qu_mu.songname, qu_mu.SONGNAME, yuan_shu_ju?.name) ?? '',
    singer: shou_ge_wen_ben(qu_mu.singer, qu_mu.artist, qu_mu.singername, qu_mu.ARTIST, yuan_shu_ju?.singer)
      ?? ge_shou_ming_cheng(qu_mu.ar) ?? ge_shou_ming_cheng(qu_mu.artists) ?? ge_shou_ming_cheng(qu_mu.artist) ?? '',
    albumName: shou_ge_wen_ben(qu_mu.albumName, qu_mu.album, qu_mu.albumname, yuan_shu_ju?.albumName, xin_ban_zhuan_ji?.name, jiu_ban_zhuan_ji?.name, yi_cun_zhuan_ji?.name),
    albumId: [qu_mu.albumId, yuan_shu_ju?.albumId, xin_ban_zhuan_ji?.id, jiu_ban_zhuan_ji?.id, yi_cun_zhuan_ji?.id].find(shi_you_xiao_biao_shi),
    img: shou_ge_wen_ben(qu_mu.img, qu_mu.pic, qu_mu.picUrl, qu_mu.albumpic, zhuan_ji_feng_mian, yuan_shu_ju?.picUrl),
    picUrl: shou_ge_wen_ben(qu_mu.picUrl, yuan_shu_ju?.picUrl, qu_mu.img, qu_mu.pic, qu_mu.albumpic, zhuan_ji_feng_mian),
    interval: (shi_jiu_ban_hao_miao_fu_ben ? undefined : bo_fang_shi_chang) ?? (jiu_ban_hao_miao_shu !== undefined
      ? ge_shi_hua_hao_miao_shu(jiu_ban_hao_miao_shu)
      : shi_chang ?? (xin_ban_hao_miao_shu === undefined ? undefined : ge_shi_hua_hao_miao_shu(xin_ban_hao_miao_shu))),
  }
}

// 只在渲染端读取旧歌单时修正资料，不改 ID、原始播放字段或数组顺序。
function xiu_fu_yi_cun_qu_mu(qu_mu: Track): Track {
  if (qu_mu?.source !== 'wy' || (
    qu_mu.album == null && qu_mu.al == null && qu_mu.artists == null && qu_mu.ar == null && qu_mu.duration == null && qu_mu.dt == null &&
    (qu_mu.albumName == null || shi_you_xiao_wen_ben(qu_mu.albumName)) && (qu_mu.meta?.albumName == null || shi_you_xiao_wen_ben(qu_mu.meta.albumName))
  )) return qu_mu

  const { picUrl: feng_mian_di_zhi, ...zi_duan } = readTrackMetadata(qu_mu, qu_mu.source)
  const yuan_shu_ju = qu_mu.meta && (qu_mu.meta.albumName !== zi_duan.albumName || qu_mu.meta.albumId !== zi_duan.albumId || qu_mu.meta.picUrl !== feng_mian_di_zhi)
    ? { ...qu_mu.meta, albumName: zi_duan.albumName, albumId: zi_duan.albumId, picUrl: feng_mian_di_zhi }
    : qu_mu.meta
  return Object.entries(zi_duan).some(([jian, zhi]) => qu_mu[jian] !== zhi) || yuan_shu_ju !== qu_mu.meta
    ? { ...qu_mu, ...zi_duan, meta: yuan_shu_ju }
    : qu_mu
}

export function repairSavedPlaylistTracks(ge_dan_ji_he: Record<string, Track[]>): Record<string, Track[]> {
  return Object.fromEntries(Object.entries(ge_dan_ji_he).map(([ge_dan_biao_shi, qu_mu_lie_biao]) => [ge_dan_biao_shi, Array.isArray(qu_mu_lie_biao) ? qu_mu_lie_biao.map(xiu_fu_yi_cun_qu_mu) : qu_mu_lie_biao]))
}

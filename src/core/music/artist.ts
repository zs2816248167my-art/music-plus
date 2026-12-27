import { httpFetch } from '@/utils/request'
import getWyMusicInfo from '@/utils/musicSdk/wy/musicInfo'
import { signRequest } from '@/utils/musicSdk/tx/utils'
import { resolveOfficialTrack } from './officialInfo'
import { normalizeSearchText } from '@/core/search/ranking'

export type ArtistSource = 'wy' | 'tx'
export interface Artist { source: ArtistSource, id: string, name: string, avatar?: string, cover?: string }
export interface ArtistProfile { artist: Artist, description: string, songCount?: number, albumCount?: number, songs: MusicPage }
export interface ArtistAlbum { source: ArtistSource, id: string, name: string, cover?: string, published?: string, count?: number }
export interface MusicPage { list: LX.Music.MusicInfoOnline[], more: boolean, total?: number, nextOffset?: number }
export interface AlbumPage { list: ArtistAlbum[], more: boolean, nextOffset?: number }
export interface ArtistBiography { summary: string, sections: Array<{ title: string, text: string }> }
export interface ArtistSearchResult { artist: Artist, aliases: string[], songCount?: number, albumCount?: number }
interface RawArtist { id?: number, mid?: string, name: string, picUrl?: string, img1v1Url?: string, briefDesc?: string, musicSize?: number, albumSize?: number, singer_id?: number, singer_mid?: string, singer_name?: string, singer_pic?: string, singerMID?: string, singerName?: string, singerPic?: string, songNum?: number, albumNum?: number, pic?: string, alias?: string[], alia?: string[], singer_trans?: string, song_num?: number, album_num?: number }
interface RawAlbum { id: number, mid?: string, name: string, picUrl?: string, publishTime?: number, size?: number }
interface RawSong {
  id: number
  mid?: string
  name: string
  title?: string
  ar?: RawArtist[]
  artists?: RawArtist[]
  singer?: RawArtist[]
  al?: RawAlbum
  album?: RawAlbum
  dt?: number
  duration?: number
  interval?: number
  hMusic?: { size: number }
  bMusic?: { size: number }
  sqMusic?: { size: number }
  hrMusic?: { size: number }
  h?: { size: number }
  l?: { size: number }
  sq?: { size: number }
  hr?: { size: number }
  file?: { media_mid: string, size_128mp3: number, size_320mp3: number, size_flac: number, size_hires: number }
}
interface WyArtistResponse { code: number, artist?: RawArtist, hotSongs?: RawSong[] }
interface WyAlbumsResponse { code: number, hotAlbums?: RawAlbum[], more?: boolean }
interface WyAlbumResponse { code: number, album?: RawAlbum & { songs?: RawSong[] }, songs?: RawSong[] }
interface QqSongsResponse { songList?: Array<{ songInfo: RawSong }>, totalNum?: number }
interface QqAlbumsResponse { albumList?: Array<{ albumMid: string, albumName: string, publishDate?: string, totalNum?: number }>, total?: number }

const ping_tai = (lai_yuan: ArtistSource) => lai_yuan == 'wy' ? '网易云音乐' : 'QQ音乐'
const qq_image = (biao_shi_biao_shi_2: string, ge_shou = false) => `https://y.gtimg.cn/music/photo_new/${ge_shou ? 'T001' : 'T002'}R500x500M000${biao_shi_biao_shi_2}.jpg`
const ri_qi = (shi_jian_chuo?: number) => shi_jian_chuo && shi_jian_chuo > 0 ? new Date(shi_jian_chuo).toISOString().slice(0, 10) : undefined
const shi_chang = (miao_shu: number) => `${Math.floor(miao_shu / 60).toString().padStart(2, '0')}:${Math.floor(miao_shu % 60).toString().padStart(2, '0')}`
const wei_yi = <T extends { id: string }>(lie_biao: T[]) => [...new Map(lie_biao.map(xiang => [xiang.id, xiang])).values()]
const shen_fen_ji_he = new Map<string, { artist: Artist, expires: number }>()
const qing_qiu = async <T>(di_zhi: string, lai_yuan: ArtistSource): Promise<T> => {
  const xiang_ying = await httpFetch(di_zhi, { headers: { Referer: lai_yuan == 'wy' ? 'https://music.163.com/' : 'https://y.qq.com/' }, timeout: 15000 }).promise
  if (xiang_ying.statusCode != 200) throw new Error(`${ping_tai(lai_yuan)}暂时无法访问，请重试`)
  return xiang_ying.body as unknown as T
}
const qq_qing_qiu = async <T>(mo_kuai: string, fang_fa: string, can_shu: Record<string, string | number>): Promise<T> => {
  const cha_xun = encodeURIComponent(JSON.stringify({ comm: { ct: 24, cv: 0 }, req: { module: mo_kuai, method: fang_fa, param: can_shu } }))
  const zheng_wen = await qing_qiu<{ code: number, req?: { code: number, data?: T } }>(`https://u.y.qq.com/cgi-bin/musicu.fcg?data=${cha_xun}`, 'tx')
  if (zheng_wen.code != 0 || zheng_wen.req?.code != 0 || !zheng_wen.req.data) throw new Error('QQ音乐资料获取失败，请重试')
  return zheng_wen.req.data
}
const zhuan_ge_shou = (yuan_shi: RawArtist, lai_yuan: ArtistSource): Artist => ({
  source: lai_yuan,
  id: String(lai_yuan == 'wy' ? yuan_shi.id ?? '' : yuan_shi.mid ?? ''),
  name: yuan_shi.name,
  avatar: lai_yuan == 'wy' ? yuan_shi.img1v1Url ?? yuan_shi.picUrl : yuan_shi.mid ? qq_image(yuan_shi.mid, true) : undefined,
  cover: lai_yuan == 'wy' ? yuan_shi.picUrl : yuan_shi.mid ? qq_image(yuan_shi.mid, true) : undefined,
})
// Keep platform IDs, media IDs and actual available qualities for the existing playback pipeline.
const zhuan_ge_qu = (yuan_shi: RawSong, lai_yuan: ArtistSource): LX.Music.MusicInfoOnline => {
  const zhuan_ji = yuan_shi.al ?? yuan_shi.album
  const biao_shi_biao_shi = lai_yuan == 'wy' ? yuan_shi.id : yuan_shi.mid!
  const da_xiao_lie_biao: Array<[LX.Quality, number | undefined]> = lai_yuan == 'wy'
    ? [['128k', (yuan_shi.l ?? yuan_shi.bMusic)?.size], ['320k', (yuan_shi.h ?? yuan_shi.hMusic)?.size], ['flac', (yuan_shi.sq ?? yuan_shi.sqMusic)?.size], ['flac24bit', (yuan_shi.hr ?? yuan_shi.hrMusic)?.size]]
    : [['128k', yuan_shi.file?.size_128mp3], ['320k', yuan_shi.file?.size_320mp3], ['flac', yuan_shi.file?.size_flac], ['flac24bit', yuan_shi.file?.size_hires]]
  const yin_zhi_lie_biao: LX.Music.MusicQualityType[] = da_xiao_lie_biao.filter(([, zi_jie_shu]) => zi_jie_shu && zi_jie_shu > 0).map(([lei_xing, zi_jie_shu]) => ({ type: lei_xing, size: `${(zi_jie_shu! / 1024 / 1024).toFixed(2)}M` }))
  const yuan_shu_ju: LX.Music.MusicInfoMeta_online = {
    songId: biao_shi_biao_shi,
    albumId: lai_yuan == 'wy' ? zhuan_ji?.id : zhuan_ji?.mid,
    albumName: zhuan_ji?.name ?? '',
    picUrl: lai_yuan == 'wy' ? zhuan_ji?.picUrl : zhuan_ji?.mid ? qq_image(zhuan_ji.mid) : undefined,
    qualitys: yin_zhi_lie_biao,
    _qualitys: Object.fromEntries(yin_zhi_lie_biao.map(({ type: lei_xing, size: da_xiao }) => [lei_xing, { size: da_xiao }])),
  }
  const tong_yong = { id: `${lai_yuan}_${biao_shi_biao_shi}`, name: yuan_shi.title ?? yuan_shi.name, singer: (yuan_shi.ar ?? yuan_shi.artists ?? yuan_shi.singer ?? []).map(xiang => xiang.name).join('、'), interval: shi_chang(lai_yuan == 'wy' ? (yuan_shi.dt ?? yuan_shi.duration ?? 0) / 1000 : yuan_shi.interval ?? 0) }
  return lai_yuan == 'tx'
    ? { ...tong_yong, source: lai_yuan, meta: { ...yuan_shu_ju, strMediaMid: yuan_shi.file?.media_mid ?? yuan_shi.mid!, id: yuan_shi.id, albumMid: zhuan_ji?.mid } }
    : { ...tong_yong, source: lai_yuan, meta: yuan_shu_ju }
}
const ge_qu_lie_biao = (yuan_shi: RawSong[], lai_yuan: ArtistSource) => wei_yi(yuan_shi.filter(xiang => lai_yuan == 'wy' ? xiang.id > 0 : !!xiang.mid).map(xiang => zhuan_ge_qu(xiang, lai_yuan)))
export const artistUrl = (ge_shou: Artist) => ge_shou.source == 'wy' ? `https://music.163.com/artist?id=${encodeURIComponent(ge_shou.id)}` : `https://y.qq.com/n/ryqq/singer/${encodeURIComponent(ge_shou.id)}`
export const albumUrl = (zhuan_ji: ArtistAlbum) => zhuan_ji.source == 'wy' ? `https://music.163.com/album?id=${encodeURIComponent(zhuan_ji.id)}` : `https://y.qq.com/n/ryqq/albumDetail/${encodeURIComponent(zhuan_ji.id)}`

export const getArtistIdentity = async(ge_shou: Artist): Promise<Artist> => {
  if (ge_shou.source == 'tx') return ge_shou
  const yi_huan_cun = shen_fen_ji_he.get(`${ge_shou.source}_${ge_shou.id}`)
  if (yi_huan_cun && yi_huan_cun.expires > Date.now()) return yi_huan_cun.artist
  const zheng_wen = await qing_qiu<{ code: number, data?: { artist?: { id: number, name: string, avatar?: string, cover?: string } } }>(`https://music.163.com/api/artist/head/info/get?id=${encodeURIComponent(ge_shou.id)}`, 'wy')
  const yuan_shi = zheng_wen.data?.artist
  if (zheng_wen.code != 200 || !yuan_shi?.id) throw new Error('歌手头像获取失败')
  const an_quan = (di_zhi?: string) => di_zhi?.replace(/^http:/, 'https:')
  const zhi: Artist = { ...ge_shou, name: yuan_shi.name, avatar: an_quan(yuan_shi.avatar) ?? ge_shou.avatar, cover: an_quan(yuan_shi.cover) ?? ge_shou.cover }
  shen_fen_ji_he.set(`${ge_shou.source}_${ge_shou.id}`, { artist: zhi, expires: Date.now() + 300000 })
  return zhi
}

export const getTrackArtists = async(ge_qu: LX.Music.MusicInfo): Promise<Artist[]> => {
  const lai_yuan = ge_qu.source == 'tx' ? 'tx' : 'wy'
  let mu_biao: LX.Music.MusicInfoOnline
  try { mu_biao = await resolveOfficialTrack(ge_qu, lai_yuan) } catch (cuo_wu) {
    if (ge_qu.source == 'wy' || ge_qu.source == 'tx') throw cuo_wu
    mu_biao = await resolveOfficialTrack(ge_qu, 'tx')
  }
  let yuan_shi: RawArtist[] | undefined
  if (mu_biao.source == 'wy') {
    const xiang_qing = await (getWyMusicInfo(mu_biao.meta.songId).promise as unknown as Promise<RawSong>)
    yuan_shi = xiang_qing?.ar ?? xiang_qing?.artists
  } else {
    const xiang_qing_2 = await qq_qing_qiu<{ track_info?: RawSong }>('music.pf_song_detail_svr', 'get_song_detail_yqq', { song_type: 0, song_mid: String(mu_biao.meta.songId) })
    yuan_shi = xiang_qing_2.track_info?.singer
  }
  const jie_guo = wei_yi((yuan_shi ?? []).map(xiang => zhuan_ge_shou(xiang, mu_biao.source as ArtistSource)).filter(xiang => xiang.id && xiang.id != '0' && xiang.name))
  if (!jie_guo.length) throw new Error('暂未获取到这首歌的歌手资料，请重试')
  return jie_guo
}

/** Resolve the track's actual official album before opening its existing album page. */
export const getTrackAlbum = async(ge_qu: LX.Music.MusicInfo): Promise<ArtistAlbum> => {
  let mu_biao: LX.Music.MusicInfoOnline
  try { mu_biao = await resolveOfficialTrack(ge_qu, ge_qu.source == 'tx' ? 'tx' : 'wy') } catch (cuo_wu) {
    if (ge_qu.source == 'wy' || ge_qu.source == 'tx') throw cuo_wu
    mu_biao = await resolveOfficialTrack(ge_qu, 'tx')
  }
  if (mu_biao.source == 'wy') {
    const xiang_qing = await (getWyMusicInfo(mu_biao.meta.songId).promise as unknown as Promise<RawSong>)
    const zhuan_ji = xiang_qing?.al ?? xiang_qing?.album
    if (!zhuan_ji?.id || !zhuan_ji.name) throw new Error('未获取到这首歌曲的专辑')
    return { source: 'wy', id: String(zhuan_ji.id), name: zhuan_ji.name, cover: zhuan_ji.picUrl }
  }
  const xiang_qing_2 = await qq_qing_qiu<{ track_info?: RawSong }>('music.pf_song_detail_svr', 'get_song_detail_yqq', { song_type: 0, song_mid: String(mu_biao.meta.songId) })
  const zhuan_ji_2 = xiang_qing_2.track_info?.album
  if (!zhuan_ji_2?.mid || !zhuan_ji_2.name) throw new Error('未获取到这首歌曲的专辑')
  return { source: 'tx', id: zhuan_ji_2.mid, name: zhuan_ji_2.name, cover: qq_image(zhuan_ji_2.mid) }
}
const gui_fan_hua_ge_shou_cha_xun = normalizeSearchText
const pi_pei_ge_shou = (guan_jian_ci: string, jie_guo_lie_biao: ArtistSearchResult[]): ArtistSearchResult | null => {
  const cha_xun = gui_fan_hua_ge_shou_cha_xun(guan_jian_ci)
  if (!cha_xun) return null
  const ping_fen = ({ artist: ge_shou, aliases: bie_ming_lie_biao }: ArtistSearchResult) => {
    const ming_cheng = gui_fan_hua_ge_shou_cha_xun(ge_shou.name)
    const bie_ming_ming_cheng_lie_biao = bie_ming_lie_biao.map(gui_fan_hua_ge_shou_cha_xun)
    if (ming_cheng == cha_xun) return 3
    if (bie_ming_ming_cheng_lie_biao.includes(cha_xun)) return 2
    if (ming_cheng.includes(cha_xun)) return 1
    return bie_ming_ming_cheng_lie_biao.some(bie_ming => bie_ming.includes(cha_xun)) ? 1 : 0
  }
  return jie_guo_lie_biao.map((xiang, suo_yin) => ({ item: xiang, index: suo_yin, score: ping_fen(xiang) }))
    .filter(xiang => xiang.score > 0)
    .sort((qian_xiang, hou_xiang) => hou_xiang.score - qian_xiang.score || (hou_xiang.item.songCount ?? 0) - (qian_xiang.item.songCount ?? 0) || qian_xiang.index - hou_xiang.index)[0]?.item ?? null
}
const zhuan_ge_shou_sou_suo_jie_guo = (yuan_shi: RawArtist, lai_yuan: ArtistSource): ArtistSearchResult => {
  const mei_ti_biao_shi = yuan_shi.mid ?? yuan_shi.singer_mid ?? yuan_shi.singerMID
  const ge_shou = lai_yuan == 'tx'
    ? { source: lai_yuan, id: mei_ti_biao_shi ?? '', name: yuan_shi.name ?? yuan_shi.singer_name ?? yuan_shi.singerName ?? '', avatar: (yuan_shi.pic ?? yuan_shi.singer_pic ?? yuan_shi.singerPic)?.replace(/^http:/, 'https:') ?? (mei_ti_biao_shi ? qq_image(mei_ti_biao_shi, true) : undefined), cover: mei_ti_biao_shi ? qq_image(mei_ti_biao_shi, true) : undefined }
    : zhuan_ge_shou(yuan_shi, lai_yuan)
  return { artist: ge_shou, aliases: yuan_shi.alias ?? yuan_shi.alia ?? (yuan_shi.singer_trans ? [yuan_shi.singer_trans] : []), songCount: yuan_shi.musicSize ?? yuan_shi.song_num ?? yuan_shi.songNum, albumCount: yuan_shi.albumSize ?? yuan_shi.album_num ?? yuan_shi.albumNum }
}
const sou_suo_wy_ge_shou = async(guan_jian_ci: string): Promise<ArtistSearchResult | null> => {
  const zheng_wen = await qing_qiu<{ code: number, result?: { artists?: RawArtist[] } }>(`https://music.163.com/api/search/get/web?s=${encodeURIComponent(guan_jian_ci)}&type=100&limit=10&offset=0`, 'wy')
  if (zheng_wen.code != 200 || !Array.isArray(zheng_wen.result?.artists)) return null
  return pi_pei_ge_shou(guan_jian_ci, zheng_wen.result.artists.map(xiang => zhuan_ge_shou_sou_suo_jie_guo(xiang, 'wy')))
}
const sou_suo_qq_ge_shou = async(guan_jian_ci: string): Promise<ArtistSearchResult | null> => {
  let sou_suo_biao_shi_biao_shi = ''
  for (let suo_yin = 0; suo_yin < 32; suo_yin++) sou_suo_biao_shi_biao_shi += Math.floor(Math.random() * 16).toString(16)
  sou_suo_biao_shi_biao_shi = sou_suo_biao_shi_biao_shi.toUpperCase() + String(Math.floor(Math.random() * 100000)).padStart(5, '0')
  const xiang_ying = await signRequest({
    comm: { _channelid: '0', _os_version: '6.2.9200-2', ct: '19', cv: '2151', guid: '1F70E520B2EAA7D25E11760783C53CA9', patch: '118', psrf_access_token_expiresAt: 0, psrf_qqaccess_token: '', psrf_qqopenid: '', psrf_qqunionid: '', tmeAppID: 'qqmusic', tmeLoginType: 0, uin: '0', wid: '7223299733393904640' },
    'music.search.SearchCgiService': {
      module: 'music.search.SearchCgiService',
      method: 'DoSearchForQQMusicDesktop',
      param: { grp: 1, num_per_page: 10, page_num: 1, query: guan_jian_ci, remoteplace: 'txt.newclient.top', search_type: 1, searchid: sou_suo_biao_shi_biao_shi },
    },
  })
  const zheng_wen = xiang_ying.body as { code?: number, 'music.search.SearchCgiService'?: { code?: number, data?: { body?: { singer?: { list?: RawArtist[] } } } } }
  const jie_guo = zheng_wen?.['music.search.SearchCgiService']
  if (zheng_wen?.code != 0 || jie_guo?.code != 0 || !Array.isArray(jie_guo.data?.body?.singer?.list)) return null
  return pi_pei_ge_shou(guan_jian_ci, jie_guo.data.body.singer.list.map(xiang => zhuan_ge_shou_sou_suo_jie_guo(xiang, 'tx')))
}
export const searchArtist = async(guan_jian_ci: string, shou_xuan_lai_yuan: LX.OnlineSource | 'all'): Promise<ArtistSearchResult | null> => {
  const cha_xun = guan_jian_ci.trim()
  if (!cha_xun) return null
  if (shou_xuan_lai_yuan == 'tx') return await sou_suo_qq_ge_shou(cha_xun).catch(() => null)
  const jie_guo = await sou_suo_wy_ge_shou(cha_xun).catch(() => null)
  if (jie_guo != null || shou_xuan_lai_yuan == 'wy') return jie_guo
  return await sou_suo_qq_ge_shou(cha_xun).catch(() => null)
}
export const getArtistSongs = async(ge_shou: Artist, pian_yi = 0, shang_xian = 30): Promise<MusicPage> => {
  if (ge_shou.source == 'wy') {
    const zheng_wen = await qing_qiu<WyArtistResponse>(`https://music.163.com/api/artist/${encodeURIComponent(ge_shou.id)}`, 'wy')
    if (zheng_wen.code != 200 || !Array.isArray(zheng_wen.hotSongs)) throw new Error('网易云歌手歌曲获取失败，请重试')
    return { list: ge_qu_lie_biao(zheng_wen.hotSongs, 'wy'), more: false }
  }
  const zheng_wen_2 = await qq_qing_qiu<QqSongsResponse>('musichall.song_list_server', 'GetSingerSongList', { singerMid: ge_shou.id, begin: pian_yi, num: shang_xian, order: 1 })
  if (!Array.isArray(zheng_wen_2.songList)) throw new Error('QQ音乐歌手歌曲资料不完整')
  return { list: ge_qu_lie_biao(zheng_wen_2.songList.map(xiang => xiang.songInfo), 'tx'), nextOffset: pian_yi + zheng_wen_2.songList.length, more: zheng_wen_2.songList.length > 0 && pian_yi + zheng_wen_2.songList.length < (zheng_wen_2.totalNum ?? pian_yi + zheng_wen_2.songList.length + (zheng_wen_2.songList.length == shang_xian ? 1 : 0)), total: zheng_wen_2.totalNum }
}
export const getArtistProfile = async(ge_shou: Artist): Promise<ArtistProfile> => {
  if (ge_shou.source == 'tx') {
    const ye_ma = await getArtistSongs(ge_shou, 0, 50)
    return { artist: ge_shou, description: '', songCount: ye_ma.total, songs: { ...ye_ma, more: false } }
  }
  const zheng_wen = await qing_qiu<WyArtistResponse>(`https://music.163.com/api/artist/${encodeURIComponent(ge_shou.id)}`, 'wy')
  if (zheng_wen.code != 200 || !zheng_wen.artist?.id || !Array.isArray(zheng_wen.hotSongs)) throw new Error('网易云歌手资料获取失败，请重试')
  return { artist: zhuan_ge_shou(zheng_wen.artist, 'wy'), description: zheng_wen.artist.briefDesc ?? '', songCount: zheng_wen.artist.musicSize, albumCount: zheng_wen.artist.albumSize, songs: { list: ge_qu_lie_biao(zheng_wen.hotSongs.slice(0, 50), 'wy'), more: false } }
}
export const getArtistAllSongs = async(ge_shou: Artist, pian_yi = 0, shang_xian = 100): Promise<MusicPage> => {
  if (ge_shou.source == 'tx') return getArtistSongs(ge_shou, pian_yi, shang_xian)
  const zheng_wen = await qing_qiu<{ code: number, songs?: RawSong[], more?: boolean, total?: number }>(`https://music.163.com/api/v1/artist/songs?id=${encodeURIComponent(ge_shou.id)}&order=hot&offset=${pian_yi}&limit=${shang_xian}`, 'wy')
  if (zheng_wen.code != 200 || !Array.isArray(zheng_wen.songs)) throw new Error('网易云全部歌曲获取失败，请重试')
  return { list: ge_qu_lie_biao(zheng_wen.songs, 'wy'), more: zheng_wen.songs.length > 0 && zheng_wen.more === true, total: zheng_wen.total, nextOffset: pian_yi + zheng_wen.songs.length }
}
export const getArtistBiography = async(ge_shou: Artist): Promise<ArtistBiography> => {
  if (ge_shou.source == 'tx') return { summary: '', sections: [] }
  const zheng_wen = await qing_qiu<{ code: number, briefDesc?: string, introduction?: Array<{ ti: string, txt: string }> }>(`https://music.163.com/api/artist/introduction?id=${encodeURIComponent(ge_shou.id)}`, 'wy')
  if (zheng_wen.code != 200) throw new Error('歌手简介获取失败，请重试')
  return { summary: zheng_wen.briefDesc ?? '', sections: (zheng_wen.introduction ?? []).map(xiang => ({ title: xiang.ti, text: xiang.txt })) }
}
export const getArtistAlbums = async(ge_shou: Artist, pian_yi = 0, shang_xian = 20): Promise<AlbumPage> => {
  if (ge_shou.source == 'wy') {
    const zheng_wen = await qing_qiu<WyAlbumsResponse>(`https://music.163.com/api/artist/albums/${encodeURIComponent(ge_shou.id)}?offset=${pian_yi}&limit=${shang_xian}`, 'wy')
    if (zheng_wen.code != 200 || !Array.isArray(zheng_wen.hotAlbums)) throw new Error('网易云歌手专辑获取失败，请重试')
    return { list: wei_yi(zheng_wen.hotAlbums.map(xiang => ({ source: 'wy' as const, id: String(xiang.id), name: xiang.name, cover: xiang.picUrl, published: ri_qi(xiang.publishTime), count: xiang.size }))), nextOffset: pian_yi + zheng_wen.hotAlbums.length, more: zheng_wen.hotAlbums.length > 0 && zheng_wen.more === true }
  }
  const zheng_wen_2 = await qq_qing_qiu<QqAlbumsResponse>('music.musichallAlbum.AlbumListServer', 'GetAlbumList', { singerMid: ge_shou.id, begin: pian_yi, num: shang_xian, order: 0 })
  if (!Array.isArray(zheng_wen_2.albumList)) throw new Error('QQ音乐歌手专辑资料不完整')
  return { list: wei_yi(zheng_wen_2.albumList.map(xiang => ({ source: 'tx' as const, id: xiang.albumMid, name: xiang.albumName, cover: qq_image(xiang.albumMid), published: xiang.publishDate, count: xiang.totalNum && xiang.totalNum > 0 ? xiang.totalNum : undefined }))), nextOffset: pian_yi + zheng_wen_2.albumList.length, more: zheng_wen_2.albumList.length > 0 && pian_yi + zheng_wen_2.albumList.length < (zheng_wen_2.total ?? pian_yi + zheng_wen_2.albumList.length + (zheng_wen_2.albumList.length == shang_xian ? 1 : 0)) }
}
export const getAlbumSongs = async(zhuan_ji: ArtistAlbum, pian_yi = 0, shang_xian = 50): Promise<MusicPage> => {
  if (zhuan_ji.source == 'wy') {
    const zheng_wen = await qing_qiu<WyAlbumResponse>(`https://music.163.com/api/album/${encodeURIComponent(zhuan_ji.id)}`, 'wy')
    const lie_biao = zheng_wen.songs ?? zheng_wen.album?.songs
    if (zheng_wen.code != 200 || !Array.isArray(lie_biao)) throw new Error('网易云专辑歌曲获取失败，请重试')
    return { list: ge_qu_lie_biao(lie_biao, 'wy'), more: false, total: lie_biao.length }
  }
  const zheng_wen_2 = await qq_qing_qiu<QqSongsResponse>('music.musichallAlbum.AlbumSongList', 'GetAlbumSongList', { albumMid: zhuan_ji.id, albumID: 0, begin: pian_yi, num: shang_xian, order: 2 })
  if (!Array.isArray(zheng_wen_2.songList)) throw new Error('QQ音乐专辑歌曲资料不完整')
  return { list: ge_qu_lie_biao(zheng_wen_2.songList.map(xiang => xiang.songInfo), 'tx'), nextOffset: pian_yi + zheng_wen_2.songList.length, more: zheng_wen_2.songList.length > 0 && pian_yi + zheng_wen_2.songList.length < (zheng_wen_2.totalNum ?? pian_yi + zheng_wen_2.songList.length + (zheng_wen_2.songList.length == shang_xian ? 1 : 0)), total: zheng_wen_2.totalNum }
}

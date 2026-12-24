import { httpFetch } from '@/utils/request'
import getWyMusicInfo from '@/utils/musicSdk/wy/musicInfo'
import { getOtherSource } from '@/core/music/utils'

export interface OfficialSongInfo { source: '网易云音乐' | 'QQ音乐', name: string, artist: string, album: string, duration: string, published?: string, company?: string, language?: string, url: string }
interface WySong { id: number, name: string, ar: Array<{ name: string }>, al: { id: number, name: string }, dt: number }
interface WyAlbum { code: number, album: { publishTime: number, company?: string } }
interface QqDetail { code: number, req?: { code: number, data?: { track_info?: { title: string, mid: string, singer: Array<{ name: string }>, album: { name: string }, interval: number, time_public?: string, language?: string } } } }
const shi_chang = (miao_shu: number) => `${Math.floor(miao_shu / 60).toString().padStart(2, '0')}:${Math.floor(miao_shu % 60).toString().padStart(2, '0')}`
export const resolveOfficialTrack = async(ge_qu: LX.Music.MusicInfo, lai_yuan: 'wy' | 'tx'): Promise<LX.Music.MusicInfoOnline> => {
  if (ge_qu.source == lai_yuan) return ge_qu
  const pi_pei = (await getOtherSource(ge_qu)).find(xiang => xiang.source == lai_yuan)
  if (!pi_pei) throw new Error(`未在${lai_yuan == 'wy' ? '网易云音乐' : 'QQ音乐'}匹配到该歌曲`)
  return pi_pei
}
export const getOfficialSongInfo = async(ge_qu: LX.Music.MusicInfo): Promise<OfficialSongInfo> => {
  let mu_biao = ge_qu
  if (mu_biao.source != 'wy' && mu_biao.source != 'tx') {
    const pi_pei_lie_biao = await getOtherSource(ge_qu)
    const guan_fang = pi_pei_lie_biao.find(xiang => xiang.source == 'wy' || xiang.source == 'tx')
    if (!guan_fang) throw new Error('未在网易云或QQ音乐匹配到该歌曲')
    mu_biao = guan_fang
  }
  if (mu_biao.source == 'wy') {
    const xiang = await (getWyMusicInfo(mu_biao.meta.songId).promise as unknown as Promise<WySong>)
    if (!xiang?.id || !Array.isArray(xiang.ar) || !xiang.al) throw new Error('网易云歌曲资料不完整')
    const jie_guo: OfficialSongInfo = {
      source: '网易云音乐',
      name: xiang.name,
      artist: xiang.ar.map((ge_shou: { name: string }) => ge_shou.name).join('、'),
      album: xiang.al.name,
      duration: shi_chang(xiang.dt / 1000),
      url: `https://music.163.com/song?id=${xiang.id}`,
    }
    try {
      const xiang_ying = await httpFetch(`https://music.163.com/api/album/${xiang.al.id}`, { headers: { Referer: 'https://music.163.com/' } }).promise
      const zheng_wen = xiang_ying.body as unknown as WyAlbum
      if (zheng_wen.code == 200) {
        const zhuan_ji = zheng_wen.album
        if (zhuan_ji.publishTime > 0) {
          const ri_qi = new Date(zhuan_ji.publishTime)
          jie_guo.published = `${ri_qi.getFullYear()}-${String(ri_qi.getMonth() + 1).padStart(2, '0')}-${String(ri_qi.getDate()).padStart(2, '0')}`
        }
        jie_guo.company = zhuan_ji.company ?? undefined
      }
    } catch {}
    return jie_guo
  }
  const shu_ju = { comm: { ct: 24, cv: 0 }, req: { module: 'music.pf_song_detail_svr', method: 'get_song_detail_yqq', param: { song_type: 0, song_mid: String(mu_biao.meta.songId) } } }
  const xiang_ying_2 = await httpFetch(`https://u.y.qq.com/cgi-bin/musicu.fcg?data=${encodeURIComponent(JSON.stringify(shu_ju))}`, { headers: { Referer: 'https://y.qq.com/' } }).promise
  const zheng_wen_2 = xiang_ying_2.body as unknown as QqDetail
  if (zheng_wen_2.code != 0 || zheng_wen_2.req?.code != 0 || !zheng_wen_2.req?.data?.track_info) throw new Error('QQ音乐歌曲资料获取失败')
  const xiang_2 = zheng_wen_2.req.data.track_info
  return {
    source: 'QQ音乐',
    name: xiang_2.title,
    artist: xiang_2.singer.map((ge_shou: { name: string }) => ge_shou.name).join('、'),
    album: xiang_2.album.name,
    duration: shi_chang(xiang_2.interval),
    published: xiang_2.time_public ?? undefined,
    language: xiang_2.language ?? undefined,
    url: `https://y.qq.com/n/ryqq/songDetail/${xiang_2.mid}`,
  }
}

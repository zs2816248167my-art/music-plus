import { httpFetch } from '../../request'
import { formatPlayTime, sizeFormate } from '../../index'
import { formatSingerName } from '../utils'

const zhuan_huan_tx_ge_qu_lie_biao = (yuan_shi_lie_biao) => {
  if (!Array.isArray(yuan_shi_lie_biao)) return []
  const jie_guo = []
  for (const tiao_mu of yuan_shi_lie_biao) {
    const wen_jian = tiao_mu?.file ?? {}
    const ge_ming = tiao_mu?.title ?? tiao_mu?.name ?? ''
    const ge_shou = formatSingerName(tiao_mu?.singer, 'name')
    if (!ge_ming || !ge_shou || (!tiao_mu?.mid && !tiao_mu?.id)) continue
    const types = []
    const _types = {}
    if (wen_jian.size_128mp3) {
      const size = sizeFormate(wen_jian.size_128mp3)
      types.push({ type: '128k', size })
      _types['128k'] = { size }
    }
    if (wen_jian.size_320mp3) {
      const size = sizeFormate(wen_jian.size_320mp3)
      types.push({ type: '320k', size })
      _types['320k'] = { size }
    }
    if (wen_jian.size_flac) {
      const size = sizeFormate(wen_jian.size_flac)
      types.push({ type: 'flac', size })
      _types.flac = { size }
    }
    if (wen_jian.size_hires) {
      const size = sizeFormate(wen_jian.size_hires)
      types.push({ type: 'flac24bit', size })
      _types.flac24bit = { size }
    }
    if (!types.length) {
      types.push({ type: '128k', size: null })
      _types['128k'] = { size: null }
    }
    const zhuan_ji_id = tiao_mu?.album?.mid ?? ''
    const zhuan_ji_ming = tiao_mu?.album?.name ?? ''
    jie_guo.push({
      singer: ge_shou,
      name: ge_ming,
      albumName: zhuan_ji_ming,
      albumId: zhuan_ji_id,
      source: 'tx',
      interval: tiao_mu?.interval ? formatPlayTime(tiao_mu.interval) : null,
      songId: tiao_mu.id,
      albumMid: zhuan_ji_id,
      strMediaMid: wen_jian.media_mid ?? tiao_mu.mid ?? String(tiao_mu.id),
      songmid: tiao_mu.mid ?? String(tiao_mu.id),
      img: zhuan_ji_id && zhuan_ji_id !== '空'
        ? `https://y.gtimg.cn/music/photo_new/T002R500x500M000${zhuan_ji_id}.jpg`
        : '',
      lrc: null,
      types,
      _types,
      typeUrl: {},
    })
  }
  return jie_guo
}

const qing_qiu_musicu = async(zai_he) => {
  const qing_qiu = httpFetch('https://u.y.qq.com/cgi-bin/musicu.fcg', {
    method: 'post',
    timeout: 6000,
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
      Referer: 'https://y.qq.com/',
      'Content-Type': 'application/json',
    },
    body: zai_he,
  })
  const { statusCode, body } = await qing_qiu.promise
  if (statusCode !== 200 || !body) return null
  return body
}

const jie_xi_tx_shu_zi_id = async(shu_ru) => {
  if (typeof shu_ru === 'number' && Number.isSafeInteger(shu_ru) && shu_ru > 0) return shu_ru
  if (typeof shu_ru === 'string' && /^\d+$/.test(shu_ru.trim())) return Number(shu_ru.trim())
  if (shu_ru && typeof shu_ru === 'object') {
    const hou_xuan_id = shu_ru.songId ?? shu_ru.id
    if (typeof hou_xuan_id === 'number' && Number.isSafeInteger(hou_xuan_id) && hou_xuan_id > 0) return hou_xuan_id
    if (typeof hou_xuan_id === 'string' && /^\d+$/.test(hou_xuan_id.trim())) return Number(hou_xuan_id.trim())
    const cha_xun = `${shu_ru.name ?? ''} ${shu_ru.singer ?? ''}`.trim()
    if (!cha_xun) return null
    const sou_suo = await qing_qiu_musicu({
      comm: { ct: 19, cv: 1859, uin: '0' },
      req: {
        module: 'music.search.SearchCgiService',
        method: 'DoSearchForQQMusicDesktop',
        param: { grp: 1, num_per_page: 3, page_num: 1, query: cha_xun, search_type: 0 },
      },
    })
    const shou_xiang = sou_suo?.req?.data?.body?.song?.list?.[0]
    const pi_pei_id = Number(shou_xiang?.id ?? 0)
    return Number.isSafeInteger(pi_pei_id) && pi_pei_id > 0 ? pi_pei_id : null
  }
  return null
}

export default {
  async getSimilarSongs(zhong_zi_can_shu, shang_xian = 15) {
    const shu_zi_id = await jie_xi_tx_shu_zi_id(zhong_zi_can_shu)
    if (!shu_zi_id) return { source: 'tx', list: [] }
    const xiang_ying = await qing_qiu_musicu({
      comm: { ct: 24, cv: 0 },
      simiSongs: {
        module: 'rcmusic.similarSongRadioServer',
        method: 'get_simsongs',
        param: { songid: shu_zi_id },
      },
    })
    const lie_biao = xiang_ying?.simiSongs?.code === 0 ? xiang_ying?.simiSongs?.data?.songInfoList : []
    return {
      source: 'tx',
      list: zhuan_huan_tx_ge_qu_lie_biao(lie_biao).slice(0, shang_xian),
    }
  },
}

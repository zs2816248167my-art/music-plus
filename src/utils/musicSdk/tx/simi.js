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
    const lei_xing_zu = []
    const nei_bu_lei_xing_zu = {}
    if (wen_jian.size_128mp3) {
      const da_xiao_4 = sizeFormate(wen_jian.size_128mp3)
      lei_xing_zu.push({ type: '128k', size: da_xiao_4 })
      nei_bu_lei_xing_zu['128k'] = { size: da_xiao_4 }
    }
    if (wen_jian.size_320mp3) {
      const da_xiao_3 = sizeFormate(wen_jian.size_320mp3)
      lei_xing_zu.push({ type: '320k', size: da_xiao_3 })
      nei_bu_lei_xing_zu['320k'] = { size: da_xiao_3 }
    }
    if (wen_jian.size_flac) {
      const da_xiao_2 = sizeFormate(wen_jian.size_flac)
      lei_xing_zu.push({ type: 'flac', size: da_xiao_2 })
      nei_bu_lei_xing_zu.flac = { size: da_xiao_2 }
    }
    if (wen_jian.size_hires) {
      const da_xiao = sizeFormate(wen_jian.size_hires)
      lei_xing_zu.push({ type: 'flac24bit', size: da_xiao })
      nei_bu_lei_xing_zu.flac24bit = { size: da_xiao }
    }
    if (!lei_xing_zu.length) {
      lei_xing_zu.push({ type: '128k', size: null })
      nei_bu_lei_xing_zu['128k'] = { size: null }
    }
    const zhuan_ji_biao_shi = tiao_mu?.album?.mid ?? ''
    const zhuan_ji_ming = tiao_mu?.album?.name ?? ''
    jie_guo.push({
      singer: ge_shou,
      name: ge_ming,
      albumName: zhuan_ji_ming,
      albumId: zhuan_ji_biao_shi,
      source: 'tx',
      interval: tiao_mu?.interval ? formatPlayTime(tiao_mu.interval) : null,
      songId: tiao_mu.id,
      albumMid: zhuan_ji_biao_shi,
      strMediaMid: wen_jian.media_mid ?? tiao_mu.mid ?? String(tiao_mu.id),
      songmid: tiao_mu.mid ?? String(tiao_mu.id),
      img: zhuan_ji_biao_shi && zhuan_ji_biao_shi !== '空'
        ? `https://y.gtimg.cn/music/photo_new/T002R500x500M000${zhuan_ji_biao_shi}.jpg`
        : '',
      lrc: null,
      types: lei_xing_zu,
      _types: nei_bu_lei_xing_zu,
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
  const { statusCode: zhuang_tai_dai_ma, body: zheng_wen } = await qing_qiu.promise
  if (zhuang_tai_dai_ma !== 200 || !zheng_wen) return null
  return zheng_wen
}

const jie_xi_bian_liang_tx_shu_zi_biao_shi = async(shu_ru) => {
  if (typeof shu_ru === 'number' && Number.isSafeInteger(shu_ru) && shu_ru > 0) return shu_ru
  if (typeof shu_ru === 'string' && /^\d+$/.test(shu_ru.trim())) return Number(shu_ru.trim())
  if (shu_ru && typeof shu_ru === 'object') {
    const hou_xuan_biao_shi = shu_ru.songId ?? shu_ru.id
    if (typeof hou_xuan_biao_shi === 'number' && Number.isSafeInteger(hou_xuan_biao_shi) && hou_xuan_biao_shi > 0) return hou_xuan_biao_shi
    if (typeof hou_xuan_biao_shi === 'string' && /^\d+$/.test(hou_xuan_biao_shi.trim())) return Number(hou_xuan_biao_shi.trim())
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
    const pi_pei_biao_shi = Number(shou_xiang?.id ?? 0)
    return Number.isSafeInteger(pi_pei_biao_shi) && pi_pei_biao_shi > 0 ? pi_pei_biao_shi : null
  }
  return null
}

export default {
  async getSimilarSongs(zhong_zi_can_shu, shang_xian = 15) {
    const shu_zi_biao_shi = await jie_xi_bian_liang_tx_shu_zi_biao_shi(zhong_zi_can_shu)
    if (!shu_zi_biao_shi) return { source: 'tx', list: [] }
    const xiang_ying = await qing_qiu_musicu({
      comm: { ct: 24, cv: 0 },
      simiSongs: {
        module: 'rcmusic.similarSongRadioServer',
        method: 'get_simsongs',
        param: { songid: shu_zi_biao_shi },
      },
    })
    const lie_biao = xiang_ying?.simiSongs?.code === 0 ? xiang_ying?.simiSongs?.data?.songInfoList : []
    return {
      source: 'tx',
      list: zhuan_huan_tx_ge_qu_lie_biao(lie_biao).slice(0, shang_xian),
    }
  },
}

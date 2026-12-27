import { httpFetch } from '../../request'
import { weapi } from './utils/crypto'
import { formatPlayTime, sizeFormate, formatPlayCount } from '../../index'

const zheng_li_ge_shou = (ge_shou_lie_biao) => {
  if (!Array.isArray(ge_shou_lie_biao)) return ''
  return ge_shou_lie_biao.map(ge_shou => ge_shou?.name).filter(Boolean).join('、')
}

const zhuan_huan_yin_zhi = (tiao_mu) => {
  const lei_xing_zu_2 = []
  const nei_bu_lei_xing_zu_2 = {}
  const tian_jia_yin_zhi = (lei_xing, da_xiao) => {
    const ge_shi_da_xiao = da_xiao ? sizeFormate(da_xiao) : null
    lei_xing_zu_2.push({ type: lei_xing, size: ge_shi_da_xiao })
    nei_bu_lei_xing_zu_2[lei_xing] = { size: ge_shi_da_xiao }
  }
  if (tiao_mu.lMusic || tiao_mu.bMusic) tian_jia_yin_zhi('128k', tiao_mu.lMusic?.size ?? tiao_mu.bMusic?.size)
  if (tiao_mu.hMusic) tian_jia_yin_zhi('320k', tiao_mu.hMusic.size)
  if (tiao_mu.sqMusic) tian_jia_yin_zhi('flac', tiao_mu.sqMusic.size)
  if (!lei_xing_zu_2.length) tian_jia_yin_zhi('128k', null)
  return { types: lei_xing_zu_2, _types: nei_bu_lei_xing_zu_2 }
}

const zhuan_huan_ge_qu_lie_biao = (yuan_shi_lie_biao) => {
  if (!Array.isArray(yuan_shi_lie_biao)) return []
  return yuan_shi_lie_biao.flatMap(tiao_mu => {
    const ge_qu_biao_shi_3 = tiao_mu?.id
    const ge_ming = tiao_mu?.name
    const ge_shou = zheng_li_ge_shou(tiao_mu?.artists ?? tiao_mu?.ar)
    if (!ge_qu_biao_shi_3 || !ge_ming || !ge_shou) return []
    const zhuan_ji = tiao_mu.album ?? tiao_mu.al ?? {}
    const shi_chang_hao_miao = Number(tiao_mu.duration ?? tiao_mu.dt ?? 0)
    const { types: lei_xing_zu, _types: nei_bu_lei_xing_zu } = zhuan_huan_yin_zhi(tiao_mu)
    return [{
      singer: ge_shou,
      name: ge_ming,
      albumName: zhuan_ji.name ?? '',
      albumId: zhuan_ji.id,
      source: 'wy',
      interval: shi_chang_hao_miao > 0 ? formatPlayTime(shi_chang_hao_miao / 1000) : null,
      songmid: ge_qu_biao_shi_3,
      img: zhuan_ji.picUrl ?? '',
      lrc: null,
      types: lei_xing_zu,
      _types: nei_bu_lei_xing_zu,
      typeUrl: {},
    }]
  })
}

const zhuan_huan_ge_dan_lie_biao = (yuan_shi_lie_biao) => {
  if (!Array.isArray(yuan_shi_lie_biao)) return []
  return yuan_shi_lie_biao.flatMap(tiao_mu => {
    if (!tiao_mu?.id || !tiao_mu?.name) return []
    const bo_fang_shu = Number(tiao_mu.playCount ?? 0)
    const biao_qian = Array.isArray(tiao_mu.tags) ? tiao_mu.tags.map(zhi => String(zhi).trim()).filter(Boolean) : []
    return [{
      id: String(tiao_mu.id),
      source: 'wy',
      name: String(tiao_mu.name),
      author: tiao_mu.creator?.nickname ?? '',
      desc: tiao_mu.description ?? '',
      img: tiao_mu.coverImgUrl ?? '',
      play_count: Number.isFinite(bo_fang_shu) ? formatPlayCount(bo_fang_shu) : undefined,
      playCount: Number.isFinite(bo_fang_shu) ? bo_fang_shu : undefined,
      total: Number(tiao_mu.trackCount ?? 0) || undefined,
      tags: biao_qian,
    }]
  })
}

const fa_qi_weapi_qing_qiu = async(lu_jing, zai_he) => {
  const qing_qiu = httpFetch(`https://music.163.com${lu_jing}`, {
    method: 'post',
    timeout: 6000,
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
      Origin: 'https://music.163.com',
      Referer: 'https://music.163.com/',
    },
    form: weapi(zai_he),
  })
  const { statusCode: zhuang_tai_dai_ma, body: zheng_wen } = await qing_qiu.promise
  if (zhuang_tai_dai_ma !== 200 || !zheng_wen || zheng_wen.code !== 200) return null
  return zheng_wen
}

const ti_qu_shu_zi_biao_shi = (yuan_shi_biao_shi_3) => {
  const wen_ben = String(yuan_shi_biao_shi_3 ?? '').replace(/^wy_/, '').trim()
  if (!/^\d+$/.test(wen_ben)) return null
  const shu_zhi = Number(wen_ben)
  return Number.isSafeInteger(shu_zhi) && shu_zhi > 0 ? shu_zhi : null
}

export default {
  async getSimilarSongs(yuan_shi_biao_shi_2, shang_xian = 15) {
    const ge_qu_biao_shi_2 = ti_qu_shu_zi_biao_shi(yuan_shi_biao_shi_2)
    if (!ge_qu_biao_shi_2) return { source: 'wy', list: [] }
    const xiang_ying = await fa_qi_weapi_qing_qiu('/weapi/v1/discovery/simiSong', {
      songid: ge_qu_biao_shi_2,
      limit: Math.max(5, Math.min(30, shang_xian)),
      offset: 0,
    })
    return {
      source: 'wy',
      list: zhuan_huan_ge_qu_lie_biao(xiang_ying?.songs).slice(0, shang_xian),
    }
  },
  async getSimilarPlaylists(yuan_shi_biao_shi, shang_xian = 8) {
    const ge_qu_biao_shi = ti_qu_shu_zi_biao_shi(yuan_shi_biao_shi)
    if (!ge_qu_biao_shi) return { source: 'wy', list: [] }
    const xiang_ying = await fa_qi_weapi_qing_qiu('/weapi/discovery/simiPlaylist', {
      songid: ge_qu_biao_shi,
      limit: Math.max(3, Math.min(20, shang_xian)),
      offset: 0,
    })
    return {
      source: 'wy',
      list: zhuan_huan_ge_dan_lie_biao(xiang_ying?.playlists).slice(0, shang_xian),
    }
  },
}

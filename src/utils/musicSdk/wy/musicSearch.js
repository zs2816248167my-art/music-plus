import { httpFetch } from '../../request'
import { sizeFormate, formatPlayTime } from '../../index'
import { eapiRequest } from './utils/index'

const zheng_li_ge_shou = (ge_shou_lie_biao) => {
  if (!Array.isArray(ge_shou_lie_biao)) return ''
  const ming_cheng_zu = []
  ge_shou_lie_biao.forEach(ge_shou => {
    if (ge_shou?.name) ming_cheng_zu.push(ge_shou.name)
  })
  return ming_cheng_zu.join('、')
}

const zhuan_huan_ge_qu_tiao_mu = (ge_qu) => {
  if (!ge_qu) return null
  const yin_zhi_zu = []
  const yin_zhi_biao = {}
  let wen_jian_da_xiao
  const quan_xian = ge_qu.privilege || {}

  if (quan_xian.maxBrLevel == 'hires' || ge_qu.hr) {
    wen_jian_da_xiao = ge_qu.hr ? sizeFormate(ge_qu.hr.size) : null
    yin_zhi_zu.push({ type: 'flac24bit', size: wen_jian_da_xiao })
    yin_zhi_biao.flac24bit = { size: wen_jian_da_xiao }
  }
  switch (quan_xian.maxbr) {
    case 999000:
      wen_jian_da_xiao = ge_qu.sq ? sizeFormate(ge_qu.sq.size) : null
      yin_zhi_zu.push({ type: 'flac', size: wen_jian_da_xiao })
      yin_zhi_biao.flac = { size: wen_jian_da_xiao }
    case 320000:
      wen_jian_da_xiao = ge_qu.h ? sizeFormate(ge_qu.h.size) : null
      yin_zhi_zu.push({ type: '320k', size: wen_jian_da_xiao })
      yin_zhi_biao['320k'] = { size: wen_jian_da_xiao }
    case 192000:
    case 128000:
      wen_jian_da_xiao = ge_qu.l ? sizeFormate(ge_qu.l.size) : null
      yin_zhi_zu.push({ type: '128k', size: wen_jian_da_xiao })
      yin_zhi_biao['128k'] = { size: wen_jian_da_xiao }
  }
  if (!yin_zhi_zu.length) {
    if (ge_qu.sq) {
      wen_jian_da_xiao = sizeFormate(ge_qu.sq.size)
      yin_zhi_zu.push({ type: 'flac', size: wen_jian_da_xiao })
      yin_zhi_biao.flac = { size: wen_jian_da_xiao }
    }
    if (ge_qu.h) {
      wen_jian_da_xiao = sizeFormate(ge_qu.h.size)
      yin_zhi_zu.push({ type: '320k', size: wen_jian_da_xiao })
      yin_zhi_biao['320k'] = { size: wen_jian_da_xiao }
    }
    wen_jian_da_xiao = ge_qu.l ? sizeFormate(ge_qu.l.size) : null
    yin_zhi_zu.push({ type: '128k', size: wen_jian_da_xiao })
    yin_zhi_biao['128k'] = { size: wen_jian_da_xiao }
  }

  yin_zhi_zu.reverse()

  const zhuan_ji = ge_qu.al || ge_qu.album || {}
  const ge_shou_yuan = ge_qu.ar || ge_qu.artists || []
  const shi_chang_hao_miao = ge_qu.dt ?? ge_qu.duration ?? 0

  return {
    singer: zheng_li_ge_shou(ge_shou_yuan),
    name: ge_qu.name || '',
    albumName: zhuan_ji.name || '',
    albumId: zhuan_ji.id || '',
    source: 'wy',
    interval: formatPlayTime(shi_chang_hao_miao / 1000),
    songmid: ge_qu.id,
    img: zhuan_ji.picUrl || '',
    searchMetadata: { heat: ge_qu.pop, publishedAt: ge_qu.publishTime },
    lrc: null,
    types: yin_zhi_zu,
    _types: yin_zhi_biao,
    typeUrl: {},
  }
}

export default {
  limit: 30,
  total: 0,
  page: 0,
  allPage: 1,
  musicSearch(guan_jian_ci, ye_ma, mei_ye_shu) {
    const qing_qiu = eapiRequest('/api/search/song/list/page', {
      keyword: guan_jian_ci,
      needCorrect: '1',
      channel: 'typing',
      offset: mei_ye_shu * (ye_ma - 1),
      scene: 'normal',
      total: ye_ma == 1,
      limit: mei_ye_shu,
    })
    return qing_qiu.promise.then(({ body: zheng_wen_3 }) => zheng_wen_3)
  },
  cloudSearchFallback(guan_jian_ci, ye_ma, mei_ye_shu) {
    const qing_qiu = eapiRequest('/api/cloudsearch/pc', {
      s: guan_jian_ci,
      type: 1,
      limit: mei_ye_shu,
      total: ye_ma == 1,
      offset: mei_ye_shu * (ye_ma - 1),
    })
    return qing_qiu.promise.then(({ body: zheng_wen_2 }) => zheng_wen_2).catch(() => null).then(async jie_guo => {
      if (jie_guo && jie_guo.code === 200 && Array.isArray(jie_guo.result?.songs)) return jie_guo
      const pian_yi = mei_ye_shu * (ye_ma - 1)
      const zhi_lian = httpFetch(
        `https://music.163.com/api/cloudsearch/pc?s=${encodeURIComponent(guan_jian_ci)}&type=1&limit=${mei_ye_shu}&offset=${pian_yi}`,
        {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
            origin: 'https://music.163.com',
            Referer: 'https://music.163.com/',
          },
        },
      )
      const { body: zheng_wen } = await zhi_lian.promise
      return zheng_wen
    })
  },
  getSinger(ge_shou_lie_biao) {
    return zheng_li_ge_shou(ge_shou_lie_biao)
  },
  handleResult(yuan_shi_lie_biao) {
    if (!Array.isArray(yuan_shi_lie_biao)) return []
    return yuan_shi_lie_biao
      .map(tiao_mu => zhuan_huan_ge_qu_tiao_mu(tiao_mu?.baseInfo?.simpleSongData ?? tiao_mu))
      .filter(Boolean)
  },
  async search(guan_jian_ci, ye_ma = 1, mei_ye_shu, chong_shi_ci_shu = 0) {
    if (++chong_shi_ci_shu > 3) return Promise.reject(new Error('try max num'))
    if (mei_ye_shu == null) mei_ye_shu = this.limit
    let jie_guo = null
    try {
      jie_guo = await this.musicSearch(guan_jian_ci, ye_ma, mei_ye_shu)
    } catch {
      jie_guo = null
    }
    if (jie_guo && jie_guo.code === 200 && jie_guo.data) {
      const lie_biao = this.handleResult(jie_guo.data.resources || [])
      this.total = jie_guo.data.totalCount || lie_biao.length || 0
      this.page = ye_ma
      this.allPage = Math.ceil(this.total / mei_ye_shu) || 1
      return {
        list: lie_biao,
        allPage: this.allPage,
        limit: mei_ye_shu,
        total: this.total,
        source: 'wy',
      }
    }
    try {
      const hou_bei = await this.cloudSearchFallback(guan_jian_ci, ye_ma, mei_ye_shu)
      if (hou_bei && hou_bei.code === 200 && hou_bei.result) {
        const lie_biao = this.handleResult(hou_bei.result.songs || [])
        this.total = hou_bei.result.songCount || lie_biao.length || 0
        this.page = ye_ma
        this.allPage = Math.ceil(this.total / mei_ye_shu) || 1
        return {
          list: lie_biao,
          allPage: this.allPage,
          limit: mei_ye_shu,
          total: this.total,
          source: 'wy',
        }
      }
    } catch {
      // 兜底失败时按原策略重试
    }
    return this.search(guan_jian_ci, ye_ma, mei_ye_shu, chong_shi_ci_shu)
  },
}

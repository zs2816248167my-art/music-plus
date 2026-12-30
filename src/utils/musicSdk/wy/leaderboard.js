import { weapiFetch } from './utils/index'
import { httpFetch } from '../../request'
import musicDetailApi from './musicDetail'

export default {
  limit: 100000,
  list: [
    {
      id: 'wybsb',
      name: '飙升榜',
      bangid: '19723756',
    },
    {
      id: 'wyrgb',
      name: '热歌榜',
      bangid: '3778678',
    },
    {
      id: 'wyxgb',
      name: '新歌榜',
      bangid: '3779629',
    },
    {
      id: 'wyycb',
      name: '原创榜',
      bangid: '2884035',
    },
    {
      id: 'wygdb',
      name: '古典榜',
      bangid: '71384707',
    },
    {
      id: 'wydouyb',
      name: '抖音榜',
      bangid: '2250011882',
    },
    {
      id: 'wyhyb',
      name: '韩语榜',
      bangid: '745956260',
    },
    {
      id: 'wydianyb',
      name: '电音榜',
      bangid: '1978921795',
    },
    {
      id: 'wydjb',
      name: '电竞榜',
      bangid: '2006508653',
    },
    {
      id: 'wyktvbb',
      name: 'KTV唛榜',
      bangid: '21845217',
    },
  ],
  getUrl(biao_shi_3) {
    return `https://music.163.com/discover/toplist?id=${biao_shi_3}`
  },
  regExps: {
    list: /<textarea id="song-list-pre-data" style="display:none;">(.+?)<\/textarea>/,
  },
  _requestBoardsObj: null,
  getBoardsData() {
    return httpFetch('https://music.163.com/api/toplist', {
      headers: { Referer: 'https://music.163.com/' },
    }).promise
  },
  getData(biao_shi_2, xian_zhi_tiao_shu) {
    const qing_qiu_tiao_shu = typeof xian_zhi_tiao_shu === 'number' && Number.isFinite(xian_zhi_tiao_shu) && xian_zhi_tiao_shu > 0
      ? Math.min(100000, Math.max(20, Math.trunc(xian_zhi_tiao_shu)))
      : 100000
    const qing_qiu_bang_dan_lie_biao_xiang_qing_dui_xiang = weapiFetch('https://music.163.com/weapi/v3/playlist/detail', {}, {
      id: biao_shi_2,
      n: qing_qiu_tiao_shu,
      p: 1,
    })
    return qing_qiu_bang_dan_lie_biao_xiang_qing_dui_xiang.promise
  },

  filterBoardsData(yuan_shi_lie_biao) {
    // console.log(rawList)
    let lie_biao_2 = []
    for (const bang_dan of yuan_shi_lie_biao) {
      // 排除 MV榜
      // if (board.id == 201) continue
      lie_biao_2.push({
        id: 'wy__' + bang_dan.id,
        name: bang_dan.name,
        bangid: String(bang_dan.id),
      })
    }
    return lie_biao_2
  },
  async getBoards() {
    const xiang_ying_2 = await this.getBoardsData()
    if (xiang_ying_2.statusCode !== 200 || xiang_ying_2.body.code !== 200 || !Array.isArray(xiang_ying_2.body.list)) throw new Error('网易云榜单同步失败')
    const lie_biao = this.filterBoardsData(xiang_ying_2.body.list)
    if (!lie_biao.length) throw new Error('网易云返回了空榜单')
    this.list = lie_biao
    return { list: lie_biao, source: 'wy' }
  },
  async getList(bian_liang_bangid, ye_ma, chong_shi_shu_zi = 0, xian_zhi_tiao_shu) {
    if (++chong_shi_shu_zi > 6) return Promise.reject(new Error('try max num'))
    // console.log(bangid)
    let xiang_ying
    try {
      xiang_ying = await this.getData(bian_liang_bangid, xian_zhi_tiao_shu)
    } catch (cuo_wu_2) {
      if (cuo_wu_2.message == 'try max num') {
        throw cuo_wu_2
      } else {
        return this.getList(bian_liang_bangid, ye_ma, chong_shi_shu_zi, xian_zhi_tiao_shu)
      }
    }
    if (xiang_ying.statusCode !== 200 || xiang_ying.body.code !== 200) return this.getList(bian_liang_bangid, ye_ma, chong_shi_shu_zi, xian_zhi_tiao_shu)
    // console.log(resp.body)
    let yin_yue_xiang_qing
    try {
      const yuan_shi_ids = xiang_ying.body.playlist.trackIds.map(qu_mu_biao_shi => qu_mu_biao_shi.id)
      const qing_qiu_ids = typeof xian_zhi_tiao_shu === 'number' && Number.isFinite(xian_zhi_tiao_shu) && xian_zhi_tiao_shu > 0
        ? yuan_shi_ids.slice(0, Math.trunc(xian_zhi_tiao_shu))
        : yuan_shi_ids
      yin_yue_xiang_qing = await musicDetailApi.getList(qing_qiu_ids)
    } catch (cuo_wu) {
      console.log(cuo_wu)
      if (cuo_wu.message == 'try max num') {
        throw cuo_wu
      } else {
        return this.getList(bian_liang_bangid, ye_ma, chong_shi_shu_zi, xian_zhi_tiao_shu)
      }
    }
    // console.log(musicDetail)
    return {
      total: yin_yue_xiang_qing.list.length,
      list: yin_yue_xiang_qing.list,
      limit: this.limit,
      page: ye_ma,
      source: 'wy',
    }
  },

  getDetailPageUrl(biao_shi) {
    if (typeof biao_shi == 'string') biao_shi = biao_shi.replace('wy__', '')
    return `https://music.163.com/#/discover/toplist?id=${biao_shi}`
  },
}

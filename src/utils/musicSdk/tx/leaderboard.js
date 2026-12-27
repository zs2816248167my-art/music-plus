import { httpFetch } from '../../request'
import { formatPlayTime, sizeFormate } from '../../index'
import { formatSingerName } from '../utils'

export default {
  limit: 300,
  list: [
    {
      id: 'txlxzsb',
      name: '流行榜',
      bangid: 4,
    },
    {
      id: 'txrgb',
      name: '热歌榜',
      bangid: 26,
    },
    {
      id: 'txwlhgb',
      name: '网络榜',
      bangid: 28,
    },
    {
      id: 'txdyb',
      name: '抖音榜',
      bangid: 60,
    },
    {
      id: 'txndb',
      name: '内地榜',
      bangid: 5,
    },
    {
      id: 'txxgb',
      name: '香港榜',
      bangid: 59,
    },
    {
      id: 'txtwb',
      name: '台湾榜',
      bangid: 61,
    },
    {
      id: 'txoumb',
      name: '欧美榜',
      bangid: 3,
    },
    {
      id: 'txhgb',
      name: '韩国榜',
      bangid: 16,
    },
    {
      id: 'txrbb',
      name: '日本榜',
      bangid: 17,
    },
    {
      id: 'txtybb',
      name: 'YouTube榜',
      bangid: 128,
    },
  ],
  listDetailRequest(biao_shi_2, bian_liang_period_3, xian_zhi) {
    const shu_ju_2 = {
      toplist: {
        module: 'musicToplist.ToplistInfoServer',
        method: 'GetDetail',
        param: { topid: biao_shi_2, num: xian_zhi, period: bian_liang_period_3 },
      },
      comm: { uin: 0, format: 'json', ct: 24, cv: 0 },
    }
    return httpFetch(`https://u.y.qq.com/cgi-bin/musicu.fcg?data=${encodeURIComponent(JSON.stringify(shu_ju_2))}`, {
      headers: { Referer: 'https://y.qq.com/' },
    }).promise
  },
  regExps: {
    periodList: /<i class="play_cover__btn c_tx_link js_icon_play" data-listkey=".+?" data-listname=".+?" data-tid=".+?" data-date=".+?" .+?<\/i>/g,
    period: /data-listname="(.+?)" data-tid=".*?\/(.+?)" data-date="(.+?)" .+?<\/i>/,
  },
  periods: {},
  periodUrl: 'https://c.y.qq.com/node/pc/wk_v15/top.html',
  _requestBoardsObj: null,
  getBoardsData() {
    const shu_ju = { comm: { ct: 24, cv: 0 }, toplist: { module: 'musicToplist.ToplistInfoServer', method: 'GetAll', param: {} } }
    return httpFetch(`https://u.y.qq.com/cgi-bin/musicu.fcg?data=${encodeURIComponent(JSON.stringify(shu_ju))}`, {
      headers: { Referer: 'https://y.qq.com/' },
    }).promise
  },
  getData(di_zhi) {
    const qing_qiu_shu_ju_dui_xiang = httpFetch(di_zhi)
    return qing_qiu_shu_ju_dui_xiang.promise
  },
  filterData(yuan_shi_lie_biao_2) {
    // console.log(rawList)
    return yuan_shi_lie_biao_2.map(tiao_mu_5 => {
      let lei_xing_zu = []
      let nei_bu_lei_xing_zu = {}
      if (tiao_mu_5.file.size_128mp3 !== 0) {
        let da_xiao_4 = sizeFormate(tiao_mu_5.file.size_128mp3)
        lei_xing_zu.push({ type: '128k', size: da_xiao_4 })
        nei_bu_lei_xing_zu['128k'] = {
          size: da_xiao_4,
        }
      }
      if (tiao_mu_5.file.size_320mp3 !== 0) {
        let da_xiao_3 = sizeFormate(tiao_mu_5.file.size_320mp3)
        lei_xing_zu.push({ type: '320k', size: da_xiao_3 })
        nei_bu_lei_xing_zu['320k'] = {
          size: da_xiao_3,
        }
      }
      if (tiao_mu_5.file.size_flac !== 0) {
        let da_xiao_2 = sizeFormate(tiao_mu_5.file.size_flac)
        lei_xing_zu.push({ type: 'flac', size: da_xiao_2 })
        nei_bu_lei_xing_zu.flac = {
          size: da_xiao_2,
        }
      }
      if (tiao_mu_5.file.size_hires !== 0) {
        let da_xiao = sizeFormate(tiao_mu_5.file.size_hires)
        lei_xing_zu.push({ type: 'flac24bit', size: da_xiao })
        nei_bu_lei_xing_zu.flac24bit = {
          size: da_xiao,
        }
      }
      // types.reverse()
      return {
        singer: formatSingerName(tiao_mu_5.singer, 'name'),
        name: tiao_mu_5.title,
        albumName: tiao_mu_5.album.name,
        albumId: tiao_mu_5.album.mid,
        source: 'tx',
        interval: formatPlayTime(tiao_mu_5.interval),
        songId: tiao_mu_5.id,
        albumMid: tiao_mu_5.album.mid,
        strMediaMid: tiao_mu_5.file.media_mid,
        songmid: tiao_mu_5.mid,
        img: (tiao_mu_5.album.name === '' || tiao_mu_5.album.name === '空')
          ? tiao_mu_5.singer?.length ? `https://y.gtimg.cn/music/photo_new/T001R500x500M000${tiao_mu_5.singer[0].mid}.jpg` : ''
          : `https://y.gtimg.cn/music/photo_new/T002R500x500M000${tiao_mu_5.album.mid}.jpg`,
        lrc: null,
        otherSource: null,
        types: lei_xing_zu,
        _types: nei_bu_lei_xing_zu,
        typeUrl: {},
      }
    })
  },
  async getPeriods(bian_liang_bangid_2) {
    await this.getBoards()
    const bian_liang_period_2 = this.periods[bian_liang_bangid_2]?.period
    if (!bian_liang_period_2) throw new Error('QQ音乐榜单期数不可用')
    return bian_liang_period_2
  },
  filterBoardsData(yuan_shi_lie_biao) {
    // console.log(rawList)
    let lie_biao = []
    for (const bang_dan of yuan_shi_lie_biao) {
      // 排除 MV榜
      if (bang_dan.id == 201) continue

      if (bang_dan.topTitle.startsWith('巅峰榜·')) {
        bang_dan.topTitle = bang_dan.topTitle.substring(4, bang_dan.topTitle.length)
      }
      if (!bang_dan.topTitle.endsWith('榜')) bang_dan.topTitle += '榜'
      lie_biao.push({
        id: 'tx__' + bang_dan.id,
        name: bang_dan.topTitle,
        bangid: String(bang_dan.id),
      })
    }
    return lie_biao
  },
  async getBoards() {
    const xiang_ying_2 = await this.getBoardsData()
    const fen_zu_2 = xiang_ying_2.body?.toplist?.data?.group
    if (xiang_ying_2.statusCode !== 200 || xiang_ying_2.body.code !== 0 || xiang_ying_2.body.toplist.code !== 0 || !Array.isArray(fen_zu_2)) throw new Error('QQ音乐榜单同步失败')
    const tiao_mu_zu = fen_zu_2.flatMap(fen_zu => fen_zu.toplist ?? []).filter(tiao_mu_4 => tiao_mu_4.topId && tiao_mu_4.period)
    const bian_liang_unique = [...new Map(tiao_mu_zu.map(tiao_mu_3 => [tiao_mu_3.topId, tiao_mu_3])).values()]
    if (!bian_liang_unique.length) throw new Error('QQ音乐返回了空榜单')
    this.periods = Object.fromEntries(bian_liang_unique.map(tiao_mu_2 => [tiao_mu_2.topId, { period: tiao_mu_2.period, name: tiao_mu_2.title }]))
    this.list = bian_liang_unique.map(tiao_mu => ({ id: `tx__${tiao_mu.topId}`, name: tiao_mu.title, bangid: String(tiao_mu.topId) }))
    return { list: this.list, source: 'tx' }
  },
  getList(bian_liang_bangid, ye_ma, chong_shi_shu_zi = 0) {
    if (++chong_shi_shu_zi > 3) return Promise.reject(new Error('try max num'))
    bian_liang_bangid = parseInt(bian_liang_bangid)
    let xin_xi = this.periods[bian_liang_bangid]
    let can_shu = xin_xi ? Promise.resolve(xin_xi.period) : this.getPeriods(bian_liang_bangid)
    return can_shu.then(bian_liang_period => {
      return this.listDetailRequest(bian_liang_bangid, bian_liang_period, this.limit).then(xiang_ying => {
        if (xiang_ying.body.code !== 0 || xiang_ying.body.toplist?.code !== 0 || !Array.isArray(xiang_ying.body.toplist?.data?.songInfoList)) return this.getList(bian_liang_bangid, ye_ma, chong_shi_shu_zi)
        return {
          total: xiang_ying.body.toplist.data.songInfoList.length,
          list: this.filterData(xiang_ying.body.toplist.data.songInfoList),
          limit: this.limit,
          page: 1,
          source: 'tx',
        }
      })
    })
  },

  getDetailPageUrl(biao_shi) {
    if (typeof biao_shi == 'string') biao_shi = biao_shi.replace('tx__', '')
    return `https://y.qq.com/n/ryqq/toplist/${biao_shi}`
  },
}

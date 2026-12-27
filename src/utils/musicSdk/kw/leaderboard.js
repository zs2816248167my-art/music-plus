import { httpFetch } from '../../request'
import { formatPlayTime, decodeName } from '../../index'
import { formatSinger, wbdCrypto } from './util'


const bang_dan_lie_biao = [{ id: 'kw__93', name: '飙升榜', bangid: '93' }, { id: 'kw__17', name: '新歌榜', bangid: '17' }, { id: 'kw__16', name: '热歌榜', bangid: '16' }, { id: 'kw__158', name: '抖音热歌榜', bangid: '158' }, { id: 'kw__292', name: '铃声榜', bangid: '292' }, { id: 'kw__284', name: '热评榜', bangid: '284' }, { id: 'kw__290', name: 'ACG新歌榜', bangid: '290' }, { id: 'kw__286', name: '台湾KKBOX榜', bangid: '286' }, { id: 'kw__279', name: '冬日暖心榜', bangid: '279' }, { id: 'kw__281', name: '巴士随身听榜', bangid: '281' }, { id: 'kw__255', name: 'KTV点唱榜', bangid: '255' }, { id: 'kw__280', name: '家务进行曲榜', bangid: '280' }, { id: 'kw__282', name: '熬夜修仙榜', bangid: '282' }, { id: 'kw__283', name: '枕边轻音乐榜', bangid: '283' }, { id: 'kw__278', name: '古风音乐榜', bangid: '278' }, { id: 'kw__264', name: 'Vlog音乐榜', bangid: '264' }, { id: 'kw__242', name: '电音榜', bangid: '242' }, { id: 'kw__187', name: '流行趋势榜', bangid: '187' }, { id: 'kw__204', name: '现场音乐榜', bangid: '204' }, { id: 'kw__186', name: 'ACG神曲榜', bangid: '186' }, { id: 'kw__185', name: '最强翻唱榜', bangid: '185' }, { id: 'kw__26', name: '经典怀旧榜', bangid: '26' }, { id: 'kw__104', name: '华语榜', bangid: '104' }, { id: 'kw__182', name: '粤语榜', bangid: '182' }, { id: 'kw__22', name: '欧美榜', bangid: '22' }, { id: 'kw__184', name: '韩语榜', bangid: '184' }, { id: 'kw__183', name: '日语榜', bangid: '183' }, { id: 'kw__145', name: '会员畅听榜', bangid: '145' }, { id: 'kw__153', name: '网红新歌榜', bangid: '153' }, { id: 'kw__64', name: '影视金曲榜', bangid: '64' }, { id: 'kw__176', name: 'DJ嗨歌榜', bangid: '176' }, { id: 'kw__106', name: '真声音', bangid: '106' }, { id: 'kw__12', name: 'Billboard榜', bangid: '12' }, { id: 'kw__49', name: 'iTunes音乐榜', bangid: '49' }, { id: 'kw__180', name: 'beatport电音榜', bangid: '180' }, { id: 'kw__13', name: '英国UK榜', bangid: '13' }, { id: 'kw__164', name: '百大DJ榜', bangid: '164' }, { id: 'kw__246', name: 'YouTube音乐排行榜', bangid: '246' }, { id: 'kw__265', name: '韩国Genie榜', bangid: '265' }, { id: 'kw__14', name: '韩国M-net榜', bangid: '14' }, { id: 'kw__8', name: '香港电台榜', bangid: '8' }, { id: 'kw__15', name: '日本公信榜', bangid: '15' }, { id: 'kw__151', name: '腾讯音乐人原创榜', bangid: '151' }]

const pai_xu_yin_zhi_shu_zu = shu_zu => {
  const yin_zhi_ying_she = {
    flac24bit: 4,
    flac: 3,
    '320k': 2,
    '128k': 1,
  }
  const yuan_shi_yin_zhi_shu_zu = []
  const xin_yin_zhi_shu_zu = []

  shu_zu.forEach((tiao_mu_3, suo_yin_2) => {
    const lei_xing = yin_zhi_ying_she[tiao_mu_3.type]
    if (!lei_xing) return
    yuan_shi_yin_zhi_shu_zu.push({ type: lei_xing, index: suo_yin_2 })
  })

  yuan_shi_yin_zhi_shu_zu.sort((jia, yi) => jia.type - yi.type)

  yuan_shi_yin_zhi_shu_zu.forEach(tiao_mu_2 => {
    xin_yin_zhi_shu_zu.push(shu_zu[tiao_mu_2.index])
  })

  return xin_yin_zhi_shu_zu
}

export default {
  list: [
    {
      id: 'kwbiaosb',
      name: '飙升榜',
      bangid: 93,
    },
    {
      id: 'kwregb',
      name: '热歌榜',
      bangid: 16,
    },
    {
      id: 'kwhuiyb',
      name: '会员榜',
      bangid: 145,
    },
    {
      id: 'kwdouyb',
      name: '抖音榜',
      bangid: 158,
    },
    {
      id: 'kwqsb',
      name: '趋势榜',
      bangid: 187,
    },
    {
      id: 'kwhuaijb',
      name: '怀旧榜',
      bangid: 26,
    },
    {
      id: 'kwhuayb',
      name: '华语榜',
      bangid: 104,
    },
    {
      id: 'kwyueyb',
      name: '粤语榜',
      bangid: 182,
    },
    {
      id: 'kwoumb',
      name: '欧美榜',
      bangid: 22,
    },
    {
      id: 'kwhanyb',
      name: '韩语榜',
      bangid: 184,
    },
    {
      id: 'kwriyb',
      name: '日语榜',
      bangid: 183,
    },
  ],
  // getUrl: (p, l, id) => `http://kbangserver.kuwo.cn/ksong.s?from=pc&fmt=json&pn=${p - 1}&rn=${l}&type=bang&data=content&id=${id}&show_copyright_off=0&pcmp4=1&isbang=1`,
  regExps: {
    mInfo: /level:(\w+),bitrate:(\d+),format:(\w+),size:([\w.]+)/,
  },
  limit: 100,
  _requestBoardsObj: null,

  getBoardsData() {
    if (this._requestBoardsObj) this._requestBoardsObj.cancelHttp()
    this._requestBoardsObj = httpFetch('http://qukudata.kuwo.cn/q.k?op=query&cont=tree&node=2&pn=0&rn=1000&fmt=json&level=2')
    return this._requestBoardsObj.promise
  },
  getData(di_zhi) {
    const qing_qiu_shu_ju_dui_xiang = httpFetch(di_zhi)
    return qing_qiu_shu_ju_dui_xiang.promise
  },
  filterData(yuan_shi_lie_biao_2) {
    return yuan_shi_lie_biao_2.map(tiao_mu => {
      let lei_xing_zu = []
      const nei_bu_lei_xing_zu = {}
      const yin_zhi_zu = new Set()

      tiao_mu.n_minfo.split(';').forEach(suo_yin => {
        const xin_xi = suo_yin.match(this.regExps.mInfo)
        if (!xin_xi) return

        const yin_zhi = xin_xi[2]
        const da_xiao = xin_xi[4].toLocaleUpperCase()

        if (yin_zhi_zu.has(yin_zhi)) return
        yin_zhi_zu.add(yin_zhi)

        switch (yin_zhi) {
          case '4000':
            lei_xing_zu.push({ type: 'flac24bit', size: da_xiao })
            nei_bu_lei_xing_zu.flac24bit = { size: da_xiao }
            break
          case '2000':
            lei_xing_zu.push({ type: 'flac', size: da_xiao })
            nei_bu_lei_xing_zu.flac = { size: da_xiao }
            break
          case '320':
            lei_xing_zu.push({ type: '320k', size: da_xiao })
            nei_bu_lei_xing_zu['320k'] = { size: da_xiao }
            break
          case '128':
            lei_xing_zu.push({ type: '128k', size: da_xiao })
            nei_bu_lei_xing_zu['128k'] = { size: da_xiao }
            break
        }
      })
      lei_xing_zu = pai_xu_yin_zhi_shu_zu(lei_xing_zu)

      return {
        singer: formatSinger(decodeName(tiao_mu.artist)),
        name: decodeName(tiao_mu.name),
        albumName: decodeName(tiao_mu.album),
        albumId: tiao_mu.albumId,
        songmid: tiao_mu.id,
        source: 'kw',
        interval: formatPlayTime(parseInt(tiao_mu.duration)),
        img: tiao_mu.pic,
        lrc: null,
        otherSource: null,
        types: lei_xing_zu,
        _types: nei_bu_lei_xing_zu,
        typeUrl: {},
      }
    })
  },

  filterBoardsData(yuan_shi_lie_biao) {
    // console.log(rawList)
    let lie_biao_2 = []
    for (const bang_dan of yuan_shi_lie_biao) {
      if (bang_dan.source != '1') continue
      lie_biao_2.push({
        id: 'kw__' + bang_dan.sourceid,
        name: bang_dan.name,
        bangid: String(bang_dan.sourceid),
      })
    }
    return lie_biao_2
  },
  async getBoards(chong_shi_shu_zi_2 = 0) {
    // if (++retryNum > 3) return Promise.reject(new Error('try max num'))
    // let response
    // try {
    //   response = await this.getBoardsData()
    // } catch (error) {
    //   return this.getBoards(retryNum)
    // }
    // console.log(response.body)
    // if (response.statusCode !== 200 || !response.body.child) return this.getBoards(retryNum)
    // const list = this.filterBoardsData(response.body.child)
    // // console.log(list)
    // console.log(JSON.stringify(list))
    // this.list = list
    // return {
    //   list,
    //   source: 'kw',
    // }
    this.list = bang_dan_lie_biao
    return {
      list: bang_dan_lie_biao,
      source: 'kw',
    }
  },

  getList(biao_shi, ye_ma, chong_shi_shu_zi = 0) {
    if (++chong_shi_shu_zi > 3) return Promise.reject(new Error('try max num'))

    const qing_qiu_zheng_wen = { uid: '', devId: '', sFrom: 'kuwo_sdk', user_type: 'AP', carSource: 'kwplayercar_ar_6.0.1.0_apk_keluze.apk', id: biao_shi, pn: ye_ma - 1, rn: this.limit }
    const qing_qiu_di_zhi = `https://wbd.kuwo.cn/api/bd/bang/bang_info?${wbdCrypto.buildParam(qing_qiu_zheng_wen)}`
    const qing_qiu = httpFetch(qing_qiu_di_zhi, { cache: 'default' }).promise

    return qing_qiu.then(({ statusCode: zhuang_tai_dai_ma, body: zheng_wen }) => {
      const yuan_shi_shu_ju = wbdCrypto.decodeData(zheng_wen)
      // console.log(rawData)
      const shu_ju = yuan_shi_shu_ju.data
      if (zhuang_tai_dai_ma !== 200 || yuan_shi_shu_ju.code != 200 || !shu_ju.musiclist) return this.getList(biao_shi, ye_ma, chong_shi_shu_zi)

      const zong_shu = parseInt(shu_ju.total)
      const lie_biao = this.filterData(shu_ju.musiclist)

      return {
        total: zong_shu,
        list: lie_biao,
        limit: this.limit,
        page: ye_ma,
        source: 'kw',
      }
    })
  },

  // getDetailPageUrl(id) {
  //   return `http://www.kuwo.cn/rankList/${id}`
  // },
}

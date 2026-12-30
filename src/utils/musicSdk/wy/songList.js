// https://github.com/Binaryify/NeteaseCloudMusicApi/blob/master/module/playlist_catlist.js
// https://github.com/Binaryify/NeteaseCloudMusicApi/blob/master/module/playlist_hot.js
// https://github.com/Binaryify/NeteaseCloudMusicApi/blob/master/module/top_playlist.js
// https://github.com/Binaryify/NeteaseCloudMusicApi/blob/master/module/playlist_detail.js

import { httpFetch } from '../../request'
import { formatPlayTime, sizeFormate, dateFormat, formatPlayCount } from '../../index'
import musicDetailApi from './musicDetail'
import { eapiRequest, linuxapiFetch, weapiFetch } from './utils/index'
import { formatSingerName } from '../utils'

export default {
  _requestObj_tags: null,
  _requestObj_hotTags: null,
  _requestObj_list: null,
  limit_list: 30,
  limit_song: 100000,
  successCode: 200,
  cookie: 'MUSIC_U=',
  sortList: [
    {
      name: '最热',
      tid: 'hot',
      id: 'hot',
    },
    // {
    //   name: '最新',
    //   tid: 'new',
    //   id: 'new',
    // },
  ],
  regExps: {
    listDetailLink: /^.+(?:\?|&)id=(\d+)(?:&.*$|#.*$|$)/,
    listDetailLink2: /^.+\/playlist\/(\d+)\/\d+\/.+$/,
  },

  async handleParseId(lian_jie, chong_shi_shu_zi = 0) {
    if (chong_shi_shu_zi > 2) throw new Error('link try max num')

    const qing_qiu_dui_xiang_lie_biao_xiang_qing_lian_jie = httpFetch(lian_jie)
    const { url: di_zhi_2, statusCode: zhuang_tai_dai_ma_2 } = await qing_qiu_dui_xiang_lie_biao_xiang_qing_lian_jie.promise
    // console.log(headers)
    if (zhuang_tai_dai_ma_2 > 400) return this.handleParseId(lian_jie, ++chong_shi_shu_zi)
    return this.regExps.listDetailLink.test(di_zhi_2)
      ? di_zhi_2.replace(this.regExps.listDetailLink, '$1')
      : di_zhi_2.replace(this.regExps.listDetailLink2, '$1')
  },

  async getListId(biao_shi_3) {
    let bian_liang_cookie_2
    if (/###/.test(biao_shi_3)) {
      const [di_zhi, ling_pai] = biao_shi_3.split('###')
      biao_shi_3 = di_zhi
      bian_liang_cookie_2 = `MUSIC_U=${ling_pai}`
    }
    if ((/[?&:/]/.test(biao_shi_3))) {
      if (this.regExps.listDetailLink.test(biao_shi_3)) {
        biao_shi_3 = biao_shi_3.replace(this.regExps.listDetailLink, '$1')
      } else if (this.regExps.listDetailLink2.test(biao_shi_3)) {
        biao_shi_3 = biao_shi_3.replace(this.regExps.listDetailLink2, '$1')
      } else {
        biao_shi_3 = await this.handleParseId(biao_shi_3)
      }
      // console.log(id)
    }
    return { id: biao_shi_3, cookie: bian_liang_cookie_2 }
  },
  async getListDetail(yuan_shi_biao_shi_2, ye_ma_3, chang_shi_shu_zi_4 = 0, xian_zhi_tiao_shu) { // 获取歌曲列表内的音乐
    if (chang_shi_shu_zi_4 > 2) return Promise.reject(new Error('try max num'))

    const { id: biao_shi_2, cookie: bian_liang_cookie } = await this.getListId(yuan_shi_biao_shi_2)
    if (bian_liang_cookie) this.cookie = bian_liang_cookie
    const you_xian_zhi = typeof xian_zhi_tiao_shu === 'number' && Number.isFinite(xian_zhi_tiao_shu) && xian_zhi_tiao_shu > 0
    const fan_hui_shang_xian = you_xian_zhi ? Math.min(this.limit_song, Math.max(1, Math.trunc(xian_zhi_tiao_shu))) : this.limit_song
    const qing_qiu_qu_mu_shu = you_xian_zhi ? Math.max(20, fan_hui_shang_xian) : this.limit_song

    const qing_qiu_dui_xiang_lie_biao_xiang_qing = linuxapiFetch('https://music.163.com/api/linux/forward', {
      headers: {
        'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/60.0.3112.90 Safari/537.36',
        Cookie: this.cookie,
      },
      credentials: 'omit',
      cache: 'default',
    }, {
      method: 'POST',
      url: 'https://music.163.com/api/v3/playlist/detail',
      params: {
        id: biao_shi_2,
        n: qing_qiu_qu_mu_shu,
        s: 8,
      },
    })
    const { statusCode: zhuang_tai_dai_ma, body: zheng_wen_5 } = await qing_qiu_dui_xiang_lie_biao_xiang_qing.promise
    if (zhuang_tai_dai_ma !== 200 || zheng_wen_5.code !== this.successCode) return this.getListDetail(biao_shi_2, ye_ma_3, ++chang_shi_shu_zi_4, xian_zhi_tiao_shu)
    let xian_zhi_2 = you_xian_zhi ? Math.min(1000, fan_hui_shang_xian) : 1000
    let fan_wei_qi_shi = (ye_ma_3 - 1) * xian_zhi_2
    // console.log(body)
    let lie_biao_3
    const yi_you_qu_mu_zu = Array.isArray(zheng_wen_5.playlist?.tracks) ? zheng_wen_5.playlist.tracks : []
    const yi_you_quan_xian_zu = Array.isArray(zheng_wen_5.privileges) ? zheng_wen_5.privileges : []
    if (
      zheng_wen_5.playlist.trackIds.length == yi_you_quan_xian_zu.length ||
      (you_xian_zhi && yi_you_qu_mu_zu.length >= Math.min(fan_hui_shang_xian, zheng_wen_5.playlist.trackIds.length) && yi_you_quan_xian_zu.length >= yi_you_qu_mu_zu.length)
    ) {
      lie_biao_3 = this.filterListDetail(zheng_wen_5)
      if (you_xian_zhi) lie_biao_3 = lie_biao_3.slice(0, fan_hui_shang_xian)
    } else {
      try {
        lie_biao_3 = (await musicDetailApi.getList(zheng_wen_5.playlist.trackIds.slice(fan_wei_qi_shi, fan_wei_qi_shi + xian_zhi_2).map(qu_mu_biao_shi => qu_mu_biao_shi.id))).list
      } catch (cuo_wu) {
        console.log(cuo_wu)
        if (cuo_wu.message == 'try max num') {
          throw cuo_wu
        } else {
          return this.getListDetail(biao_shi_2, ye_ma_3, ++chang_shi_shu_zi_4, xian_zhi_tiao_shu)
        }
      }
    }
    // console.log(list)
    return {
      list: lie_biao_3,
      page: ye_ma_3,
      limit: xian_zhi_2,
      total: zheng_wen_5.playlist.trackIds.length,
      source: 'wy',
      info: {
        play_count: formatPlayCount(zheng_wen_5.playlist.playCount),
        name: zheng_wen_5.playlist.name,
        img: zheng_wen_5.playlist.coverImgUrl,
        desc: zheng_wen_5.playlist.description,
        author: zheng_wen_5.playlist.creator.nickname,
      },
    }
  },
  filterListDetail({ playlist: { tracks: qu_mu_lie_biao }, privileges: bian_liang_privileges }) {
    // console.log(tracks, privileges)
    const lie_biao_2 = []
    qu_mu_lie_biao.forEach((tiao_mu_4, suo_yin) => {
      const lei_xing_zu = []
      const nei_bu_lei_xing_zu = {}
      let da_xiao
      let bian_liang_privilege = bian_liang_privileges[suo_yin]
      if (bian_liang_privilege.id !== tiao_mu_4.id) bian_liang_privilege = bian_liang_privileges.find(can_shu => can_shu.id === tiao_mu_4.id)
      if (!bian_liang_privilege) return

      if (bian_liang_privilege.maxBrLevel == 'hires') {
        da_xiao = tiao_mu_4.hr ? sizeFormate(tiao_mu_4.hr.size) : null
        lei_xing_zu.push({ type: 'flac24bit', size: da_xiao })
        nei_bu_lei_xing_zu.flac24bit = {
          size: da_xiao,
        }
      }
      switch (bian_liang_privilege.maxbr) {
        case 999000:
          da_xiao = null
          lei_xing_zu.push({ type: 'flac', size: da_xiao })
          nei_bu_lei_xing_zu.flac = {
            size: da_xiao,
          }
        case 320000:
          da_xiao = tiao_mu_4.h ? sizeFormate(tiao_mu_4.h.size) : null
          lei_xing_zu.push({ type: '320k', size: da_xiao })
          nei_bu_lei_xing_zu['320k'] = {
            size: da_xiao,
          }
        case 192000:
        case 128000:
          da_xiao = tiao_mu_4.l ? sizeFormate(tiao_mu_4.l.size) : null
          lei_xing_zu.push({ type: '128k', size: da_xiao })
          nei_bu_lei_xing_zu['128k'] = {
            size: da_xiao,
          }
      }

      lei_xing_zu.reverse()

      if (tiao_mu_4.pc) {
        lie_biao_2.push({
          singer: tiao_mu_4.pc.ar ?? '',
          name: tiao_mu_4.pc.sn ?? '',
          albumName: tiao_mu_4.pc.alb ?? '',
          albumId: tiao_mu_4.al?.id,
          source: 'wy',
          interval: formatPlayTime(tiao_mu_4.dt / 1000),
          songmid: tiao_mu_4.id,
          img: tiao_mu_4.al?.picUrl ?? '',
          lrc: null,
          otherSource: null,
          types: lei_xing_zu,
          _types: nei_bu_lei_xing_zu,
          typeUrl: {},
        })
      } else {
        lie_biao_2.push({
          singer: formatSingerName(tiao_mu_4.ar, 'name'),
          name: tiao_mu_4.name ?? '',
          albumName: tiao_mu_4.al?.name,
          albumId: tiao_mu_4.al?.id,
          source: 'wy',
          interval: formatPlayTime(tiao_mu_4.dt / 1000),
          songmid: tiao_mu_4.id,
          img: tiao_mu_4.al?.picUrl,
          lrc: null,
          otherSource: null,
          types: lei_xing_zu,
          _types: nei_bu_lei_xing_zu,
          typeUrl: {},
        })
      }
    })
    return lie_biao_2
  },

  // 获取列表数据
  getList(pai_xu_biao_shi, biao_qian_biao_shi, ye_ma_2, chang_shi_shu_zi_3 = 0) {
    if (chang_shi_shu_zi_3 > 2) return Promise.reject(new Error('try max num'))
    // Catalog and homepage can request different pages concurrently.
    this._requestObj_list = weapiFetch('https://music.163.com/weapi/playlist/list', {}, {
      cat: biao_qian_biao_shi || '全部', // 全部,华语,欧美,日语,韩语,粤语,小语种,流行,摇滚,民谣,电子,舞曲,说唱,轻音乐,爵士,乡村,R&B/Soul,古典,民族,英伦,金属,朋克,蓝调,雷鬼,世界音乐,拉丁,另类/独立,New Age,古风,后摇,Bossa Nova,清晨,夜晚,学习,工作,午休,下午茶,地铁,驾车,运动,旅行,散步,酒吧,怀旧,清新,浪漫,性感,伤感,治愈,放松,孤独,感动,兴奋,快乐,安静,思念,影视原声,ACG,儿童,校园,游戏,70后,80后,90后,网络歌曲,KTV,经典,翻唱,吉他,钢琴,器乐,榜单,00后
      order: pai_xu_biao_shi, // hot,new
      limit: this.limit_list,
      offset: this.limit_list * (ye_ma_2 - 1),
      total: true,
    })
    return this._requestObj_list.promise.then(({ body: zheng_wen_4 }) => {
      // console.log(body)
      if (zheng_wen_4.code !== this.successCode) return this.getList(pai_xu_biao_shi, biao_qian_biao_shi, ye_ma_2, ++chang_shi_shu_zi_3)
      return {
        list: this.filterList(zheng_wen_4.playlists),
        total: parseInt(zheng_wen_4.total),
        page: ye_ma_2,
        limit: this.limit_list,
        source: 'wy',
      }
    })
  },
  filterList(yuan_shi_shu_ju) {
    // console.log(rawData)
    return yuan_shi_shu_ju.map(tiao_mu_3 => ({
      play_count: formatPlayCount(tiao_mu_3.playCount),
      id: String(tiao_mu_3.id),
      author: tiao_mu_3.creator.nickname,
      name: tiao_mu_3.name,
      time: tiao_mu_3.createTime ? dateFormat(tiao_mu_3.createTime, 'Y-M-D') : '',
      img: tiao_mu_3.coverImgUrl,
      grade: tiao_mu_3.grade,
      total: tiao_mu_3.trackCount,
      desc: tiao_mu_3.description,
      source: 'wy',
    }))
  },

  // 获取标签
  getTag(chang_shi_shu_zi_2 = 0) {
    if (this._requestObj_tags) this._requestObj_tags.cancelHttp()
    if (chang_shi_shu_zi_2 > 2) return Promise.reject(new Error('try max num'))
    this._requestObj_tags = weapiFetch('https://music.163.com/weapi/playlist/catalogue', {}, {})
    return this._requestObj_tags.promise.then(({ body: zheng_wen_3 }) => {
      // console.log(JSON.stringify(body))
      if (zheng_wen_3.code !== this.successCode) return this.getTag(++chang_shi_shu_zi_2)
      return this.filterTagInfo(zheng_wen_3)
    })
  },
  filterTagInfo({ sub: zi, categories: fen_lei_zu }) {
    const zi_lie_biao = {}
    for (const tiao_mu_2 of zi) {
      if (!zi_lie_biao[tiao_mu_2.category]) zi_lie_biao[tiao_mu_2.category] = []
      zi_lie_biao[tiao_mu_2.category].push({
        parent_id: fen_lei_zu[tiao_mu_2.category],
        parent_name: fen_lei_zu[tiao_mu_2.category],
        id: tiao_mu_2.name,
        name: tiao_mu_2.name,
        source: 'wy',
      })
    }

    const lie_biao = []
    for (const jian_ming of Object.keys(fen_lei_zu)) {
      lie_biao.push({
        name: fen_lei_zu[jian_ming],
        list: zi_lie_biao[jian_ming],
        source: 'wy',
      })
    }
    return lie_biao
  },

  // 获取热门标签
  getHotTag(chang_shi_shu_zi = 0) {
    if (this._requestObj_hotTags) this._requestObj_hotTags.cancelHttp()
    if (chang_shi_shu_zi > 2) return Promise.reject(new Error('try max num'))
    this._requestObj_hotTags = weapiFetch('https://music.163.com/weapi/playlist/hottags', {}, {})
    return this._requestObj_hotTags.promise.then(({ body: zheng_wen_2 }) => {
      // console.log(JSON.stringify(body))
      if (zheng_wen_2.code !== this.successCode) return this.getTag(++chang_shi_shu_zi)
      return this.filterHotTagInfo(zheng_wen_2.tags)
    })
  },
  filterHotTagInfo(yuan_shi_lie_biao) {
    return yuan_shi_lie_biao.map(tiao_mu => ({
      id: tiao_mu.playlistTag.name,
      name: tiao_mu.playlistTag.name,
      source: 'wy',
    }))
  },

  getTags() {
    return Promise.all([this.getTag(), this.getHotTag()]).then(([biao_qian_zu, re_men_biao_qian]) => ({ tags: biao_qian_zu, hotTag: re_men_biao_qian, source: 'wy' }))
  },

  async getDetailPageUrl(yuan_shi_biao_shi) {
    const { id: biao_shi } = await this.getListId(yuan_shi_biao_shi)
    return `https://music.163.com/#/playlist?id=${biao_shi}`
  },

  search(wen_ben, ye_ma, xian_zhi = 20) {
    return eapiRequest('/api/cloudsearch/pc', {
      s: wen_ben,
      type: 1000, // 1: 单曲, 10: 专辑, 100: 歌手, 1000: 歌单, 1002: 用户, 1004: MV, 1006: 歌词, 1009: 电台, 1014: 视频
      limit: xian_zhi,
      total: ye_ma == 1,
      offset: xian_zhi * (ye_ma - 1),
    })
      .promise.then(({ body: zheng_wen }) => {
        if (zheng_wen.code != this.successCode) throw new Error('filed')
        // console.log(body)
        return {
          list: this.filterList(zheng_wen.result.playlists),
          limit: xian_zhi,
          total: zheng_wen.result.playlistCount,
          source: 'wy',
        }
      })
  },
}

// getList
// getTags
// getListDetail

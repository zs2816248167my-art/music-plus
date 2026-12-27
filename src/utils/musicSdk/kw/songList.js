import { httpFetch } from '../../request'
import { formatPlayTime, decodeName } from '../../index'
import { formatSinger, objStr2JSON } from './util'
import album from './album'

export default {
  _requestObj_tags: null,
  _requestObj_hotTags: null,
  _requestObj_list: null,
  limit_list: 36,
  limit_song: 1000,
  successCode: 200,
  sortList: [
    {
      name: '最新',
      tid: 'new',
      id: 'new',
    },
    {
      name: '最热',
      tid: 'hot',
      id: 'hot',
    },
  ],
  regExps: {
    mInfo: /level:(\w+),bitrate:(\d+),format:(\w+),size:([\w.]+)/,
    // http://www.kuwo.cn/playlist_detail/2886046289
    // https://m.kuwo.cn/h5app/playlist/2736267853?t=qqfriend
    listDetailLink: /^.+\/playlist(?:_detail)?\/(\d+)(?:\?.*|&.*$|#.*$|$)/,
  },
  tagsUrl: 'http://wapi.kuwo.cn/api/pc/classify/playlist/getTagList?cmd=rcm_keyword_playlist&user=0&prod=kwplayer_pc_9.0.5.0&vipver=9.0.5.0&source=kwplayer_pc_9.0.5.0&loginUid=0&loginSid=0&appUid=76039576',
  hotTagUrl: 'http://wapi.kuwo.cn/api/pc/classify/playlist/getRcmTagList?loginUid=0&loginSid=0&appUid=76039576',
  getListUrl({ sortId: pai_xu_biao_shi_2, id: biao_shi_13, type: lei_xing_3, page: ye_ma_10 }) {
    if (!biao_shi_13) return `http://wapi.kuwo.cn/api/pc/classify/playlist/getRcmPlayList?loginUid=0&loginSid=0&appUid=76039576&&pn=${ye_ma_10}&rn=${this.limit_list}&order=${pai_xu_biao_shi_2}`
    switch (lei_xing_3) {
      case '10000': return `http://wapi.kuwo.cn/api/pc/classify/playlist/getTagPlayList?loginUid=0&loginSid=0&appUid=76039576&pn=${ye_ma_10}&id=${biao_shi_13}&rn=${this.limit_list}`
      case '43': return `http://mobileinterfaces.kuwo.cn/er.s?type=get_pc_qz_data&f=web&id=${biao_shi_13}&prod=pc`
    }
    // http://wapi.kuwo.cn/api/pc/classify/playlist/getTagPlayList?loginUid=0&loginSid=0&appUid=76039576&id=173&pn=1&rn=100
  },
  getListDetailUrl(biao_shi_12, ye_ma_9) {
    // http://nplserver.kuwo.cn/pl.svc?op=getlistinfo&pid=2858093057&pn=0&rn=100&encode=utf8&keyset=pl2012&identity=kuwo&pcmp4=1&vipver=MUSIC_9.0.5.0_W1&newver=1
    return `http://nplserver.kuwo.cn/pl.svc?op=getlistinfo&pid=${biao_shi_12}&pn=${ye_ma_9 - 1}&rn=${this.limit_song}&encode=utf8&keyset=pl2012&identity=kuwo&pcmp4=1&vipver=MUSIC_9.0.5.0_W1&newver=1`
    // http://mobileinterfaces.kuwo.cn/er.s?type=get_pc_qz_data&f=web&id=140&prod=pc
  },

  // http://nplserver.kuwo.cn/pl.svc?op=getlistinfo&pid=2849349915&pn=0&rn=100&encode=utf8&keyset=pl2012&identity=kuwo&pcmp4=1&vipver=MUSIC_9.0.5.0_W1&newver=1
  // 获取标签
  getTag(chang_shi_shu_zi_7 = 0) {
    if (this._requestObj_tags) this._requestObj_tags.cancelHttp()
    if (chang_shi_shu_zi_7 > 2) return Promise.reject(new Error('try max num'))
    this._requestObj_tags = httpFetch(this.tagsUrl)
    return this._requestObj_tags.promise.then(({ body: zheng_wen_7 }) => {
      if (zheng_wen_7.code !== this.successCode) return this.getTag(++chang_shi_shu_zi_7)
      return this.filterTagInfo(zheng_wen_7.data)
    })
  },
  // 获取标签
  getHotTag(chang_shi_shu_zi_6 = 0) {
    if (this._requestObj_hotTags) this._requestObj_hotTags.cancelHttp()
    if (chang_shi_shu_zi_6 > 2) return Promise.reject(new Error('try max num'))
    this._requestObj_hotTags = httpFetch(this.hotTagUrl)
    return this._requestObj_hotTags.promise.then(({ body: zheng_wen_6 }) => {
      if (zheng_wen_6.code !== this.successCode) return this.getHotTag(++chang_shi_shu_zi_6)
      return this.filterInfoHotTag(zheng_wen_6.data[0].data)
    })
  },
  filterInfoHotTag(yuan_shi_lie_biao_3) {
    return yuan_shi_lie_biao_3.map(tiao_mu_8 => ({
      id: `${tiao_mu_8.id}-${tiao_mu_8.digest}`,
      name: tiao_mu_8.name,
      source: 'kw',
    }))
  },
  filterTagInfo(yuan_shi_lie_biao_2) {
    return yuan_shi_lie_biao_2.map(lei_xing_2 => ({
      name: lei_xing_2.name,
      list: lei_xing_2.data.map(tiao_mu_7 => ({
        parent_id: lei_xing_2.id,
        parent_name: lei_xing_2.name,
        id: `${tiao_mu_7.id}-${tiao_mu_7.digest}`,
        name: tiao_mu_7.name,
        source: 'kw',
      })),
    }))
  },

  // 获取列表数据
  getList(pai_xu_biao_shi, biao_qian_biao_shi, ye_ma_8, chang_shi_shu_zi_5 = 0) {
    if (this._requestObj_list) this._requestObj_list.cancelHttp()
    if (chang_shi_shu_zi_5 > 2) return Promise.reject(new Error('try max num'))
    let biao_shi_11
    let lei_xing
    if (biao_qian_biao_shi) {
      let shu_zu = biao_qian_biao_shi.split('-')
      biao_shi_11 = shu_zu[0]
      lei_xing = shu_zu[1]
    } else {
      biao_shi_11 = null
    }
    this._requestObj_list = httpFetch(this.getListUrl({ sortId: pai_xu_biao_shi, id: biao_shi_11, type: lei_xing, page: ye_ma_8 }))
    return this._requestObj_list.promise.then(({ body: zheng_wen_5 }) => {
      if (!biao_shi_11 || lei_xing == '10000') {
        if (zheng_wen_5.code !== this.successCode) return this.getList(pai_xu_biao_shi, biao_qian_biao_shi, ye_ma_8, ++chang_shi_shu_zi_5)
        return {
          list: this.filterList(zheng_wen_5.data.data),
          total: zheng_wen_5.data.total,
          page: zheng_wen_5.data.pn,
          limit: zheng_wen_5.data.rn,
          source: 'kw',
        }
      } else if (!zheng_wen_5.length) {
        return this.getList(pai_xu_biao_shi, biao_qian_biao_shi, ye_ma_8, ++chang_shi_shu_zi_5)
      }
      return {
        list: this.filterList2(zheng_wen_5),
        total: 1000,
        page: ye_ma_8,
        limit: 1000,
        source: 'kw',
      }
    })
  },


  /**
   * 格式化播放数量
   * @param {*} shu_zi
   */
  formatPlayCount(shu_zi) {
    if (shu_zi > 100000000) return parseInt(shu_zi / 10000000) / 10 + '亿'
    if (shu_zi > 10000) return parseInt(shu_zi / 1000) / 10 + '万'
    return shu_zi
  },
  filterList(yuan_shi_shu_ju_3) {
    return yuan_shi_shu_ju_3.map(tiao_mu_6 => ({
      play_count: this.formatPlayCount(tiao_mu_6.listencnt),
      id: `digest-${tiao_mu_6.digest}__${tiao_mu_6.id}`,
      author: tiao_mu_6.uname,
      name: tiao_mu_6.name,
      // time: item.publish_time,
      total: tiao_mu_6.total,
      img: tiao_mu_6.img,
      grade: tiao_mu_6.favorcnt / 10,
      desc: tiao_mu_6.desc,
      source: 'kw',
    }))
  },
  filterList2(yuan_shi_shu_ju_2) {
    // console.log(rawData)
    const lie_biao = []
    const yi_yun_xu_lei_xing_zu = ['songlist', 'list', 'album']
    // digest: 5 = list, 8 = songlist, 13 = album, 4 = artist
    yuan_shi_shu_ju_2.forEach(tiao_mu_5 => {
      tiao_mu_5.list.forEach(tiao_mu_4 => {
        if (!yi_yun_xu_lei_xing_zu.includes(tiao_mu_4.type)) return
        lie_biao.push({
          play_count: tiao_mu_4.play_count && this.formatPlayCount(tiao_mu_4.listencnt),
          id: `digest-${tiao_mu_4.digest}__${tiao_mu_4.id}`,
          author: tiao_mu_4.uname,
          name: tiao_mu_4.name,
          total: tiao_mu_4.total,
          // time: item.publish_time,
          img: tiao_mu_4.img,
          grade: tiao_mu_4.favorcnt && tiao_mu_4.favorcnt / 10,
          desc: tiao_mu_4.desc,
          source: 'kw',
        })
      })
    })
    return lie_biao
  },

  getListDetailDigest8(biao_shi_10, ye_ma_7, chang_shi_shu_zi_4 = 0) {
    if (chang_shi_shu_zi_4 > 2) return Promise.reject(new Error('try max num'))

    const qing_qiu_dui_xiang_3 = httpFetch(this.getListDetailUrl(biao_shi_10, ye_ma_7))
    return qing_qiu_dui_xiang_3.promise.then(({ body: zheng_wen_4 }) => {
      if (zheng_wen_4.result !== 'ok') return this.getListDetail(biao_shi_10, ye_ma_7, ++chang_shi_shu_zi_4)
      return {
        list: this.filterListDetail(zheng_wen_4.musiclist),
        page: ye_ma_7,
        limit: zheng_wen_4.rn,
        total: zheng_wen_4.total,
        source: 'kw',
        info: {
          name: zheng_wen_4.title,
          img: zheng_wen_4.pic,
          desc: zheng_wen_4.info,
          author: zheng_wen_4.uname,
          play_count: this.formatPlayCount(zheng_wen_4.playnum),
        },
      }
    })
  },
  getListDetailDigest5Info(biao_shi_9, chang_shi_shu_zi_3 = 0) {
    if (chang_shi_shu_zi_3 > 2) return Promise.reject(new Error('try max num'))
    const qing_qiu_dui_xiang_2 = httpFetch(`http://qukudata.kuwo.cn/q.k?op=query&cont=ninfo&node=${biao_shi_9}&pn=0&rn=1&fmt=json&src=mbox&level=2`)
    return qing_qiu_dui_xiang_2.promise.then(({ statusCode: zhuang_tai_dai_ma, body: zheng_wen_3 }) => {
      if (zhuang_tai_dai_ma != 200 || !zheng_wen_3.child) return this.getListDetail(biao_shi_9, ++chang_shi_shu_zi_3)
      // console.log(body)
      return zheng_wen_3.child.length ? zheng_wen_3.child[0].sourceid : null
    })
  },
  getListDetailDigest5Music(biao_shi_8, ye_ma_6, chang_shi_shu_zi_2 = 0) {
    if (chang_shi_shu_zi_2 > 2) return Promise.reject(new Error('try max num'))
    const qing_qiu_dui_xiang = httpFetch(`http://nplserver.kuwo.cn/pl.svc?op=getlistinfo&pid=${biao_shi_8}&pn=${ye_ma_6 - 1}}&rn=${this.limit_song}&encode=utf-8&keyset=pl2012&identity=kuwo&pcmp4=1`)
    return qing_qiu_dui_xiang.promise.then(({ body: zheng_wen_2 }) => {
      // console.log(body)
      if (zheng_wen_2.result !== 'ok') return this.getListDetail(biao_shi_8, ye_ma_6, ++chang_shi_shu_zi_2)
      return {
        list: this.filterListDetail(zheng_wen_2.musiclist),
        page: ye_ma_6,
        limit: zheng_wen_2.rn,
        total: zheng_wen_2.total,
        source: 'kw',
        info: {
          name: zheng_wen_2.title,
          img: zheng_wen_2.pic,
          desc: zheng_wen_2.info,
          author: zheng_wen_2.uname,
          play_count: this.formatPlayCount(zheng_wen_2.playnum),
        },
      }
    })
  },
  async getListDetailDigest5(biao_shi_7, ye_ma_5, chong_shi_shu_zi_2) {
    const xiang_qing_biao_shi = await this.getListDetailDigest5Info(biao_shi_7, chong_shi_shu_zi_2)
    return this.getListDetailDigest5Music(xiang_qing_biao_shi, ye_ma_5, chong_shi_shu_zi_2)
  },

  filterBDListDetail(yuan_shi_lie_biao) {
    return yuan_shi_lie_biao.map(tiao_mu_3 => {
      let lei_xing_zu_2 = []
      let nei_bu_lei_xing_zu_2 = {}
      for (let xin_xi_3 of tiao_mu_3.audios) {
        xin_xi_3.size = xin_xi_3.size?.toLocaleUpperCase()
        switch (xin_xi_3.bitrate) {
          case '4000':
            lei_xing_zu_2.push({ type: 'flac24bit', size: xin_xi_3.size })
            nei_bu_lei_xing_zu_2.flac24bit = {
              size: xin_xi_3.size,
            }
            break
          case '2000':
            lei_xing_zu_2.push({ type: 'flac', size: xin_xi_3.size })
            nei_bu_lei_xing_zu_2.flac = {
              size: xin_xi_3.size,
            }
            break
          case '320':
            lei_xing_zu_2.push({ type: '320k', size: xin_xi_3.size })
            nei_bu_lei_xing_zu_2['320k'] = {
              size: xin_xi_3.size,
            }
            break
          case '128':
            lei_xing_zu_2.push({ type: '128k', size: xin_xi_3.size })
            nei_bu_lei_xing_zu_2['128k'] = {
              size: xin_xi_3.size,
            }
            break
        }
      }
      lei_xing_zu_2.reverse()

      return {
        singer: tiao_mu_3.artists.map(wen_ben_2 => wen_ben_2.name).join('、'),
        name: tiao_mu_3.name,
        albumName: tiao_mu_3.album,
        albumId: tiao_mu_3.albumId,
        songmid: tiao_mu_3.id,
        source: 'kw',
        interval: formatPlayTime(tiao_mu_3.duration),
        img: tiao_mu_3.albumPic,
        releaseDate: tiao_mu_3.releaseDate,
        lrc: null,
        otherSource: null,
        types: lei_xing_zu_2,
        _types: nei_bu_lei_xing_zu_2,
        typeUrl: {},
      }
    })
  },
  getReqId() {
    function fan_yi() {
      return (65536 * (1 + Math.random()) | 0).toString(16).substring(1)
    }
    return fan_yi() + fan_yi() + fan_yi() + fan_yi() + fan_yi() + fan_yi() + fan_yi() + fan_yi()
  },
  async getListDetailMusicListByBDListInfo(biao_shi_6, lai_yuan_3) {
    const { body: xin_xi_shu_ju_2 } = await httpFetch(`https://bd-api.kuwo.cn/api/service/playlist/info/${biao_shi_6}?reqId=${this.getReqId()}&source=${lai_yuan_3}`, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; WOW64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/86.0.4240.198 Safari/537.36',
        plat: 'h5',
      },
    }).promise.catch(() => ({ code: 0 }))

    if (xin_xi_shu_ju_2.code != 200) return null

    return {
      name: xin_xi_shu_ju_2.data.name,
      img: xin_xi_shu_ju_2.data.pic,
      desc: xin_xi_shu_ju_2.data.description,
      author: xin_xi_shu_ju_2.data.creatorName,
      play_count: xin_xi_shu_ju_2.data.playNum,
    }
  },
  async getListDetailMusicListByBDUserPub(biao_shi_5) {
    const { body: xin_xi_shu_ju } = await httpFetch(`https://bd-api.kuwo.cn/api/ucenter/users/pub/${biao_shi_5}?reqId=${this.getReqId()}`, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; WOW64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/86.0.4240.198 Safari/537.36',
        plat: 'h5',
      },
    }).promise.catch(() => ({ code: 0 }))

    if (xin_xi_shu_ju.code != 200) return null

    // console.log(infoData)
    return {
      name: xin_xi_shu_ju.data.userInfo.nickname + '喜欢的音乐',
      img: xin_xi_shu_ju.data.userInfo.headImg,
      desc: '',
      author: xin_xi_shu_ju.data.userInfo.nickname,
      play_count: '',
    }
  },
  async getListDetailMusicListByBDList(biao_shi_4, lai_yuan_2, ye_ma_4, chang_shi_shu_zi = 0) {
    const { body: lie_biao_shu_ju_2 } = await httpFetch(`https://bd-api.kuwo.cn/api/service/playlist/${biao_shi_4}/musicList?reqId=${this.getReqId()}&source=${lai_yuan_2}&pn=${ye_ma_4}&rn=${this.limit_song}`, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; WOW64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/86.0.4240.198 Safari/537.36',
        plat: 'h5',
      },
    }).promise.catch(() => {
      if (chang_shi_shu_zi > 2) return Promise.reject(new Error('try max num'))
      return this.getListDetailMusicListByBDList(biao_shi_4, lai_yuan_2, ye_ma_4, ++chang_shi_shu_zi)
    })

    if (lie_biao_shu_ju_2.code !== 200) return Promise.reject(new Error('failed'))

    return {
      list: this.filterBDListDetail(lie_biao_shu_ju_2.data.list),
      page: ye_ma_4,
      limit: lie_biao_shu_ju_2.data.pageSize,
      total: lie_biao_shu_ju_2.data.total,
      source: 'kw',
    }
  },
  async getListDetailMusicListByBD(biao_shi_3, ye_ma_3) {
    const yong_hu_id = /uid=(\d+)/.exec(biao_shi_3)?.[1]
    const lie_biao_shi = /playlistId=(\d+)/.exec(biao_shi_3)?.[1]
    const lai_yuan = /source=(\d+)/.exec(biao_shi_3)?.[1]
    if (!lie_biao_shi) return Promise.reject(new Error('failed'))

    const ren_wu = [this.getListDetailMusicListByBDList(lie_biao_shi, lai_yuan, ye_ma_3)]
    switch (lai_yuan) {
      case '4':
        ren_wu.push(this.getListDetailMusicListByBDListInfo(lie_biao_shi, lai_yuan))
        break
      case '5':
        ren_wu.push(this.getListDetailMusicListByBDUserPub(yong_hu_id ?? lie_biao_shi))
        break
    }
    const [lie_biao_shu_ju, xin_xi_2] = await Promise.all(ren_wu)
    lie_biao_shu_ju.info = xin_xi_2 ?? {
      name: '',
      img: '',
      desc: '',
      author: '',
      play_count: '',
    }
    // console.log(listData)
    return lie_biao_shu_ju
  },

  // 获取歌曲列表内的音乐
  getListDetail(biao_shi_2, ye_ma_2, chong_shi_shu_zi = 0) {
    // console.log(id)
    // https://h5app.kuwo.cn/m/bodian/collection.html?uid=000&playlistId=000&source=5&ownerId=000
    // https://h5app.kuwo.cn/m/bodian/collection.html?uid=000&playlistId=000&source=4&ownerId=
    if (/\/bodian\//.test(biao_shi_2)) return this.getListDetailMusicListByBD(biao_shi_2, ye_ma_2)
    if ((/[?&:/]/.test(biao_shi_2))) biao_shi_2 = biao_shi_2.replace(this.regExps.listDetailLink, '$1')
    else if (/^digest-/.test(biao_shi_2)) {
      let [bian_liang_digest, nei_bu_biao_shi] = biao_shi_2.split('__')
      bian_liang_digest = bian_liang_digest.replace('digest-', '')
      biao_shi_2 = nei_bu_biao_shi
      switch (bian_liang_digest) {
        case '8':
          break
        case '13': return album.getAlbumListDetail(biao_shi_2, ye_ma_2, chong_shi_shu_zi)
        case '5':
        default: return this.getListDetailDigest5(biao_shi_2, ye_ma_2, chong_shi_shu_zi)
      }
    }
    return this.getListDetailDigest8(biao_shi_2, ye_ma_2, chong_shi_shu_zi)
  },
  filterListDetail(yuan_shi_shu_ju) {
    // console.log(rawData)
    return yuan_shi_shu_ju.map(tiao_mu_2 => {
      let xin_xi_shu_zu = tiao_mu_2.N_MINFO.split(';')
      let lei_xing_zu = []
      let nei_bu_lei_xing_zu = {}
      for (let xin_xi of xin_xi_shu_zu) {
        xin_xi = xin_xi.match(this.regExps.mInfo)
        if (xin_xi) {
          switch (xin_xi[2]) {
            case '4000':
              lei_xing_zu.push({ type: 'flac24bit', size: xin_xi[4] })
              nei_bu_lei_xing_zu.flac24bit = {
                size: xin_xi[4].toLocaleUpperCase(),
              }
              break
            case '2000':
              lei_xing_zu.push({ type: 'flac', size: xin_xi[4] })
              nei_bu_lei_xing_zu.flac = {
                size: xin_xi[4].toLocaleUpperCase(),
              }
              break
            case '320':
              lei_xing_zu.push({ type: '320k', size: xin_xi[4] })
              nei_bu_lei_xing_zu['320k'] = {
                size: xin_xi[4].toLocaleUpperCase(),
              }
              break
            case '128':
              lei_xing_zu.push({ type: '128k', size: xin_xi[4] })
              nei_bu_lei_xing_zu['128k'] = {
                size: xin_xi[4].toLocaleUpperCase(),
              }
              break
          }
        }
      }
      lei_xing_zu.reverse()

      return {
        singer: formatSinger(decodeName(tiao_mu_2.artist)),
        name: decodeName(tiao_mu_2.name),
        albumName: decodeName(tiao_mu_2.album),
        albumId: tiao_mu_2.albumid,
        songmid: tiao_mu_2.id,
        source: 'kw',
        interval: formatPlayTime(parseInt(tiao_mu_2.duration)),
        img: null,
        lrc: null,
        otherSource: null,
        types: lei_xing_zu,
        _types: nei_bu_lei_xing_zu,
        typeUrl: {},
      }
    })
  },
  getTags() {
    return Promise.all([this.getTag(), this.getHotTag()]).then(([biao_qian_zu, re_men_biao_qian]) => ({ tags: biao_qian_zu, hotTag: re_men_biao_qian, source: 'kw' }))
  },
  getDetailPageUrl(biao_shi) {
    if ((/[?&:/]/.test(biao_shi))) biao_shi = biao_shi.replace(this.regExps.listDetailLink, '$1')
    else if (/^digest-/.test(biao_shi)) {
      let jie_guo = biao_shi.split('__')
      biao_shi = jie_guo[1]
    }
    return `http://www.kuwo.cn/playlist_detail/${biao_shi}`
  },

  search(wen_ben, ye_ma, xian_zhi = 20) {
    return httpFetch(`http://search.kuwo.cn/r.s?all=${encodeURIComponent(wen_ben)}&pn=${ye_ma - 1}&rn=${xian_zhi}&rformat=json&encoding=utf8&ver=mbox&vipver=MUSIC_8.7.7.0_BCS37&plat=pc&devid=28156413&ft=playlist&pay=0&needliveshow=0`)
      .promise.then(({ body: zheng_wen }) => {
        zheng_wen = objStr2JSON(zheng_wen)
        // console.log(body)
        return {
          list: zheng_wen.abslist.map(tiao_mu => {
            return {
              play_count: this.formatPlayCount(tiao_mu.playcnt),
              id: tiao_mu.playlistid,
              author: decodeName(tiao_mu.nickname),
              name: decodeName(tiao_mu.name),
              total: tiao_mu.songnum,
              // time: item.publish_time,
              img: tiao_mu.pic,
              desc: decodeName(tiao_mu.intro),
              source: 'kw',
            }
          }),
          limit: xian_zhi,
          total: parseInt(zheng_wen.TOTAL),
          source: 'kw',
        }
      })
  },
}

// getList
// getTags
// getListDetail

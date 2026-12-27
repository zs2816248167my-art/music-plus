import { httpFetch } from '../../request'
import { decodeName, formatPlayTime, sizeFormate, dateFormat, formatPlayCount } from '../../index'
import { formatSingerName } from '../utils'

const la_qu_lie_biao_xiang_qing = async(di_zhi_2, xuan_xiang, xin_hao_3) => {
  if (xin_hao_3?.aborted) throw new Error('已取消导入')
  const { promise: cheng_nuo, cancelHttp: qu_xiao_bian_liang_http } = httpFetch(di_zhi_2, xuan_xiang)
  if (!xin_hao_3) return cheng_nuo
  xin_hao_3.addEventListener('abort', qu_xiao_bian_liang_http)
  try {
    return await cheng_nuo
  } finally {
    xin_hao_3.removeEventListener('abort', qu_xiao_bian_liang_http)
  }
}

export default {
  _requestObj_tags: null,
  _requestObj_hotTags: null,
  _requestObj_list: null,
  limit_list: 36,
  limit_song: 100000,
  successCode: 0,
  sortList: [
    {
      name: '推荐',
      tid: 'recommend',
      id: '-1',
    },
    {
      name: '最热',
      tid: 'hot',
      id: '3',
    },
    {
      name: '最新',
      tid: 'new',
      id: '2',
    },
  ],
  regExps: {
    hotTagHtml: /class="c_bg_link js_tag_item" data-id="\w+">.+?<\/a>/g,
    hotTag: /data-id="(\w+)">(.+?)<\/a>/,

    // https://y.qq.com/n/yqq/playlist/7217720898.html
    // https://i.y.qq.com/n2/m/share/details/taoge.html?platform=11&appshare=android_qq&appversion=9050006&id=7217720898&ADTAG=qfshare
    listDetailLink: /\/playlist\/(\d+)/,
    listDetailLink2: /id=(\d+)/,
  },
  tagsUrl: 'https://u.y.qq.com/cgi-bin/musicu.fcg?loginUin=0&hostUin=0&format=json&inCharset=utf-8&outCharset=utf-8&notice=0&platform=wk_v15.json&needNewCode=0&data=%7B%22tags%22%3A%7B%22method%22%3A%22get_all_categories%22%2C%22param%22%3A%7B%22qq%22%3A%22%22%7D%2C%22module%22%3A%22playlist.PlaylistAllCategoriesServer%22%7D%7D',
  hotTagUrl: 'https://c.y.qq.com/node/pc/wk_v15/category_playlist.html',
  getListUrl(biao_shi_6, ye_ma_5) {
    biao_shi_6 = parseInt(biao_shi_6)
    return `https://u.y.qq.com/cgi-bin/musicu.fcg?loginUin=0&hostUin=0&format=json&inCharset=utf-8&outCharset=utf-8&notice=0&platform=wk_v15.json&needNewCode=0&data=${encodeURIComponent(JSON.stringify({
        comm: { cv: 1602, ct: 20 },
        playlist: {
          method: 'get_category_content',
          param: {
            titleid: biao_shi_6,
            caller: '0',
            category_id: biao_shi_6,
            size: this.limit_list,
            page: ye_ma_5 - 1,
            use_page: 1,
          },
          module: 'playlist.PlayListCategoryServer',
        },
        }))}`
    // return `https://u.y.qq.com/cgi-bin/musicu.fcg?loginUin=0&hostUin=0&format=json&inCharset=utf-8&outCharset=utf-8&data=${encodeURIComponent(JSON.stringify({
    //       comm: { cv: 1602, ct: 20 },
    //       playlist: {
    //         method: 'get_playlist_by_tag',
    //         param: { id: 10000000, sin: this.limit_list * (page - 1), size: this.limit_list, order: sortId, cur_page: page },
    //         module: 'playlist.PlayListPlazaServer',
    //       },
    //   }))}`
  },
  getListDetailUrl(biao_shi_5) {
    return `https://c.y.qq.com/qzone/fcg-bin/fcg_ucc_getcdinfo_byids_cp.fcg?type=1&json=1&utf8=1&onlysong=0&new_format=1&disstid=${biao_shi_5}&loginUin=0&hostUin=0&format=json&inCharset=utf8&outCharset=utf-8&notice=0&platform=yqq.json&needNewCode=0`
  },

  // http://nplserver.kuwo.cn/pl.svc?op=getlistinfo&pid=2849349915&pn=0&rn=100&encode=utf8&keyset=pl2012&identity=kuwo&pcmp4=1&vipver=MUSIC_9.0.5.0_W1&newver=1
  // 获取标签
  getTag(chang_shi_shu_zi_5 = 0) {
    if (this._requestObj_tags) this._requestObj_tags.cancelHttp()
    if (chang_shi_shu_zi_5 > 2) return Promise.reject(new Error('try max num'))
    this._requestObj_tags = httpFetch(this.tagsUrl)
    return this._requestObj_tags.promise.then(({ body: zheng_wen_7 }) => {
      if (zheng_wen_7.code !== this.successCode) return this.getTag(++chang_shi_shu_zi_5)
      return this.filterTagInfo(zheng_wen_7.tags.data.v_group)
    })
  },
  // 获取标签
  getHotTag(chang_shi_shu_zi_4 = 0) {
    if (this._requestObj_hotTags) this._requestObj_hotTags.cancelHttp()
    if (chang_shi_shu_zi_4 > 2) return Promise.reject(new Error('try max num'))
    this._requestObj_hotTags = httpFetch(this.hotTagUrl)
    return this._requestObj_hotTags.promise.then(({ statusCode: zhuang_tai_dai_ma_2, body: zheng_wen_6 }) => {
      if (zhuang_tai_dai_ma_2 !== 200) return this.getHotTag(++chang_shi_shu_zi_4)
      return this.filterInfoHotTag(zheng_wen_6)
    })
  },
  filterInfoHotTag(wang_ye) {
    let re_men_biao_qian_2 = wang_ye.match(this.regExps.hotTagHtml)
    const re_men_biao_qian_zu = []
    if (!re_men_biao_qian_2) return re_men_biao_qian_zu

    re_men_biao_qian_2.forEach(biao_qian_wang_ye => {
      let jie_guo_3 = biao_qian_wang_ye.match(this.regExps.hotTag)
      if (!jie_guo_3) return
      re_men_biao_qian_zu.push({
        id: parseInt(jie_guo_3[1]),
        name: jie_guo_3[2],
        source: 'tx',
      })
    })
    return re_men_biao_qian_zu
  },
  filterTagInfo(yuan_shi_lie_biao_2) {
    return yuan_shi_lie_biao_2.map(lei_xing => ({
      name: lei_xing.group_name,
      list: lei_xing.v_item.map(tiao_mu_3 => ({
        parent_id: lei_xing.group_id,
        parent_name: lei_xing.group_name,
        id: tiao_mu_3.id,
        name: tiao_mu_3.name,
        source: 'tx',
      })),
    }))
  },

  async getRecommendList(ye_ma_4) {
    const { body: zheng_wen_5 } = await httpFetch(
    `https://u.y.qq.com/cgi-bin/musicu.fcg?loginUin=0&hostUin=0&format=json&inCharset=utf-8&outCharset=utf-8&notice=0&platform=wk_v15.json&needNewCode=0&data=${encodeURIComponent(
      JSON.stringify({
        comm: { cv: 1602, ct: 20 },
        playlist: {
          module: 'music.playlist.PlaylistSquare',
          method: 'GetRecommendWhole',
          param: {
            IsReqFeed: true,
            FeedReq: {
              From: (ye_ma_4 - 1) * this.limit_list,
              Size: this.limit_list,
            },
          },
        },
      }),
    )}`,
    ).promise
    if (zheng_wen_5.code !== this.successCode) throw new Error('tx getRecommendList failed')
    return {
      list:
      zheng_wen_5.playlist.data.FeedRsp.List?.map(({ Playlist }) => ({
        play_count: formatPlayCount(Playlist.basic.play_cnt),
        id: String(Playlist.basic.tid),
        author: decodeName(Playlist.basic.creator.nick),
        name: decodeName(Playlist.basic.title),
        time: Playlist.basic.modify_time ? dateFormat(Playlist.basic.modify_time * 1000, 'Y-M-D') : '',
        img: Playlist.basic.cover.medium_url || Playlist.basic.cover.default_url,
        total: Playlist.basic.song_cnt,
        desc: decodeName(Playlist.basic.desc).replace(/<br>/g, '\n'),
        source: 'tx',
      })) || [],
      total: zheng_wen_5.playlist.data.FeedRsp.FromLimit,
      limit: this.limit_list,
      page: ye_ma_4,
      source: 'tx',
    }
  },

  // 获取列表数据
  getList(pai_xu_biao_shi, biao_qian_biao_shi, ye_ma_3, chang_shi_shu_zi_3 = 0) {
    // Catalog and homepage can request different pages concurrently.
    if (chang_shi_shu_zi_3 > 2) return Promise.reject(new Error('try max num'))
    if (!biao_qian_biao_shi) {
      if (!biao_qian_biao_shi && pai_xu_biao_shi == -1) return this.getRecommendList(ye_ma_3)
      biao_qian_biao_shi = pai_xu_biao_shi
    }
    this._requestObj_list = httpFetch(
      this.getListUrl(biao_qian_biao_shi, ye_ma_3),
    )
    // console.log(this.getListUrl(sortId, tagId, page))
    return this._requestObj_list.promise.then(({ body: zheng_wen_4 }) => {
      if (zheng_wen_4.code !== this.successCode) return this.getList(pai_xu_biao_shi, biao_qian_biao_shi, ye_ma_3, ++chang_shi_shu_zi_3)
      return this.filterList(zheng_wen_4.playlist.data, ye_ma_3)
    })
  },

  // filterList(data, page) {
  //   return {
  //     list: data.v_playlist.map(item => ({
  //       play_count: formatPlayCount(item.access_num),
  //       id: String(item.tid),
  //       author: item.creator_info.nick,
  //       name: item.title,
  //       time: item.modify_time ? dateFormat(item.modify_time * 1000, 'Y-M-D') : '',
  //       img: item.cover_url_medium,
  //       // grade: item.favorcnt / 10,
  //       total: item.song_ids?.length,
  //       desc: decodeName(item.desc).replace(/<br>/g, '\n'),
  //       source: 'tx',
  //     })),
  //     total: data.total,
  //     page,
  //     limit: this.limit_list,
  //     source: 'tx',
  //   }
  // },
  filterList({ content: nei_rong }, ye_ma_2) {
    // console.log(content.v_item)
    return {
      list: nei_rong.v_item.map(({ basic: bian_liang_basic }) => ({
        play_count: formatPlayCount(bian_liang_basic.play_cnt),
        id: String(bian_liang_basic.tid),
        author: bian_liang_basic.creator.nick,
        name: bian_liang_basic.title,
        // time: basic.publish_time,
        img: bian_liang_basic.cover.medium_url || bian_liang_basic.cover.default_url,
        // grade: basic.favorcnt / 10,
        desc: decodeName(bian_liang_basic.desc).replace(/<br>/g, '\n'),
        source: 'tx',
      })),
      total: nei_rong.total_cnt,
      page: ye_ma_2,
      limit: this.limit_list,
      source: 'tx',
    }
  },

  async handleParseId(lian_jie, chong_shi_shu_zi_2 = 0) {
    if (chong_shi_shu_zi_2 > 2) return Promise.reject(new Error('link try max num'))

    const qing_qiu_dui_xiang_lie_biao_xiang_qing_lian_jie = httpFetch(lian_jie)
    const { url: di_zhi, statusCode: zhuang_tai_dai_ma } = await qing_qiu_dui_xiang_lie_biao_xiang_qing_lian_jie.promise
    // console.log(headers)
    if (zhuang_tai_dai_ma > 400) return this.handleParseId(lian_jie, ++chong_shi_shu_zi_2)
    return di_zhi
  },

  async getListId(biao_shi_4) {
    if ((/[?&:/]/.test(biao_shi_4))) {
      if (!this.regExps.listDetailLink.test(biao_shi_4)) {
        biao_shi_4 = await this.handleParseId(biao_shi_4)
      }
      let jie_guo_2 = this.regExps.listDetailLink.exec(biao_shi_4)
      if (!jie_guo_2) {
        jie_guo_2 = this.regExps.listDetailLink2.exec(biao_shi_4)
        if (!jie_guo_2) throw new Error('failed')
      }
      biao_shi_4 = jie_guo_2[1]
      // console.log(id)
    }
    return biao_shi_4
  },
  // 获取歌曲列表内的音乐
  /** @param {AbortSignal} [xin_hao_2] */
  async getListDetail2(biao_shi_3, chang_shi_shu_zi_2 = 0, xin_hao_2) {
    if (chang_shi_shu_zi_2 > 2) return Promise.reject(new Error('try max num'))

    const { body: zheng_wen_3 } = await la_qu_lie_biao_xiang_qing('https://u.y.qq.com/cgi-bin/musicu.fcg', {
      method: 'post',
      headers: {
        Origin: 'https://y.qq.com',
        Referer: `https://y.qq.com/n/yqq/playsquare/${biao_shi_3}.html`,
      },
      body: {
        comm: {
          cv: 4747474,
          ct: 24,
          format: 'json',
          inCharset: 'utf-8',
          outCharset: 'utf-8',
          platform: 'yqq.json',
          needNewCode: 1,
          uin: 0,
        },
        req_1: {
          module: 'music.srfDissInfo.aiDissInfo',
          method: 'uniform_get_Dissinfo',
          param: {
            disstid: parseInt(biao_shi_3),
            userinfo: 1,
            tag: 1,
            orderlist: 1,
            song_begin: 0,
            song_num: this.limit_song,
            onlysonglist: 0,
            enc_host_uin: '',
          },
        },
      },
    }, xin_hao_2)
    if (zheng_wen_3.code !== this.successCode) return this.getListDetail2(biao_shi_3, ++chang_shi_shu_zi_2, xin_hao_2)
    if (zheng_wen_3.req_1.code !== this.successCode) throw new Error('failed')

    const jie_guo = zheng_wen_3.req_1.data
    const bian_liang_dirinfo = jie_guo.dirinfo
    return {
      list: this.filterListDetail(jie_guo.songlist),
      page: 1,
      limit: this.limit_song,
      total: jie_guo.total_song_num,
      source: 'tx',
      info: {
        name: bian_liang_dirinfo.title,
        img: bian_liang_dirinfo.picurl,
        desc: decodeName(bian_liang_dirinfo.desc ?? '').replace(/<br>/g, '\n'),
        author: bian_liang_dirinfo.host_nick,
        play_count: formatPlayCount(bian_liang_dirinfo.listennum),
      },
    }
  },
  // 获取歌曲列表内的音乐
  /** @param {AbortSignal} [xin_hao] */
  async getListDetail(biao_shi_2, chang_shi_shu_zi = 0, xin_hao) {
    if (chang_shi_shu_zi > 2) return Promise.reject(new Error('try max num'))

    biao_shi_2 = await this.getListId(biao_shi_2)

    const { body: zheng_wen_2 } = await la_qu_lie_biao_xiang_qing(this.getListDetailUrl(biao_shi_2), {
      headers: {
        Origin: 'https://y.qq.com',
        Referer: `https://y.qq.com/n/yqq/playsquare/${biao_shi_2}.html`,
      },
    }, xin_hao)

    if (zheng_wen_2.code !== this.successCode) return this.getListDetail(biao_shi_2, ++chang_shi_shu_zi, xin_hao)
    if (zheng_wen_2.subcode !== this.successCode || !zheng_wen_2.cdlist) return this.getListDetail2(biao_shi_2, 0, xin_hao)
    const bian_liang_cdlist = zheng_wen_2.cdlist[0]
    return {
      list: this.filterListDetail(bian_liang_cdlist.songlist),
      page: 1,
      limit: bian_liang_cdlist.songlist.length + 1,
      total: bian_liang_cdlist.songlist.length,
      source: 'tx',
      info: {
        name: bian_liang_cdlist.dissname,
        img: bian_liang_cdlist.logo,
        desc: decodeName(bian_liang_cdlist.desc).replace(/<br>/g, '\n'),
        author: bian_liang_cdlist.nickname,
        play_count: formatPlayCount(bian_liang_cdlist.visitnum),
      },
    }
  },
  filterListDetail(yuan_shi_lie_biao) {
    // console.log(rawList)
    return yuan_shi_lie_biao.map(tiao_mu_2 => {
      let lei_xing_zu = []
      let nei_bu_lei_xing_zu = {}
      if (tiao_mu_2.file.size_128mp3 !== 0) {
        let da_xiao_4 = sizeFormate(tiao_mu_2.file.size_128mp3)
        lei_xing_zu.push({ type: '128k', size: da_xiao_4 })
        nei_bu_lei_xing_zu['128k'] = {
          size: da_xiao_4,
        }
      }
      if (tiao_mu_2.file.size_320mp3 !== 0) {
        let da_xiao_3 = sizeFormate(tiao_mu_2.file.size_320mp3)
        lei_xing_zu.push({ type: '320k', size: da_xiao_3 })
        nei_bu_lei_xing_zu['320k'] = {
          size: da_xiao_3,
        }
      }
      if (tiao_mu_2.file.size_flac !== 0) {
        let da_xiao_2 = sizeFormate(tiao_mu_2.file.size_flac)
        lei_xing_zu.push({ type: 'flac', size: da_xiao_2 })
        nei_bu_lei_xing_zu.flac = {
          size: da_xiao_2,
        }
      }
      if (tiao_mu_2.file.size_hires !== 0) {
        let da_xiao = sizeFormate(tiao_mu_2.file.size_hires)
        lei_xing_zu.push({ type: 'flac24bit', size: da_xiao })
        nei_bu_lei_xing_zu.flac24bit = {
          size: da_xiao,
        }
      }
      // types.reverse()
      return {
        singer: formatSingerName(tiao_mu_2.singer, 'name'),
        name: tiao_mu_2.title,
        albumName: tiao_mu_2.album.name,
        albumId: tiao_mu_2.album.mid,
        source: 'tx',
        interval: formatPlayTime(tiao_mu_2.interval),
        songId: tiao_mu_2.id,
        albumMid: tiao_mu_2.album.mid,
        strMediaMid: tiao_mu_2.file.media_mid,
        songmid: tiao_mu_2.mid,
        img: (tiao_mu_2.album.name === '' || tiao_mu_2.album.name === '空')
          ? tiao_mu_2.singer?.length ? `https://y.gtimg.cn/music/photo_new/T001R500x500M000${tiao_mu_2.singer[0].mid}.jpg` : ''
          : `https://y.gtimg.cn/music/photo_new/T002R500x500M000${tiao_mu_2.album.mid}.jpg`,
        lrc: null,
        otherSource: null,
        types: lei_xing_zu,
        _types: nei_bu_lei_xing_zu,
        typeUrl: {},
      }
    })
  },
  getTags() {
    return Promise.all([this.getTag(), this.getHotTag()]).then(([biao_qian_zu, re_men_biao_qian]) => ({ tags: biao_qian_zu, hotTag: re_men_biao_qian, source: 'tx' }))
  },

  async getDetailPageUrl(biao_shi) {
    biao_shi = await this.getListId(biao_shi)

    return `https://y.qq.com/n/ryqq/playlist/${biao_shi}`
  },

  search(wen_ben, ye_ma, xian_zhi = 20, chong_shi_shu_zi = 0) {
    if (chong_shi_shu_zi > 5) throw new Error('max retry')
    return httpFetch(`http://c.y.qq.com/soso/fcgi-bin/client_music_search_songlist?page_no=${ye_ma - 1}&num_per_page=${xian_zhi}&format=json&query=${encodeURIComponent(wen_ben)}&remoteplace=txt.yqq.playlist&inCharset=utf8&outCharset=utf-8`, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; MSIE 9.0; Windows NT 6.1; WOW64; Trident/5.0)',
        Referer: 'http://y.qq.com/portal/search.html',
      },
    })
      .promise.then(({ body: zheng_wen }) => {
        if (zheng_wen.code != 0) return this.search(wen_ben, ye_ma, xian_zhi, ++chong_shi_shu_zi)
        // console.log(body.data.list)
        return {
          list: zheng_wen.data.list.map(tiao_mu => {
            return {
              play_count: formatPlayCount(tiao_mu.listennum),
              id: String(tiao_mu.dissid),
              author: decodeName(tiao_mu.creator.name),
              name: decodeName(tiao_mu.dissname),
              time: dateFormat(tiao_mu.createtime, 'Y-M-D'),
              img: tiao_mu.imgurl,
              // grade: item.favorcnt / 10,
              total: tiao_mu.song_count,
              desc: decodeName(decodeName(tiao_mu.introduction)).replace(/<br>/g, '\n'),
              source: 'tx',
            }
          }),
          limit: xian_zhi,
          total: zheng_wen.data.sum,
          source: 'tx',
        }
      })
  },
}

// getList
// getTags
// getListDetail

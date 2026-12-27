import { httpFetch } from '../../request'
import { decodeName, formatPlayTime, sizeFormate, dateFormat, formatPlayCount } from '../../index'
import infSign from './vendors/infSign.min'
import { signatureParams } from './util'

const chu_li_bian_liang_signature = (biao_shi_10, ye_ma_14, xian_zhi_7) => new Promise((resolve, reject) => {
  infSign({ appid: 1058, type: 0, module: 'playlist', page: ye_ma_14, pagesize: xian_zhi_7, specialid: biao_shi_10 }, null, {
    useH5: !0,
    isCDN: !0,
    callback(suo_yin_2) {
      resolve(suo_yin_2.signature)
    },
  })
})

export default {
  _requestObj_tags: null,
  _requestObj_listInfo: null,
  _requestObj_list: null,
  _requestObj_listRecommend: null,
  listDetailLimit: 10000,
  currentTagInfo: {
    id: undefined,
    info: undefined,
  },
  sortList: [
    {
      name: '推荐',
      tid: 'recommend',
      id: '5',
    },
    {
      name: '最热',
      tid: 'hot',
      id: '6',
    },
    {
      name: '最新',
      tid: 'new',
      id: '7',
    },
    {
      name: '热藏',
      tid: 'hot_collect',
      id: '3',
    },
    {
      name: '飙升',
      tid: 'rise',
      id: '8',
    },
  ],
  cache: new Map(),
  regExps: {
    listData: /global\.data = (\[.+\]);/,
    listInfo: /global = {[\s\S]+?name: "(.+)"[\s\S]+?pic: "(.+)"[\s\S]+?};/,
    // https://www.kugou.com/yy/special/single/1067062.html
    listDetailLink: /^.+\/(\d+)\.html(?:\?.*|&.*$|#.*$|$)/,
  },
  // async getGlobalSpecialId(specialId) {
  //   return httpFetch(`http://mobilecdnbj.kugou.com/api/v5/special/info?specialid=${specialId}`, {
  //     headers: {
  //       'User-Agent': 'Mozilla/5.0 (Linux; Android 10; HLK-AL00) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/104.0.5112.102 Mobile Safari/537.36 EdgA/104.0.1293.70',
  //     },
  //   }).promise.then(({ body }) => {
  //     // console.log(body)
  //     if (!body.data.global_specialid) Promise.reject(new Error('Failed to get global collection id.'))
  //     return body.data.global_specialid
  //   })
  // },
  // async getListInfoBySpecialId(special_id, retry = 0) {
  //   if (++retry > 2) throw new Error('failed')
  //   return httpFetch(`https://m.kugou.com/plist/list/${special_id}/?json=true`, {
  //     headers: {
  //       'User-Agent': 'Mozilla/5.0 (Linux; Android 10; HLK-AL00) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/104.0.5112.102 Mobile Safari/537.36 EdgA/104.0.1293.70',
  //     },
  //     follow_max: 2,
  //   }).promise.then(({ body }) => {
  //     // console.log(body)
  //     if (!body.info.list) return this.getListInfoBySpecialId(special_id, retry)
  //     let listinfo = body.info.list
  //     return {
  //       listInfo: {
  //         name: listinfo.specialname,
  //         image: listinfo.imgurl.replace('{size}', '150'),
  //         intro: listinfo.intro,
  //         author: listinfo.nickname,
  //         playcount: listinfo.playcount,
  //         total: listinfo.songcount,
  //       },
  //       globalSpecialId: listinfo.global_specialid,
  //     }
  //   })
  // },
  // async getSongListDetailByGlobalSpecialId(id, page, limit = 100, retry = 0) {
  //   if (++retry > 2) throw new Error('failed')
  //   console.log(id)
  //   const params = `specialid=0&need_sort=1&module=CloudMusic&clientver=11409&pagesize=${limit}&global_collection_id=${id}&userid=0&page=${page}&type=1&area_code=1&appid=1005`
  //   return httpFetch(`http://pubsongscdn.tx.kugou.com/v2/get_other_list_file?${params}&signature=${signatureParams(params)}`).promise.then(({ body }) => {
  //     // console.log(body)
  //     if (body.data?.info == null) return this.getSongListDetailByGlobalSpecialId(id, page, limit, retry)
  //     return body.data.info
  //   })
  // },
  parseHtmlDesc(wang_ye) {
    const qian_zhui = '<div class="pc_specail_text pc_singer_tab_content" id="specailIntroduceWrap">'
    let suo_yin = wang_ye.indexOf(qian_zhui)
    if (suo_yin < 0) return null
    const bian_liang_after_zi_fu_chuan = wang_ye.substring(suo_yin + qian_zhui.length)
    suo_yin = bian_liang_after_zi_fu_chuan.indexOf('</div>')
    if (suo_yin < 0) return null
    return decodeName(bian_liang_after_zi_fu_chuan.substring(0, suo_yin))
  },
  async getListDetailBySpecialId(biao_shi_9, ye_ma_13, chang_shi_shu_zi_5 = 0) {
    if (chang_shi_shu_zi_5 > 2) throw new Error('try max num')

    const { body: zheng_wen_10 } = await httpFetch(this.getSongListDetailUrl(biao_shi_9)).promise
    let lie_biao_shu_ju = zheng_wen_10.match(this.regExps.listData)
    let lie_biao_xin_xi_4 = zheng_wen_10.match(this.regExps.listInfo)
    if (!lie_biao_shu_ju) return this.getListDetailBySpecialId(biao_shi_9, ye_ma_13, ++chang_shi_shu_zi_5)
    let lie_biao_11 = await this.getMusicInfos(JSON.parse(lie_biao_shu_ju[1]))
    // listData = this.filterData(JSON.parse(listData[1]))
    let ming_cheng_2
    let tu_pian
    if (lie_biao_xin_xi_4) {
      ming_cheng_2 = lie_biao_xin_xi_4[1]
      tu_pian = lie_biao_xin_xi_4[2]
    }
    let miao_shu = this.parseHtmlDesc(zheng_wen_10)


    return {
      list: lie_biao_11,
      page: 1,
      limit: 10000,
      total: lie_biao_11.length,
      source: 'kg',
      info: {
        name: ming_cheng_2,
        img: tu_pian,
        desc: miao_shu,
        // author: body.result.info.userinfo.username,
        // play_count: formatPlayCount(body.result.listen_num),
      },
    }

    // const globalSpecialId = await this.getGlobalSpecialId(id)
    // const limit = 100
    // const listData = await this.getSongListDetailByGlobalSpecialId(globalSpecialId, page, limit)
    // if (!Array.isArray(listData))
    // return this.getUserListDetail2(globalSpecialId)
    // return {
    //   list: this.filterDatav9(listData),
    //   page,
    //   limit,
    //   total: listInfo.total,
    //   source: 'kg',
    //   info: {
    //     name: listInfo.name,
    //     img: listInfo.image,
    //     desc: listInfo.intro,
    //     author: listInfo.author,
    //     play_count: formatPlayCount(listInfo.playcount),
    //   },
    // }
  },
  getInfoUrl(biao_qian_biao_shi_5) {
    return biao_qian_biao_shi_5
      ? `http://www2.kugou.kugou.com/yueku/v9/special/getSpecial?is_smarty=1&cdn=cdn&t=5&c=${biao_qian_biao_shi_5}`
      : 'http://www2.kugou.kugou.com/yueku/v9/special/getSpecial?is_smarty=1&'
  },
  getSongListUrl(pai_xu_biao_shi_3, biao_qian_biao_shi_4, ye_ma_12) {
    if (biao_qian_biao_shi_4 == null) biao_qian_biao_shi_4 = ''
    return `http://www2.kugou.kugou.com/yueku/v9/special/getSpecial?is_ajax=1&cdn=cdn&t=${pai_xu_biao_shi_3}&c=${biao_qian_biao_shi_4}&p=${ye_ma_12}`
  },
  getSongListDetailUrl(biao_shi_8) {
    return `http://www2.kugou.kugou.com/yueku/v9/special/single/${biao_shi_8}-5-9999.html`
  },

  filterInfoHotTag(yuan_shi_shu_ju_3) {
    const jie_guo_8 = []
    if (yuan_shi_shu_ju_3.status !== 1) return jie_guo_8
    for (const jian_ming_2 of Object.keys(yuan_shi_shu_ju_3.data)) {
      let biao_qian_2 = yuan_shi_shu_ju_3.data[jian_ming_2]
      jie_guo_8.push({
        id: biao_qian_2.special_id,
        name: biao_qian_2.special_name,
        source: 'kg',
      })
    }
    return jie_guo_8
  },
  filterTagInfo(yuan_shi_shu_ju_2) {
    const jie_guo_7 = []
    for (const ming_cheng of Object.keys(yuan_shi_shu_ju_2)) {
      jie_guo_7.push({
        name: ming_cheng,
        list: yuan_shi_shu_ju_2[ming_cheng].data.map(biao_qian => ({
          parent_id: biao_qian.parent_id,
          parent_name: biao_qian.pname,
          id: biao_qian.id,
          name: biao_qian.name,
          source: 'kg',
        })),
      })
    }
    return jie_guo_7
  },

  getSongList(pai_xu_biao_shi_2, biao_qian_biao_shi_3, ye_ma_11, chang_shi_shu_zi_4 = 0) {
    if (this._requestObj_list) this._requestObj_list.cancelHttp()
    if (chang_shi_shu_zi_4 > 2) return Promise.reject(new Error('try max num'))
    this._requestObj_list = httpFetch(
      this.getSongListUrl(pai_xu_biao_shi_2, biao_qian_biao_shi_3, ye_ma_11),
    )
    return this._requestObj_list.promise.then(({ body: zheng_wen_9 }) => {
      if (!zheng_wen_9 || zheng_wen_9.status !== 1) return this.getSongList(pai_xu_biao_shi_2, biao_qian_biao_shi_3, ye_ma_11, ++chang_shi_shu_zi_4)
      return this.filterList(zheng_wen_9.special_db)
    })
  },
  getSongListRecommend(chang_shi_shu_zi_3 = 0) {
    if (this._requestObj_listRecommend) this._requestObj_listRecommend.cancelHttp()
    if (chang_shi_shu_zi_3 > 2) return Promise.reject(new Error('try max num'))
    this._requestObj_listRecommend = httpFetch(
      'http://everydayrec.service.kugou.com/guess_special_recommend',
      {
        method: 'post',
        headers: {
          'User-Agent': 'KuGou2012-8275-web_browser_event_handler',
        },
        body: {
          appid: 1001,
          clienttime: 1566798337219,
          clientver: 8275,
          key: 'f1f93580115bb106680d2375f8032d96',
          mid: '21511157a05844bd085308bc76ef3343',
          platform: 'pc',
          userid: '262643156',
          return_min: 6,
          return_max: 15,
        },
      },
    )
    return this._requestObj_listRecommend.promise.then(({ body: zheng_wen_8 }) => {
      if (zheng_wen_8.status !== 1) return this.getSongListRecommend(++chang_shi_shu_zi_3)
      return this.filterList(zheng_wen_8.data.special_list)
    })
  },
  filterList(yuan_shi_shu_ju) {
    return yuan_shi_shu_ju.map(tiao_mu_5 => ({
      play_count: tiao_mu_5.total_play_count || formatPlayCount(tiao_mu_5.play_count),
      id: 'id_' + tiao_mu_5.specialid,
      author: tiao_mu_5.nickname,
      name: tiao_mu_5.specialname,
      time: dateFormat(tiao_mu_5.publish_time || tiao_mu_5.publishtime, 'Y-M-D'),
      img: tiao_mu_5.img || tiao_mu_5.imgurl,
      total: tiao_mu_5.songcount,
      grade: tiao_mu_5.grade,
      desc: tiao_mu_5.intro,
      source: 'kg',
    }))
  },

  async createHttp(di_zhi_2, xuan_xiang, chong_shi_shu_zi_2 = 0) {
    if (chong_shi_shu_zi_2 > 2) throw new Error('try max num')
    let jie_guo_6
    xuan_xiang.cache = 'default'
    try {
      jie_guo_6 = await httpFetch(di_zhi_2, xuan_xiang).promise
    } catch (cuo_wu) {
      console.log(cuo_wu)
      return this.createHttp(di_zhi_2, xuan_xiang, ++chong_shi_shu_zi_2)
    }
    // console.log(result.statusCode, result.body)
    if (jie_guo_6.statusCode !== 200 ||
      (
        (jie_guo_6.body.error_code !== undefined
          ? jie_guo_6.body.error_code
          : jie_guo_6.body.errcode !== undefined
            ? jie_guo_6.body.errcode
            : jie_guo_6.body.err_code
        ) !== 0)
    ) return this.createHttp(di_zhi_2, xuan_xiang, ++chong_shi_shu_zi_2)
    if (jie_guo_6.body.data) return jie_guo_6.body.data
    if (Array.isArray(jie_guo_6.body.info)) return jie_guo_6.body
    return jie_guo_6.body.info
  },

  createTask(ha_xi_zu_2) {
    let shu_ju_6 = {
      area_code: '1',
      show_privilege: 1,
      show_album_info: '1',
      is_publish: '',
      appid: 1005,
      clientver: 11451,
      mid: '1',
      dfid: '-',
      clienttime: Date.now(),
      key: 'OIlwieks28dk2k092lksi2UIkp',
      fields: 'album_info,author_name,audio_info,ori_audio_name,base,songname',
    }
    let lie_biao_10 = ha_xi_zu_2
    let ren_wu_zu_5 = []
    while (lie_biao_10.length) {
      ren_wu_zu_5.push(Object.assign({ data: lie_biao_10.slice(0, 100) }, shu_ju_6))
      if (lie_biao_10.length < 100) break
      lie_biao_10 = lie_biao_10.slice(100)
    }
    let di_zhi = 'http://gateway.kugou.com/v2/album_audio/audio'
    return ren_wu_zu_5.map(ren_wu => this.createHttp(di_zhi, {
      method: 'POST',
      body: ren_wu,
      headers: {
        'KG-THash': '13a3164',
        'KG-RC': '1',
        'KG-Fake': '0',
        'KG-RF': '00869891',
        'User-Agent': 'Android712-AndroidPhone-11451-376-0-FeeCacheUpdate-wifi',
        'x-router': 'kmr.service.kugou.com',
      },
    }).then(shu_ju_5 => shu_ju_5.map(wen_ben_2 => wen_ben_2[0])))
  },
  async getMusicInfos(lie_biao_9) {
    return this.filterData2(
      await Promise.all(
        this.createTask(
          this.deDuplication(lie_biao_9)
            .map(tiao_mu_4 => ({ hash: tiao_mu_4.hash })),
        ))
        .then(([...shu_ju_zu_5]) => shu_ju_zu_5.flat()))
  },

  async getUserListDetailByCode(biao_shi_7) {
    const ge_qu_xin_xi_4 = await this.createHttp('http://t.kugou.com/command/', {
      method: 'POST',
      headers: {
        'KG-RC': 1,
        'KG-THash': 'network_super_call.cpp:3676261689:379',
        'User-Agent': '',
      },
      body: { appid: 1001, clientver: 9020, mid: '21511157a05844bd085308bc76ef3343', clienttime: 640612895, key: '36164c4015e704673c588ee202b9ecb8', data: biao_shi_7 },
    })
    // console.log(songInfo)
    // type 1单曲，2歌单，3电台，4酷狗码，5别人的播放队列
    let ge_qu_lie_biao
    let xin_xi_7 = ge_qu_xin_xi_4.info
    switch (xin_xi_7.type) {
      case 2:
        if (!xin_xi_7.global_collection_id) return this.getListDetailBySpecialId(xin_xi_7.id)
        break

      default:
        break
    }
    if (xin_xi_7.global_collection_id) return this.getUserListDetail2(xin_xi_7.global_collection_id)
    if (xin_xi_7.userid != null) {
      ge_qu_lie_biao = await this.createHttp('http://www2.kugou.kugou.com/apps/kucodeAndShare/app/', {
        method: 'POST',
        headers: {
          'KG-RC': 1,
          'KG-THash': 'network_super_call.cpp:3676261689:379',
          'User-Agent': '',
        },
        body: { appid: 1001, clientver: 9020, mid: '21511157a05844bd085308bc76ef3343', clienttime: 640612895, key: '36164c4015e704673c588ee202b9ecb8', data: { id: xin_xi_7.id, type: 3, userid: xin_xi_7.userid, collect_type: 0, page: 1, pagesize: xin_xi_7.count } },
      })
      // console.log(songList)
    }
    let lie_biao_8 = await this.getMusicInfos(ge_qu_lie_biao || ge_qu_xin_xi_4.list)
    return {
      list: lie_biao_8,
      page: 1,
      limit: xin_xi_7.count,
      total: lie_biao_8.length,
      source: 'kg',
      info: {
        name: xin_xi_7.name,
        img: (xin_xi_7.img_size && xin_xi_7.img_size.replace('{size}', 240)) || xin_xi_7.img,
        // desc: body.result.info.list_desc,
        author: xin_xi_7.username,
        // play_count: formatPlayCount(info.count),
      },
    }
  },

  async getUserListDetail3(bian_liang_chain_6, ye_ma_10) {
    const ge_qu_xin_xi_3 = await this.createHttp(`http://m.kugou.com/schain/transfer?pagesize=${this.listDetailLimit}&chain=${bian_liang_chain_6}&su=1&page=${ye_ma_10}&n=0.7928855356604456`, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 9_1 like Mac OS X) AppleWebKit/601.1.46 (KHTML, like Gecko) Version/9.0 Mobile/13B143 Safari/601.1',
      },
    })
    if (!ge_qu_xin_xi_3.list) {
      if (ge_qu_xin_xi_3.global_collection_id) {
        return this.getListDetailByGcidChain(ge_qu_xin_xi_3.global_collection_id, bian_liang_chain_6)
          .catch(() => this.getUserListDetail2(ge_qu_xin_xi_3.global_collection_id))
      } else return this.getUserListDetail4(ge_qu_xin_xi_3, bian_liang_chain_6, ye_ma_10).catch(() => this.getUserListDetail5(bian_liang_chain_6))
    }
    let lie_biao_7 = await this.getMusicInfos(ge_qu_xin_xi_3.list)
    // console.log(info, songInfo)
    return {
      list: lie_biao_7,
      page: 1,
      limit: this.listDetailLimit,
      total: lie_biao_7.length,
      source: 'kg',
      info: {
        name: ge_qu_xin_xi_3.info.name,
        img: ge_qu_xin_xi_3.info.img,
        // desc: body.result.info.list_desc,
        author: ge_qu_xin_xi_3.info.username,
        // play_count: formatPlayCount(info.count),
      },
    }
  },

  deDuplication(shu_ju_zu_4) {
    let biao_shi_zu_2 = new Set()
    return shu_ju_zu_4.filter(({ hash: ha_xi }) => {
      if (biao_shi_zu_2.has(ha_xi)) return false
      biao_shi_zu_2.add(ha_xi)
      return true
    })
  },

  async decodeGcid(bian_liang_gcid_3) {
    const can_shu_5 = 'dfid=-&appid=1005&mid=0&clientver=20109&clienttime=640612895&uuid=-'
    const zheng_wen_7 = {
      ret_info: 1,
      data: [
        {
          id: bian_liang_gcid_3,
          id_type: 2,
        },
      ],
    }
    const jie_guo_5 = await this.createHttp(`https://t.kugou.com/v1/songlist/batch_decode?${can_shu_5}&signature=${signatureParams(can_shu_5, 'android', JSON.stringify(zheng_wen_7))}`, {
      method: 'POST',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Linux; Android 10; HUAWEI HMA-AL00) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/83.0.4103.106 Mobile Safari/537.36',
        Referer: 'https://m.kugou.com/',
      },
      body: zheng_wen_7,
    })
    return jie_guo_5.list[0].global_collection_id
  },

  async getUserListDetailByLink({ info: xin_xi_6 }, lian_jie_3) {
    let lie_biao_xin_xi_3 = xin_xi_6['0']
    let zong_shu_2 = lie_biao_xin_xi_3.count
    let ren_wu_zu_4 = []
    let ye_ma_9 = 0
    while (zong_shu_2) {
      const xian_zhi_6 = zong_shu_2 > 90 ? 90 : zong_shu_2
      zong_shu_2 -= xian_zhi_6
      ye_ma_9 += 1
      ren_wu_zu_4.push(this.createHttp(lian_jie_3.replace(/pagesize=\d+/, 'pagesize=' + xian_zhi_6).replace(/page=\d+/, 'page=' + ye_ma_9), {
        headers: {
          'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 9_1 like Mac OS X) AppleWebKit/601.1.46 (KHTML, like Gecko) Version/9.0 Mobile/13B143 Safari/601.1',
          Referer: lian_jie_3,
        },
      }).then(shu_ju_4 => shu_ju_4.list.info))
    }
    let jie_guo_4 = await Promise.all(ren_wu_zu_4).then(([...shu_ju_zu_3]) => shu_ju_zu_3.flat())
    jie_guo_4 = await this.getMusicInfos(jie_guo_4)
    // console.log(result)
    return {
      list: jie_guo_4,
      page: ye_ma_9,
      limit: this.listDetailLimit,
      total: jie_guo_4.length,
      source: 'kg',
      info: {
        name: lie_biao_xin_xi_3.name,
        img: lie_biao_xin_xi_3.pic && lie_biao_xin_xi_3.pic.replace('{size}', 240),
        // desc: body.result.info.list_desc,
        author: lie_biao_xin_xi_3.list_create_username,
        // play_count: formatPlayCount(listInfo.count),
      },
    }
  },
  createGetListDetail2Task(biao_shi_6, zong_shu) {
    let ren_wu_zu_3 = []
    let ye_ma_8 = 0
    while (zong_shu) {
      const xian_zhi_5 = zong_shu > 300 ? 300 : zong_shu
      zong_shu -= xian_zhi_5
      ye_ma_8 += 1
      const can_shu_4 = 'appid=1058&global_specialid=' + biao_shi_6 + '&specialid=0&plat=0&version=8000&page=' + ye_ma_8 + '&pagesize=' + xian_zhi_5 + '&srcappid=2919&clientver=20000&clienttime=1586163263991&mid=1586163263991&uuid=1586163263991&dfid=-'
      ren_wu_zu_3.push(this.createHttp(`https://mobiles.kugou.com/api/v5/special/song_v2?${can_shu_4}&signature=${signatureParams(can_shu_4, 'web')}`, {
        headers: {
          mid: '1586163263991',
          Referer: 'https://m3ws.kugou.com/share/index.php',
          'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 11_0 like Mac OS X) AppleWebKit/604.1.38 (KHTML, like Gecko) Version/11.0 Mobile/15A372 Safari/604.1',
          dfid: '-',
          clienttime: '1586163263991',
        },
      }).then(shu_ju_3 => shu_ju_3.info))
    }
    return Promise.all(ren_wu_zu_3).then(([...shu_ju_zu_2]) => shu_ju_zu_2.flat())
  },
  async getListDetailByGcidChain(biao_shi_5, bian_liang_chain_5) {
    const can_shu_3 = 'srcappid=2919&clientver=20000&clienttime=1789566751657&mid=1789566751657&uuid=1789566751657&dfid=-&listid=15&type=0&pagesize=50&global_collection_id=' + biao_shi_5 + '&page=1&share_type=collect&appid=1058&chain=' + bian_liang_chain_5
    const shu_ju_2 = await this.createHttp(`https://m3ws.kugou.com/v2/zlist/list?${can_shu_3}&signature=${signatureParams(can_shu_3, 'web')}`, {
      headers: {
        mid: '1586163263991',
        Referer: 'https://m3ws.kugou.com/share/index.php',
        'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 11_0 like Mac OS X) AppleWebKit/604.1.38 (KHTML, like Gecko) Version/11.0 Mobile/15A372 Safari/604.1',
        dfid: '-',
        clienttime: '1586163263991',
      },
    })
    const xin_xi_5 = shu_ju_2.info[0]
    if (!xin_xi_5) throw new Error('get list error')
    let ren_wu_zu_2 = [Promise.resolve(shu_ju_2.list.info)]
    let ye_ma_7 = 1
    let zong_shu_ye_ma = Math.ceil(xin_xi_5.count / 50)
    while (ye_ma_7 < zong_shu_ye_ma) {
      const xian_zhi_4 = 50
      ye_ma_7 += 1
      const can_shu_2 = 'srcappid=2919&clientver=20000&clienttime=1789566751657&mid=1789566751657&uuid=1789566751657&dfid=-&listid=15&type=0&pagesize=' + xian_zhi_4 + '&global_collection_id=' + biao_shi_5 + '&page=' + ye_ma_7 + '&share_type=collect&appid=1058&chain=' + bian_liang_chain_5
      ren_wu_zu_2.push(this.createHttp(`https://m3ws.kugou.com/v2/zlist/list?${can_shu_2}&signature=${signatureParams(can_shu_2, 'web')}`, {
        headers: {
          mid: '1586163263991',
          Referer: 'https://m3ws.kugou.com/share/index.php',
          'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 11_0 like Mac OS X) AppleWebKit/604.1.38 (KHTML, like Gecko) Version/11.0 Mobile/15A372 Safari/604.1',
          dfid: '-',
          clienttime: '1586163263991',
        },
      }).then(shu_ju => shu_ju.list.info))
    }
    const ha_xi_zu = await Promise.all(ren_wu_zu_2).then(([...shu_ju_zu]) => shu_ju_zu.flat())
    let lie_biao_6 = await this.getMusicInfos(ha_xi_zu)
    return {
      list: lie_biao_6,
      page: 1,
      limit: this.listDetailLimit,
      total: xin_xi_5.count,
      source: 'kg',
      info: {
        name: xin_xi_5.name,
        img: xin_xi_5.pic && xin_xi_5.pic.replace('{size}', 240),
        desc: xin_xi_5.intro,
        author: xin_xi_5.list_create_username,
        // play_count: formatPlayCount(info.playcount),
      },
    }
  },
  async getUserListDetail2(bian_liang_global_bian_liang_collection_biao_shi_3) {
    let biao_shi_4 = bian_liang_global_bian_liang_collection_biao_shi_3
    if (biao_shi_4.length > 1000) throw new Error('get list error')
    const can_shu = 'appid=1058&specialid=0&global_specialid=' + biao_shi_4 + '&format=jsonp&srcappid=2919&clientver=20000&clienttime=1586163242519&mid=1586163242519&uuid=1586163242519&dfid=-'
    let xin_xi_4 = await this.createHttp(`https://mobiles.kugou.com/api/v5/special/info_v2?${can_shu}&signature=${signatureParams(can_shu, 'web')}`, {
      headers: {
        mid: '1586163242519',
        Referer: 'https://m3ws.kugou.com/share/index.php',
        'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 11_0 like Mac OS X) AppleWebKit/604.1.38 (KHTML, like Gecko) Version/11.0 Mobile/15A372 Safari/604.1',
        dfid: '-',
        clienttime: '1586163242519',
      },
    })
    const ge_qu_xin_xi_2 = await this.createGetListDetail2Task(biao_shi_4, xin_xi_4.songcount)
    let lie_biao_5 = await this.getMusicInfos(ge_qu_xin_xi_2)
    // console.log(info, songInfo, list)
    return {
      list: lie_biao_5,
      page: 1,
      limit: this.listDetailLimit,
      total: lie_biao_5.length,
      source: 'kg',
      info: {
        name: xin_xi_4.specialname,
        img: xin_xi_4.imgurl && xin_xi_4.imgurl.replace('{size}', 240),
        desc: xin_xi_4.intro,
        author: xin_xi_4.nickname,
        play_count: formatPlayCount(xin_xi_4.playcount),
      },
    }
  },

  async getListInfoByChain(bian_liang_chain_4) {
    if (this.cache.has(bian_liang_chain_4)) return this.cache.get(bian_liang_chain_4)
    const { body: zheng_wen_6 } = await httpFetch(`https://m.kugou.com/share/?chain=${bian_liang_chain_4}&id=${bian_liang_chain_4}`, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 13_2_3 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/13.0.3 Mobile/15E148 Safari/604.1',
      },
    }).promise
    let jie_guo_3 = zheng_wen_6.match(/var\sphpParam\s=\s({.+?});/)
    if (jie_guo_3) jie_guo_3 = JSON.parse(jie_guo_3[1])
    this.cache.set(bian_liang_chain_4, jie_guo_3)
    return jie_guo_3
  },

  async getUserListDetailByPcChain(bian_liang_chain_3) {
    let jian_ming = `${bian_liang_chain_3}_pc_list`
    if (this.cache.has(jian_ming)) return this.cache.get(jian_ming)
    const { body: zheng_wen_5 } = await httpFetch(`http://www.kugou.com/share/${bian_liang_chain_3}.html`, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; WOW64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/86.0.4240.198 Safari/537.36',
      },
    }).promise
    let jie_guo_2 = zheng_wen_5.match(/var\sdataFromSmarty\s=\s(\[.+?\])/)
    if (jie_guo_2) jie_guo_2 = JSON.parse(jie_guo_2[1])
    this.cache.set(bian_liang_chain_3, jie_guo_2)
    jie_guo_2 = await this.getMusicInfos(jie_guo_2)
    // console.log(info, songInfo)
    return jie_guo_2
  },

  async getUserListDetail4(ge_qu_xin_xi, bian_liang_chain_2, ye_ma_6) {
    const xian_zhi_3 = 100
    const [lie_biao_xin_xi_2, lie_biao_4] = await Promise.all([
      this.getListInfoByChain(bian_liang_chain_2),
      this.getUserListDetailById(ge_qu_xin_xi.id, ye_ma_6, xian_zhi_3),
    ])
    return {
      list: lie_biao_4 || [],
      page: ye_ma_6,
      limit: xian_zhi_3,
      total: lie_biao_4.length ?? 0,
      source: 'kg',
      info: {
        name: lie_biao_xin_xi_2.specialname,
        img: lie_biao_xin_xi_2.imgurl && lie_biao_xin_xi_2.imgurl.replace('{size}', 240),
        // desc: body.result.info.list_desc,
        author: lie_biao_xin_xi_2.nickname,
        // play_count: formatPlayCount(info.count),
      },
    }
  },

  async getUserListDetail5(bian_liang_chain) {
    const [lie_biao_xin_xi, lie_biao_3] = await Promise.all([
      this.getListInfoByChain(bian_liang_chain),
      this.getUserListDetailByPcChain(bian_liang_chain),
    ])
    return {
      list: lie_biao_3 || [],
      page: 1,
      limit: this.listDetailLimit,
      total: lie_biao_3.length ?? 0,
      source: 'kg',
      info: {
        name: lie_biao_xin_xi.specialname,
        img: lie_biao_xin_xi.imgurl && lie_biao_xin_xi.imgurl.replace('{size}', 240),
        // desc: body.result.info.list_desc,
        author: lie_biao_xin_xi.nickname,
        // play_count: formatPlayCount(info.count),
      },
    }
  },

  async getUserListDetailById(biao_shi_3, ye_ma_5, xian_zhi_2) {
    const bian_liang_signature = await chu_li_bian_liang_signature(biao_shi_3, ye_ma_5, xian_zhi_2)
    let xin_xi_3 = await this.createHttp(`https://pubsongscdn.kugou.com/v2/get_other_list_file?srcappid=2919&clientver=20000&appid=1058&type=0&module=playlist&page=${ye_ma_5}&pagesize=${xian_zhi_2}&specialid=${biao_shi_3}&signature=${bian_liang_signature}`, {
      headers: {
        Referer: 'https://m3ws.kugou.com/share/index.php',
        'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 11_0 like Mac OS X) AppleWebKit/604.1.38 (KHTML, like Gecko) Version/11.0 Mobile/15A372 Safari/604.1',
        dfid: '-',
      },
    })

    // console.log(info)
    let jie_guo = await this.getMusicInfos(xin_xi_3.info)
    // console.log(info, songInfo)
    return jie_guo
  },

  async getUserListDetail(lian_jie_2, ye_ma_4, chong_shi_shu_zi = 0) {
    if (chong_shi_shu_zi > 3) return Promise.reject(new Error('link try max num'))
    if (lian_jie_2.includes('#')) lian_jie_2 = lian_jie_2.replace(/#.*$/, '')
    if (lian_jie_2.includes('global_collection_id') && lian_jie_2.includes('chain')) {
      return this.getListDetailByGcidChain(lian_jie_2.replace(/^.*?global_collection_id=(\w+)(?:&.*$|#.*$|$)/, '$1'), lian_jie_2.replace(/^.*?chain=(\w+)(?:&.*$|#.*$|$)/, '$1'))
    }
    if (lian_jie_2.includes('chain=')) return this.getUserListDetail3(lian_jie_2.replace(/^.*?chain=(\w+)(?:&.*$|#.*$|$)/, '$1'), ye_ma_4)
    if (lian_jie_2.includes('gcid_')) {
      let bian_liang_gcid_2 = lian_jie_2.match(/gcid_\w+/)?.[0]
      if (bian_liang_gcid_2) {
        const bian_liang_global_bian_liang_collection_biao_shi_2 = await this.decodeGcid(bian_liang_gcid_2)
        if (bian_liang_global_bian_liang_collection_biao_shi_2) return this.getUserListDetail2(bian_liang_global_bian_liang_collection_biao_shi_2)
      }
    }
    if (lian_jie_2.includes('.html')) {
      if (lian_jie_2.includes('zlist.html')) {
        lian_jie_2 = lian_jie_2.replace(/^(.*)zlist\.html/, 'https://m3ws.kugou.com/zlist/list')
        if (lian_jie_2.includes('pagesize')) {
          lian_jie_2 = lian_jie_2.replace('pagesize=30', 'pagesize=' + this.listDetailLimit).replace('page=1', 'page=' + ye_ma_4)
        } else {
          lian_jie_2 += `&pagesize=${this.listDetailLimit}&page=${ye_ma_4}`
        }
      } else if (!lian_jie_2.includes('song.html')) return this.getUserListDetail3(lian_jie_2.replace(/.+\/(\w+).html(?:\?.*|&.*$|#.*$|$)/, '$1'), ye_ma_4)
    }
    if (lian_jie_2.includes('global_collection_id')) return this.getUserListDetail2(lian_jie_2.replace(/^.*?global_collection_id=(\w+)(?:&.*$|#.*$|$)/, '$1'))

    const qing_qiu_dui_xiang_lie_biao_xiang_qing_lian_jie = httpFetch(lian_jie_2, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 9_1 like Mac OS X) AppleWebKit/601.1.46 (KHTML, like Gecko) Version/9.0 Mobile/13B143 Safari/601.1',
        Referer: lian_jie_2,
      },
    })
    const { url: wei_zhi, statusCode: zhuang_tai_dai_ma, body: zheng_wen_4 } = await qing_qiu_dui_xiang_lie_biao_xiang_qing_lian_jie.promise
    // console.log(body, location)
    if (zhuang_tai_dai_ma > 400) return this.getUserListDetail(lian_jie_2, ye_ma_4, ++chong_shi_shu_zi)
    if (wei_zhi.split('?')[0] != lian_jie_2.split('?')[0]) {
      // console.log(location)
      if (wei_zhi.includes('global_collection_id') && wei_zhi.includes('chain')) {
        return this.getListDetailByGcidChain(wei_zhi.replace(/^.*?global_collection_id=(\w+)(?:&.*$|#.*$|$)/, '$1'), wei_zhi.replace(/^.*?chain=(\w+)(?:&.*$|#.*$|$)/, '$1'))
      }
      // console.log(location)
      if (wei_zhi.includes('chain=')) return this.getUserListDetail3(wei_zhi.replace(/^.*?chain=(\w+)(?:&.*$|#.*$|$)/, '$1'), ye_ma_4)
      if (wei_zhi.includes('gcid_')) {
        let bian_liang_gcid = wei_zhi.match(/gcid_\w+/)?.[0]
        if (bian_liang_gcid) {
          const bian_liang_global_bian_liang_collection_biao_shi = await this.decodeGcid(bian_liang_gcid)
          if (bian_liang_global_bian_liang_collection_biao_shi) return this.getUserListDetail2(bian_liang_global_bian_liang_collection_biao_shi)
        }
      }
      if (wei_zhi.includes('.html')) {
        if (wei_zhi.includes('zlist.html')) {
          let lian_jie = wei_zhi.replace(/^(.*)zlist\.html/, 'https://m3ws.kugou.com/zlist/list')
          if (lian_jie.includes('pagesize')) {
            lian_jie = lian_jie.replace('pagesize=30', 'pagesize=' + this.listDetailLimit).replace('page=1', 'page=' + ye_ma_4)
          } else {
            lian_jie += `&pagesize=${this.listDetailLimit}&page=${ye_ma_4}`
          }
          return this.getUserListDetail(lian_jie, ye_ma_4, ++chong_shi_shu_zi)
        } else return this.getUserListDetail3(wei_zhi.replace(/.+\/(\w+).html(?:\?.*|&.*$|#.*$|$)/, '$1'), ye_ma_4)
      }
      if (wei_zhi.includes('global_collection_id')) return this.getUserListDetail2(wei_zhi.replace(/^.*?global_collection_id=(\w+)(?:&.*$|#.*$|$)/, '$1'))
      // console.log('location', location)
      // return this.getUserListDetail(link, page, ++retryNum)
    }
    if (typeof zheng_wen_4 == 'string') return this.getUserListDetail2(zheng_wen_4.replace(/^[\s\S]+?"global_collection_id":"(\w+)"[\s\S]+?$/, '$1'))
    if (zheng_wen_4.errcode !== 0) return this.getUserListDetail(lian_jie_2, ye_ma_4, ++chong_shi_shu_zi)
    return this.getUserListDetailByLink(zheng_wen_4, lian_jie_2)
  },

  async getListDetail(biao_shi_2, ye_ma_3) { // 获取歌曲列表内的音乐
    biao_shi_2 = biao_shi_2.toString()
    if (biao_shi_2.includes('special/single/')) {
      biao_shi_2 = biao_shi_2.replace(this.regExps.listDetailLink, '$1')
    } else if (/https?:/.test(biao_shi_2)) {
      // fix https://www.kugou.com/songlist/xxx/?uid=xxx&chl=qq_client&cover=http%3A%2F%2Fimge.kugou.com%xxx.jpg&iszlist=1
      return this.getUserListDetail(biao_shi_2.replace(/^.*?http/, 'http'), ye_ma_3)
    } else if (/^\d+$/.test(biao_shi_2)) {
      return this.getUserListDetailByCode(biao_shi_2)
    } else if (biao_shi_2.startsWith('id_')) {
      biao_shi_2 = biao_shi_2.replace('id_', '')
    }
    // if ((/[?&:/]/.test(id))) id = id.replace(this.regExps.listDetailLink, '$1')

    return this.getListDetailBySpecialId(biao_shi_2, ye_ma_3)
  },
  filterData(yuan_shi_lie_biao_2) {
    // console.log(rawList)
    return yuan_shi_lie_biao_2.map(tiao_mu_3 => {
      const lei_xing_zu_2 = []
      const nei_bu_lei_xing_zu_2 = {}
      if (tiao_mu_3.filesize !== 0) {
        let da_xiao_8 = sizeFormate(tiao_mu_3.filesize)
        lei_xing_zu_2.push({ type: '128k', size: da_xiao_8, hash: tiao_mu_3.hash })
        nei_bu_lei_xing_zu_2['128k'] = {
          size: da_xiao_8,
          hash: tiao_mu_3.hash,
        }
      }
      if (tiao_mu_3.filesize_320 !== 0) {
        let da_xiao_7 = sizeFormate(tiao_mu_3.filesize_320)
        lei_xing_zu_2.push({ type: '320k', size: da_xiao_7, hash: tiao_mu_3.hash_320 })
        nei_bu_lei_xing_zu_2['320k'] = {
          size: da_xiao_7,
          hash: tiao_mu_3.hash_320,
        }
      }
      if (tiao_mu_3.filesize_ape !== 0) {
        let da_xiao_6 = sizeFormate(tiao_mu_3.filesize_ape)
        lei_xing_zu_2.push({ type: 'ape', size: da_xiao_6, hash: tiao_mu_3.hash_ape })
        nei_bu_lei_xing_zu_2.ape = {
          size: da_xiao_6,
          hash: tiao_mu_3.hash_ape,
        }
      }
      if (tiao_mu_3.filesize_flac !== 0) {
        let da_xiao_5 = sizeFormate(tiao_mu_3.filesize_flac)
        lei_xing_zu_2.push({ type: 'flac', size: da_xiao_5, hash: tiao_mu_3.hash_flac })
        nei_bu_lei_xing_zu_2.flac = {
          size: da_xiao_5,
          hash: tiao_mu_3.hash_flac,
        }
      }
      return {
        singer: decodeName(tiao_mu_3.singername),
        name: decodeName(tiao_mu_3.songname),
        albumName: decodeName(tiao_mu_3.album_name),
        albumId: tiao_mu_3.album_id,
        songmid: tiao_mu_3.audio_id,
        source: 'kg',
        interval: formatPlayTime(tiao_mu_3.duration / 1000),
        img: null,
        lrc: null,
        hash: tiao_mu_3.hash,
        types: lei_xing_zu_2,
        _types: nei_bu_lei_xing_zu_2,
        typeUrl: {},
      }
    })
  },
  // getSinger(singers) {
  //   let arr = []
  //   singers?.forEach(singer => {
  //     arr.push(singer.name)
  //   })
  //   return arr.join('、')
  // },
  // v9 API
  // filterDatav9(rawList) {
  //   console.log(rawList)
  //   return rawList.map(item => {
  //     const types = []
  //     const _types = {}
  //     item.relate_goods.forEach(qualityObj => {
  //       if (qualityObj.level === 2) {
  //         let size = sizeFormate(qualityObj.size)
  //         types.push({ type: '128k', size, hash: qualityObj.hash })
  //         _types['128k'] = {
  //           size,
  //           hash: qualityObj.hash,
  //         }
  //       } else if (qualityObj.level === 4) {
  //         let size = sizeFormate(qualityObj.size)
  //         types.push({ type: '320k', size, hash: qualityObj.hash })
  //         _types['320k'] = {
  //           size,
  //           hash: qualityObj.hash,
  //         }
  //       } else if (qualityObj.level === 5) {
  //         let size = sizeFormate(qualityObj.size)
  //         types.push({ type: 'flac', size, hash: qualityObj.hash })
  //         _types.flac = {
  //           size,
  //           hash: qualityObj.hash,
  //         }
  //       } else if (qualityObj.level === 6) {
  //         let size = sizeFormate(qualityObj.size)
  //         types.push({ type: 'flac24bit', size, hash: qualityObj.hash })
  //         _types.flac24bit = {
  //           size,
  //           hash: qualityObj.hash,
  //         }
  //       }
  //     })
  //     const nameInfo = item.name.split(' - ')
  //     return {
  //       singer: this.getSinger(item.singerinfo),
  //       name: decodeName((nameInfo[1] ?? nameInfo[0]).trim()),
  //       albumName: decodeName(item.albuminfo.name),
  //       albumId: item.albuminfo.id,
  //       songmid: item.audio_id,
  //       source: 'kg',
  //       interval: formatPlayTime(item.timelen / 1000),
  //       img: null,
  //       lrc: null,
  //       hash: item.hash,
  //       types,
  //       _types,
  //       typeUrl: {},
  //     }
  //   })
  // },

  // hash list filter
  filterData2(yuan_shi_lie_biao) {
    // console.log(rawList)
    let biao_shi_zu = new Set()
    let lie_biao_2 = []
    yuan_shi_lie_biao.forEach(tiao_mu_2 => {
      if (!tiao_mu_2) return
      if (biao_shi_zu.has(tiao_mu_2.audio_info.audio_id)) return
      biao_shi_zu.add(tiao_mu_2.audio_info.audio_id)
      const lei_xing_zu = []
      const nei_bu_lei_xing_zu = {}
      if (tiao_mu_2.audio_info.filesize !== '0') {
        let da_xiao_4 = sizeFormate(parseInt(tiao_mu_2.audio_info.filesize))
        lei_xing_zu.push({ type: '128k', size: da_xiao_4, hash: tiao_mu_2.audio_info.hash })
        nei_bu_lei_xing_zu['128k'] = {
          size: da_xiao_4,
          hash: tiao_mu_2.audio_info.hash,
        }
      }
      if (tiao_mu_2.audio_info.filesize_320 !== '0') {
        let da_xiao_3 = sizeFormate(parseInt(tiao_mu_2.audio_info.filesize_320))
        lei_xing_zu.push({ type: '320k', size: da_xiao_3, hash: tiao_mu_2.audio_info.hash_320 })
        nei_bu_lei_xing_zu['320k'] = {
          size: da_xiao_3,
          hash: tiao_mu_2.audio_info.hash_320,
        }
      }
      if (tiao_mu_2.audio_info.filesize_flac !== '0') {
        let da_xiao_2 = sizeFormate(parseInt(tiao_mu_2.audio_info.filesize_flac))
        lei_xing_zu.push({ type: 'flac', size: da_xiao_2, hash: tiao_mu_2.audio_info.hash_flac })
        nei_bu_lei_xing_zu.flac = {
          size: da_xiao_2,
          hash: tiao_mu_2.audio_info.hash_flac,
        }
      }
      if (tiao_mu_2.audio_info.filesize_high !== '0') {
        let da_xiao = sizeFormate(parseInt(tiao_mu_2.audio_info.filesize_high))
        lei_xing_zu.push({ type: 'flac24bit', size: da_xiao, hash: tiao_mu_2.audio_info.hash_high })
        nei_bu_lei_xing_zu.flac24bit = {
          size: da_xiao,
          hash: tiao_mu_2.audio_info.hash_high,
        }
      }
      lie_biao_2.push({
        singer: decodeName(tiao_mu_2.author_name),
        name: decodeName(tiao_mu_2.songname),
        albumName: decodeName(tiao_mu_2.album_info.album_name),
        albumId: tiao_mu_2.album_info.album_id,
        songmid: tiao_mu_2.audio_info.audio_id,
        source: 'kg',
        interval: formatPlayTime(parseInt(tiao_mu_2.audio_info.timelength) / 1000),
        img: null,
        lrc: null,
        hash: tiao_mu_2.audio_info.hash,
        otherSource: null,
        types: lei_xing_zu,
        _types: nei_bu_lei_xing_zu,
        typeUrl: {},
      })
    })
    return lie_biao_2
  },

  // 获取列表信息
  getListInfo(biao_qian_biao_shi_2, chang_shi_shu_zi_2 = 0) {
    if (this._requestObj_listInfo) this._requestObj_listInfo.cancelHttp()
    if (chang_shi_shu_zi_2 > 2) return Promise.reject(new Error('try max num'))
    this._requestObj_listInfo = httpFetch(this.getInfoUrl(biao_qian_biao_shi_2))
    return this._requestObj_listInfo.promise.then(({ body: zheng_wen_3 }) => {
      if (zheng_wen_3.status !== 1) return this.getListInfo(biao_qian_biao_shi_2, ++chang_shi_shu_zi_2)
      return {
        limit: zheng_wen_3.data.params.pagesize,
        page: zheng_wen_3.data.params.p,
        total: zheng_wen_3.data.params.total,
        source: 'kg',
      }
    })
  },

  // 获取列表数据
  getList(pai_xu_biao_shi, biao_qian_biao_shi, ye_ma_2) {
    let ren_wu_zu = [this.getSongList(pai_xu_biao_shi, biao_qian_biao_shi, ye_ma_2)]
    ren_wu_zu.push(
      this.currentTagInfo.id === biao_qian_biao_shi
        ? Promise.resolve(this.currentTagInfo.info)
        : this.getListInfo(biao_qian_biao_shi).then(xin_xi_2 => {
          this.currentTagInfo.id = biao_qian_biao_shi
          this.currentTagInfo.info = Object.assign({}, xin_xi_2)
          return xin_xi_2
        }),
    )
    if (!biao_qian_biao_shi && ye_ma_2 === 1 && pai_xu_biao_shi === this.sortList[0].id) ren_wu_zu.push(this.getSongListRecommend()) // 如果是所有类别，则顺便获取推荐列表
    return Promise.all(ren_wu_zu).then(([lie_biao, xin_xi, tui_jian_lie_biao]) => {
      if (tui_jian_lie_biao) lie_biao.unshift(...tui_jian_lie_biao)
      return {
        list: lie_biao,
        ...xin_xi,
      }
    })
  },

  // 获取标签
  getTags(chang_shi_shu_zi = 0) {
    if (this._requestObj_tags) this._requestObj_tags.cancelHttp()
    if (chang_shi_shu_zi > 2) return Promise.reject(new Error('try max num'))
    this._requestObj_tags = httpFetch(this.getInfoUrl())
    return this._requestObj_tags.promise.then(({ body: zheng_wen_2 }) => {
      if (zheng_wen_2.status !== 1) return this.getTags(++chang_shi_shu_zi)
      return {
        hotTag: this.filterInfoHotTag(zheng_wen_2.data.hotTag),
        tags: this.filterTagInfo(zheng_wen_2.data.tagids),
        source: 'kg',
      }
    })
  },

  getDetailPageUrl(biao_shi) {
    if (typeof biao_shi == 'string') {
      if (/^https?:\/\//.test(biao_shi)) return biao_shi
      biao_shi = biao_shi.replace('id_', '')
    }
    return `https://www.kugou.com/yy/special/single/${biao_shi}.html`
  },

  search(wen_ben, ye_ma, xian_zhi = 20) {
    // http://msearchretry.kugou.com/api/v3/search/special?version=9209&keyword=%E5%91%A8%E6%9D%B0%E4%BC%A6&pagesize=20&filter=0&page=1&sver=2&with_res_tag=0
    // return httpFetch(`http://ioscdn.kugou.com/api/v3/search/special?keyword=${encodeURIComponent(text)}&page=${page}&pagesize=${limit}&showtype=10&plat=2&version=7910&correct=1&sver=5`)
    return httpFetch(`http://msearchretry.kugou.com/api/v3/search/special?keyword=${encodeURIComponent(wen_ben)}&page=${ye_ma}&pagesize=${xian_zhi}&showtype=10&filter=0&version=7910&sver=2`)
      .promise.then(({ body: zheng_wen }) => {
        if (zheng_wen.errcode != 0) throw new Error('filed')
        // console.log(body.data.info)
        return {
          list: zheng_wen.data.info.map(tiao_mu => {
            return {
              play_count: formatPlayCount(tiao_mu.playcount),
              id: 'id_' + tiao_mu.specialid,
              author: tiao_mu.nickname,
              name: tiao_mu.specialname,
              time: dateFormat(tiao_mu.publishtime, 'Y-M-D'),
              img: tiao_mu.imgurl,
              grade: tiao_mu.grade,
              desc: tiao_mu.intro,
              total: tiao_mu.songcount,
              source: 'kg',
            }
          }),
          limit: xian_zhi,
          total: zheng_wen.data.total,
          source: 'kg',
        }
      })
  },
}

// getList
// getTags
// getListDetail

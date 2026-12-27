import { httpFetch } from '../../request'
import { sizeFormate, formatPlayTime } from '../../index'
import { toMD5, formatSingerName } from '../utils'

export const createSignature = (shi_jian_2, zi_fu_chuan_3) => {
  const she_bei_biao_shi = '963B7AA0D21511ED807EE5846EC87D20'
  const bian_liang_signature_zhai_yao = '6cdc72a439cef99a3418d2a78aa28c73'
  const qian_ming = toMD5(`${zi_fu_chuan_3}${bian_liang_signature_zhai_yao}yyapp2d16148780a1dcc7408e06336b98cfd50${she_bei_biao_shi}${shi_jian_2}`)
  return { sign: qian_ming, deviceId: she_bei_biao_shi }
}

export default {
  limit: 20,
  total: 0,
  page: 0,
  allPage: 1,

  // 旧版API
  // musicSearch(str, page, limit) {
  //   const searchRequest = httpFetch(`http://pd.musicapp.migu.cn/MIGUM2.0/v1.0/content/search_all.do?ua=Android_migu&version=5.0.1&text=${encodeURIComponent(str)}&pageNo=${page}&pageSize=${limit}&searchSwitch=%7B%22song%22%3A1%2C%22album%22%3A0%2C%22singer%22%3A0%2C%22tagSong%22%3A0%2C%22mvSong%22%3A0%2C%22songlist%22%3A0%2C%22bestShow%22%3A1%7D`, {
  // searchRequest = httpFetch(`http://pd.musicapp.migu.cn/MIGUM2.0/v1.0/content/search_all.do?ua=Android_migu&version=5.0.1&text=${encodeURIComponent(str)}&pageNo=${page}&pageSize=${limit}&searchSwitch=%7B%22song%22%3A1%2C%22album%22%3A0%2C%22singer%22%3A0%2C%22tagSong%22%3A0%2C%22mvSong%22%3A0%2C%22songlist%22%3A0%2C%22bestShow%22%3A1%7D`, {
  // searchRequest = httpFetch(`http://jadeite.migu.cn:7090/music_search/v2/search/searchAll?sid=4f87090d01c84984a11976b828e2b02c18946be88a6b4c47bcdc92fbd40762db&isCorrect=1&isCopyright=1&searchSwitch=%7B%22song%22%3A1%2C%22album%22%3A0%2C%22singer%22%3A0%2C%22tagSong%22%3A1%2C%22mvSong%22%3A0%2C%22bestShow%22%3A1%2C%22songlist%22%3A0%2C%22lyricSong%22%3A0%7D&pageSize=${limit}&text=${encodeURIComponent(str)}&pageNo=${page}&sort=0`, {
  // searchRequest = httpFetch(`https://app.c.nf.migu.cn/MIGUM2.0/v1.0/content/search_all.do?isCopyright=1&isCorrect=1&pageNo=${page}&pageSize=${limit}&searchSwitch={%22song%22:1,%22album%22:0,%22singer%22:0,%22tagSong%22:0,%22mvSong%22:0,%22songlist%22:0,%22bestShow%22:0}&sort=0&text=${encodeURIComponent(str)}`)
  //   // searchRequest = httpFetch(`http://jadeite.migu.cn:7090/music_search/v2/search/searchAll?sid=4f87090d01c84984a11976b828e2b02c18946be88a6b4c47bcdc92fbd40762db&isCorrect=1&isCopyright=1&searchSwitch=%7B%22song%22%3A1%2C%22album%22%3A0%2C%22singer%22%3A0%2C%22tagSong%22%3A1%2C%22mvSong%22%3A0%2C%22bestShow%22%3A1%2C%22songlist%22%3A0%2C%22lyricSong%22%3A0%7D&pageSize=${limit}&text=${encodeURIComponent(str)}&pageNo=${page}&sort=0`, {
  //     headers: {
  //       // sign: 'c3b7ae985e2206e97f1b2de8f88691e2',
  //       // timestamp: 1578225871982,
  //       // appId: 'yyapp2',
  //       // mode: 'android',
  //       // ua: 'Android_migu',
  //       // version: '6.9.4',
  //       osVersion: 'android 7.0',
  //       'User-Agent': 'okhttp/3.9.1',
  //     },
  //   })
  //   // searchRequest = httpFetch(`https://app.c.nf.migu.cn/MIGUM2.0/v1.0/content/search_all.do?isCopyright=1&isCorrect=1&pageNo=${page}&pageSize=${limit}&searchSwitch={%22song%22:1,%22album%22:0,%22singer%22:0,%22tagSong%22:0,%22mvSong%22:0,%22songlist%22:0,%22bestShow%22:0}&sort=0&text=${encodeURIComponent(str)}`)
  //   return searchRequest.promise.then(({ body }) => body)
  // },
  // handleResult(rawData) {
  //   // console.log(rawData)
  //   let ids = new Set()
  //   const list = []
  //   rawData.forEach(item => {
  //     if (ids.has(item.id)) return
  //     ids.add(item.id)
  //     const types = []
  //     const _types = {}
  //     item.newRateFormats && item.newRateFormats.forEach(type => {
  //       let size
  //       switch (type.formatType) {
  //         case 'PQ':
  //           size = sizeFormate(type.size ?? type.androidSize)
  //           types.push({ type: '128k', size })
  //           _types['128k'] = {
  //             size,
  //           }
  //           break
  //         case 'HQ':
  //           size = sizeFormate(type.size ?? type.androidSize)
  //           types.push({ type: '320k', size })
  //           _types['320k'] = {
  //             size,
  //           }
  //           break
  //         case 'SQ':
  //           size = sizeFormate(type.size ?? type.androidSize)
  //           types.push({ type: 'flac', size })
  //           _types.flac = {
  //             size,
  //           }
  //           break
  //         case 'ZQ':
  //           size = sizeFormate(type.size ?? type.androidSize)
  //           types.push({ type: 'flac24bit', size })
  //           _types.flac24bit = {
  //             size,
  //           }
  //           break
  //       }
  //     })

  //     const albumNInfo = item.albums && item.albums.length
  //       ? {
  //           id: item.albums[0].id,
  //           name: item.albums[0].name,
  //         }
  //       : {}

  //     list.push({
  //       singer: this.getSinger(item.singers),
  //       name: item.name,
  //       albumName: albumNInfo.name,
  //       albumId: albumNInfo.id,
  //       songmid: item.songId,
  //       copyrightId: item.copyrightId,
  //       source: 'mg',
  //       interval: null,
  //       img: item.imgItems && item.imgItems.length ? item.imgItems[0].img : null,
  //       lrc: null,
  //       lrcUrl: item.lyricUrl,
  //       mrcUrl: item.mrcurl,
  //       trcUrl: item.trcUrl,
  //       otherSource: null,
  //       types,
  //       _types,
  //       typeUrl: {},
  //     })
  //   })
  //   return list
  // },

  musicSearch(zi_fu_chuan_2, ye_ma_2, xian_zhi_2) {
    const shi_jian = Date.now().toString()
    const qian_ming_shu_ju = createSignature(shi_jian, zi_fu_chuan_2)
    const sou_suo_qing_qiu = httpFetch(`https://jadeite.migu.cn/music_search/v3/search/searchAll?isCorrect=0&isCopyright=1&searchSwitch=%7B%22song%22%3A1%2C%22album%22%3A0%2C%22singer%22%3A0%2C%22tagSong%22%3A1%2C%22mvSong%22%3A0%2C%22bestShow%22%3A1%2C%22songlist%22%3A0%2C%22lyricSong%22%3A0%7D&pageSize=${xian_zhi_2}&text=${encodeURIComponent(zi_fu_chuan_2)}&pageNo=${ye_ma_2}&sort=0&sid=USS`, {
      headers: {
        uiVersion: 'A_music_3.6.1',
        deviceId: qian_ming_shu_ju.deviceId,
        timestamp: shi_jian,
        sign: qian_ming_shu_ju.sign,
        channel: '0146921',
        'User-Agent': 'Mozilla/5.0 (Linux; U; Android 11.0.0; zh-cn; MI 11 Build/OPR1.170623.032) AppleWebKit/534.30 (KHTML, like Gecko) Version/4.0 Mobile Safari/534.30',
      },
    })
    return sou_suo_qing_qiu.promise.then(({ body: zheng_wen }) => zheng_wen)
  },
  filterData(yuan_shi_shu_ju) {
    // console.log(rawData)
    const lie_biao_2 = []
    const biao_shi_zu = new Set()

    yuan_shi_shu_ju.forEach(tiao_mu => {
      tiao_mu.forEach(shu_ju => {
        if (!shu_ju.songId || !shu_ju.copyrightId || biao_shi_zu.has(shu_ju.copyrightId)) return
        biao_shi_zu.add(shu_ju.copyrightId)

        const lei_xing_zu = []
        const nei_bu_lei_xing_zu = {}
        shu_ju.audioFormats && shu_ju.audioFormats.forEach(lei_xing => {
          let da_xiao
          switch (lei_xing.formatType) {
            case 'PQ':
              da_xiao = sizeFormate(lei_xing.asize ?? lei_xing.isize)
              lei_xing_zu.push({ type: '128k', size: da_xiao })
              nei_bu_lei_xing_zu['128k'] = {
                size: da_xiao,
              }
              break
            case 'HQ':
              da_xiao = sizeFormate(lei_xing.asize ?? lei_xing.isize)
              lei_xing_zu.push({ type: '320k', size: da_xiao })
              nei_bu_lei_xing_zu['320k'] = {
                size: da_xiao,
              }
              break
            case 'SQ':
              da_xiao = sizeFormate(lei_xing.asize ?? lei_xing.isize)
              lei_xing_zu.push({ type: 'flac', size: da_xiao })
              nei_bu_lei_xing_zu.flac = {
                size: da_xiao,
              }
              break
            case 'ZQ24':
              da_xiao = sizeFormate(lei_xing.asize ?? lei_xing.isize)
              lei_xing_zu.push({ type: 'flac24bit', size: da_xiao })
              nei_bu_lei_xing_zu.flac24bit = {
                size: da_xiao,
              }
              break
          }
        })

        let tu_pian = shu_ju.img3 || shu_ju.img2 || shu_ju.img1 || null
        if (tu_pian && !/https?:/.test(shu_ju.img3)) tu_pian = 'http://d.musicapp.migu.cn' + tu_pian

        lie_biao_2.push({
          singer: formatSingerName(shu_ju.singerList),
          name: shu_ju.name,
          albumName: shu_ju.album,
          albumId: shu_ju.albumId,
          songmid: shu_ju.songId,
          copyrightId: shu_ju.copyrightId,
          source: 'mg',
          interval: formatPlayTime(shu_ju.duration),
          img: tu_pian,
          lrc: null,
          lrcUrl: shu_ju.lrcUrl,
          mrcUrl: shu_ju.mrcurl,
          trcUrl: shu_ju.trcUrl,
          types: lei_xing_zu,
          _types: nei_bu_lei_xing_zu,
          typeUrl: {},
        })
      })
    })
    return lie_biao_2
  },
  search(zi_fu_chuan, ye_ma = 1, xian_zhi, chong_shi_shu_zi = 0) {
    if (++chong_shi_shu_zi > 3) return Promise.reject(new Error('try max num'))
    if (xian_zhi == null) xian_zhi = this.limit
    // http://newlyric.kuwo.cn/newlyric.lrc?62355680
    return this.musicSearch(zi_fu_chuan, ye_ma, xian_zhi).then(jie_guo => {
      // console.log(result)
      if (!jie_guo || jie_guo.code !== '000000') return Promise.reject(new Error(jie_guo ? jie_guo.info : '搜索失败'))
      const ge_qu_jie_guo_shu_ju = jie_guo.songResultData || { resultList: [], totalCount: 0 }

      let lie_biao = this.filterData(ge_qu_jie_guo_shu_ju.resultList)
      if (lie_biao == null) return this.search(zi_fu_chuan, ye_ma, xian_zhi, chong_shi_shu_zi)

      this.total = parseInt(ge_qu_jie_guo_shu_ju.totalCount)
      this.page = ye_ma
      this.allPage = Math.ceil(this.total / xian_zhi)

      return {
        list: lie_biao,
        allPage: this.allPage,
        limit: xian_zhi,
        total: this.total,
        source: 'mg',
      }
    })
  },
}

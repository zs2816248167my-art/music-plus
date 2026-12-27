import { httpFetch } from '../../request'
import { decodeName } from '../../index'
import { formatSinger, objStr2JSON } from './util'

// let requestObj_list
export default {
  limit_list: 36,
  limit_song: 1000,
  filterListDetail(yuan_shi_lie_biao, zhuan_ji_ming_cheng, zhuan_ji_biao_shi) {
    // console.log(rawList)
    // console.log(rawList.length, rawList2.length)
    return yuan_shi_lie_biao.map((tiao_mu, bian_liang_inedx) => {
      let ge_shi_hua_zu = tiao_mu.formats.split('|')
      let lei_xing_zu = []
      let nei_bu_lei_xing_zu = {}
      if (ge_shi_hua_zu.includes('MP3128')) {
        lei_xing_zu.push({ type: '128k', size: null })
        nei_bu_lei_xing_zu['128k'] = {
          size: null,
        }
      }
      // if (formats.includes('MP3192')) {
      //   types.push({ type: '192k', size: null })
      //   _types['192k'] = {
      //     size: null,
      //   }
      // }
      if (ge_shi_hua_zu.includes('MP3H')) {
        lei_xing_zu.push({ type: '320k', size: null })
        nei_bu_lei_xing_zu['320k'] = {
          size: null,
        }
      }
      // if (formats.includes('AL')) {
      //   types.push({ type: 'ape', size: null })
      //   _types.ape = {
      //     size: null,
      //   }
      // }
      if (ge_shi_hua_zu.includes('ALFLAC')) {
        lei_xing_zu.push({ type: 'flac', size: null })
        nei_bu_lei_xing_zu.flac = {
          size: null,
        }
      }
      if (ge_shi_hua_zu.includes('HIRFLAC')) {
        lei_xing_zu.push({ type: 'flac24bit', size: null })
        nei_bu_lei_xing_zu.flac24bit = {
          size: null,
        }
      }
      // types.reverse()
      return {
        singer: formatSinger(decodeName(tiao_mu.artist)),
        name: decodeName(tiao_mu.name),
        albumName: zhuan_ji_ming_cheng,
        albumId: zhuan_ji_biao_shi,
        songmid: tiao_mu.id,
        source: 'kw',
        interval: null,
        img: tiao_mu.pic,
        lrc: null,
        otherSource: null,
        types: lei_xing_zu,
        _types: nei_bu_lei_xing_zu,
        typeUrl: {},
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
  getAlbumListDetail(biao_shi, ye_ma, chong_shi_shu_zi = 0) {
    if (chong_shi_shu_zi > 2) return Promise.reject(new Error('try max num'))
    const qing_qiu_dui_xiang_lie_biao_xiang_qing = httpFetch(`http://search.kuwo.cn/r.s?pn=${ye_ma - 1}&rn=${this.limit_song}&stype=albuminfo&albumid=${biao_shi}&show_copyright_off=0&encoding=utf&vipver=MUSIC_9.1.0`)
    return qing_qiu_dui_xiang_lie_biao_xiang_qing.promise.then(({ statusCode: zhuang_tai_dai_ma, body: zheng_wen }) => {
      if (zhuang_tai_dai_ma !== 200) return this.getAlbumListDetail(biao_shi, ye_ma, ++chong_shi_shu_zi)
      zheng_wen = objStr2JSON(zheng_wen)
      // console.log(body)
      if (!zheng_wen.musiclist) return this.getAlbumListDetail(biao_shi, ye_ma, ++chong_shi_shu_zi)
      zheng_wen.name = decodeName(zheng_wen.name)
      return {
        list: this.filterListDetail(zheng_wen.musiclist, zheng_wen.name, zheng_wen.albumid),
        page: ye_ma,
        limit: this.limit_song,
        total: parseInt(zheng_wen.songnum),
        source: 'kw',
        info: {
          name: zheng_wen.name,
          img: zheng_wen.img || zheng_wen.hts_img,
          desc: decodeName(zheng_wen.info),
          author: decodeName(zheng_wen.artist),
          // play_count: this.formatPlayCount(body.playnum),
        },
      }
    })
  },
  // getAlbumListDetail(id, page, retryNum = 0) {
  //   if (retryNum > 2) return Promise.reject(new Error('try max num'))
  //   return tokenRequest(`http://www.kuwo.cn/api/www/album/albumInfo?albumId=${id}&pn=${page}&rn=${this.limit_song}&httpsStatus=1`).then((resp) => {
  //     return resp.promise.then(({ statusCode, body }) => {
  //       console.log(body)
  //       return Promise.reject(new Error('failed'))
  //       // if (statusCode !== 200) return this.getAlbumListDetail(id, page, ++retryNum)
  //       // const data = body.data
  //       // console.log(data)
  //       // if (!data.musicList) return this.getAlbumListDetail(id, page, ++retryNum)
  //       // return {
  //       //   list: this.filterListDetail(data.musiclist),
  //       //   page,
  //       //   limit: this.limit_song,
  //       //   total: data.total,
  //       //   source: 'kw',
  //       //   info: {
  //       //     name: data.album,
  //       //     img: data.pic,
  //       //     desc: data.albuminfo,
  //       //     author: data.artist,
  //       //     play_count: this.formatPlayCount(data.playCnt),
  //       //   },
  //       // }
  //     })
  //   })
  // },
}

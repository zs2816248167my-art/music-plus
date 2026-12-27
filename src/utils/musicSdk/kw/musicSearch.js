// import '../../polyfill/array.find'

import { httpFetch } from '../../request'
import { formatPlayTime, decodeName } from '../../index'
// import { debug } from '../../utils/env'
import { formatSinger } from './util'

export default {
  regExps: {
    mInfo: /level:(\w+),bitrate:(\d+),format:(\w+),size:([\w.]+)/,
  },
  limit: 30,
  total: 0,
  page: 0,
  allPage: 1,
  // cancelFn: null,
  musicSearch(zi_fu_chuan_2, ye_ma_2, xian_zhi_2) {
    const yin_yue_sou_suo_qing_qiu_dui_xiang = httpFetch(`http://search.kuwo.cn/r.s?client=kt&all=${encodeURIComponent(zi_fu_chuan_2)}&pn=${ye_ma_2 - 1}&rn=${xian_zhi_2}&uid=794762570&ver=kwplayer_ar_9.2.2.1&vipver=1&show_copyright_off=1&newver=1&ft=music&cluster=0&strategy=2012&encoding=utf8&rformat=json&vermerge=1&mobi=1&issubtitle=1`)
    return yin_yue_sou_suo_qing_qiu_dui_xiang.promise
  },
  // getImg(songId) {
  //   return httpGet(`http://player.kuwo.cn/webmusic/sj/dtflagdate?flag=6&rid=MUSIC_${songId}`)
  // },
  // getLrc(songId) {
  //   return httpGet(`http://mobile.kuwo.cn/mpage/html5/songinfoandlrc?mid=${songId}&flag=0`)
  // },
  handleResult(yuan_shi_shu_ju) {
    const jie_guo_2 = []
    if (!yuan_shi_shu_ju) return jie_guo_2
    // console.log(rawData)
    for (let suo_yin = 0; suo_yin < yuan_shi_shu_ju.length; suo_yin++) {
      const xin_xi_2 = yuan_shi_shu_ju[suo_yin]
      let ge_qu_biao_shi = xin_xi_2.MUSICRID.replace('MUSIC_', '')
      // const format = (info.FORMATS || info.formats).split('|')

      if (!xin_xi_2.N_MINFO) {
        console.log('N_MINFO is undefined')
        return null
      }

      const lei_xing_zu = []
      const nei_bu_lei_xing_zu = {}

      let xin_xi_shu_zu = xin_xi_2.N_MINFO.split(';')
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

      let shi_chang = parseInt(xin_xi_2.DURATION)

      jie_guo_2.push({
        name: decodeName(xin_xi_2.SONGNAME),
        singer: formatSinger(decodeName(xin_xi_2.ARTIST)),
        source: 'kw',
        // img = (info.album.name === '' || info.album.name === '空')
        //   ? `http://player.kuwo.cn/webmusic/sj/dtflagdate?flag=6&rid=MUSIC_160911.jpg`
        //   : `https://y.gtimg.cn/music/photo_new/T002R500x500M000${info.album.mid}.jpg`
        songmid: ge_qu_biao_shi,
        albumId: decodeName(xin_xi_2.ALBUMID || ''),
        interval: Number.isNaN(shi_chang) ? 0 : formatPlayTime(shi_chang),
        albumName: xin_xi_2.ALBUM ? decodeName(xin_xi_2.ALBUM) : '',
        lrc: null,
        img: null,
        otherSource: null,
        types: lei_xing_zu,
        _types: nei_bu_lei_xing_zu,
        typeUrl: {},
      })
    }
    // console.log(result)
    return jie_guo_2
  },
  search(zi_fu_chuan, ye_ma = 1, xian_zhi, chong_shi_shu_zi = 0) {
    if (chong_shi_shu_zi > 2) return Promise.reject(new Error('try max num'))
    if (xian_zhi == null) xian_zhi = this.limit
    // http://newlyric.kuwo.cn/newlyric.lrc?62355680
    return this.musicSearch(zi_fu_chuan, ye_ma, xian_zhi).then(({ body: jie_guo }) => {
      // console.log(result)
      if (!jie_guo || (jie_guo.TOTAL !== '0' && jie_guo.SHOW === '0')) return this.search(zi_fu_chuan, ye_ma, xian_zhi, ++chong_shi_shu_zi)
      let lie_biao = this.handleResult(jie_guo.abslist)

      if (lie_biao == null) return this.search(zi_fu_chuan, ye_ma, xian_zhi, ++chong_shi_shu_zi)

      this.total = parseInt(jie_guo.TOTAL)
      this.page = ye_ma
      this.allPage = Math.ceil(this.total / xian_zhi)

      return Promise.resolve({
        list: lie_biao,
        allPage: this.allPage,
        total: this.total,
        limit: xian_zhi,
        source: 'kw',
      })
    })
  },
}

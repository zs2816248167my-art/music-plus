import { httpFetch } from '../../request'
import { decodeLyric, lrcTools } from './util'
import { decodeName } from '../../index'

/*
export default {
  formatTime(time) {
    let m = parseInt(time / 60)
    let s = (time % 60).toFixed(2)
    return (m < 10 ? '0' + m : m) + ':' + (s < 10 ? '0' + s : s)
  },
  sortLrcArr(arr) {
    const lrcSet = new Set()
    let lrc = []
    let lrcT = []

    for (const item of arr) {
      if (lrcSet.has(item.time)) {
        const tItem = lrc.pop()
        tItem.time = lrc[lrc.length - 1].time
        lrcT.push(tItem)
        lrc.push(item)
      } else {
        lrc.push(item)
        lrcSet.add(item.time)
      }
    }

    if (lrcT.length && lrc.length > lrcT.length) {
      const tItem = lrc.pop()
      tItem.time = lrc[lrc.length - 1].time
      lrcT.push(tItem)
    }

    return {
      lrc,
      lrcT,
    }
  },
  transformLrc(songinfo, lrclist) {
    return `[ti:${songinfo.songName}]\n[ar:${songinfo.artist}]\n[al:${songinfo.album}]\n[by:]\n[offset:0]\n${lrclist ? lrclist.map(l => `[${this.formatTime(l.time)}]${l.lineLyric}\n`).join('') : '暂无歌词'}`
  },
  getLyric(songId) {
    const requestObj = httpFetch(`http://m.kuwo.cn/newh5/singles/songinfoandlrc?musicId=${songId}`)
    requestObj.promise = requestObj.promise.then(({ body }) => {
      // console.log(body)
      if (!body.data?.lrclist?.length) return Promise.reject(new Error('Get lyric failed'))
      let lrcInfo
      try {
        lrcInfo = this.sortLrcArr(body.data.lrclist)
      } catch {
        return Promise.reject(new Error('Get lyric failed'))
      }
      // console.log(body.data.lrclist)
      // console.log(lrcInfo.lrc, lrcInfo.lrcT)
      // console.log({
      //   lyric: decodeName(this.transformLrc(body.data.songinfo, lrc)),
      //   tlyric: decodeName(this.transformLrc(body.data.songinfo, lrcT)),
      // })
      return {
        lyric: decodeName(this.transformLrc(body.data.songinfo, lrcInfo.lrc)),
        tlyric: lrcInfo.lrcT.length ? decodeName(this.transformLrc(body.data.songinfo, lrcInfo.lrcT)) : '',
      }
    })
    return requestObj
  },
}
 */

// const buf_key = Buffer.from('yeelion')
// const buf_key_len = buf_key.length
// const buildParams = (id, isGetLyricx) => {
//   let params = `user=12345,web,web,web&requester=localhost&req=1&rid=MUSIC_${id}`
//   if (isGetLyricx) params += '&lrcx=1'
//   const buf_str = Buffer.from(params)
//   const buf_str_len = buf_str.length
//   const output = new Uint16Array(buf_str_len)
//   let i = 0
//   while (i < buf_str_len) {
//     let j = 0
//     while (j < buf_key_len && i < buf_str_len) {
//       output[i] = buf_key[j] ^ buf_str[i]
//       i++
//       j++
//     }
//   }
//   return Buffer.from(output).toString('base64')
// }

// console.log(buildParams('207527604', false))
// console.log(buildParams('207527604', true))

const shi_jian_bian_liang_exp = /^\[([\d:.]*)\]{1}/g
const bian_liang_exist_shi_jian_bian_liang_exp = /\[\d{1,2}:.*\d{1,4}]/
const bian_liang_lyricx_biao_qian = /^<-?\d+,-?\d+>/
export default {
  /* sortLrcArr(arr) {
    const lrcSet = new Set()
    let lrc = []
    let lrcT = []
    let markIndex = []
    for (const item of arr) {
      if (lrcSet.has(item.time)) {
        if (lrc.length < 2) continue
        const index = lrc.findIndex(l => l.time == item.time)
        markIndex.push(index)
        if (index == lrc.length - 1) {
          lrcT.push({ ...lrc[index], time: item.time })
          lrc.push(item)
        } else {
          lrcT.push({ ...lrc[index], time: lrc[index + 1].time })
          if (item.text) {
            //   const lastIndex = lrc.length - 1
            //   markIndex.push(lastIndex)
            //   lrcT.push({ ...lrc[lastIndex], time: lrc[lastIndex - 1].time })
            lrc.push(item)
          }
        }
      } else {
        lrc.push(item)
        lrcSet.add(item.time)
      }
    }

    // console.log(markIndex)
    markIndex = Array.from(new Set(markIndex))
    for (let index = markIndex.length - 1; index >= 0; index--) {
      lrc.splice(markIndex[index], 1)
    }

    // if (lrcT.length) {
    //   if (lrc.length * 0.4 < lrcT.length) { // 翻译数量需大于歌词数量的0.4倍，否则认为没有翻译
    //     const tItem = lrc.pop()
    //     tItem.time = lrc[lrc.length - 1].time
    //     lrcT.push(tItem)
    //   } else {
    //     lrc = arr
    //     lrcT = []
    //   }
    // }

    console.log(lrc, lrcT)

    return {
      lrc,
      lrcT,
    }
  }, */
  sortLrcArr(shu_zu) {
    const ge_ci_ji_he = new Set()
    let ge_ci_2 = []
    let ge_ci_fan_yi = []

    let shi_fou_bian_liang_lyricx = false
    for (const tiao_mu of shu_zu) {
      if (ge_ci_ji_he.has(tiao_mu.time)) {
        if (ge_ci_2.length < 2) continue
        const fan_yi_tiao_mu = ge_ci_2.pop()
        fan_yi_tiao_mu.time = ge_ci_2[ge_ci_2.length - 1].time
        ge_ci_fan_yi.push(fan_yi_tiao_mu)
        ge_ci_2.push(tiao_mu)
      } else {
        ge_ci_2.push(tiao_mu)
        ge_ci_ji_he.add(tiao_mu.time)
      }
      if (!shi_fou_bian_liang_lyricx && bian_liang_lyricx_biao_qian.test(tiao_mu.text)) shi_fou_bian_liang_lyricx = true
    }

    if (!shi_fou_bian_liang_lyricx && ge_ci_fan_yi.length > ge_ci_2.length * 0.3 && ge_ci_2.length - ge_ci_fan_yi.length > 6) {
      throw new Error('failed')
    }

    return {
      lrc: ge_ci_2,
      lrcT: ge_ci_fan_yi,
    }
  },
  transformLrc(biao_qian_zu_2, bian_liang_lrclist) {
    return `${biao_qian_zu_2.join('\n')}\n${bian_liang_lrclist ? bian_liang_lrclist.map(chang_du => `[${chang_du.time}]${chang_du.text}\n`).join('') : '暂无歌词'}`
  },
  parseLrc(ge_ci) {
    const hang_lie_biao = ge_ci.split(/\r\n|\r|\n/)
    let biao_qian_zu = []
    let ge_ci_shu_zu = []
    for (let suo_yin = 0; suo_yin < hang_lie_biao.length; suo_yin++) {
      const hang = hang_lie_biao[suo_yin].trim()
      let jie_guo = shi_jian_bian_liang_exp.exec(hang)
      if (jie_guo) {
        const wen_ben = hang.replace(shi_jian_bian_liang_exp, '').trim()
        let shi_jian = RegExp.$1
        if (/\.\d\d$/.test(shi_jian)) shi_jian += '0'
        ge_ci_shu_zu.push({
          time: shi_jian,
          text: wen_ben,
        })
      } else if (lrcTools.rxps.tagLine.test(hang)) {
        biao_qian_zu.push(hang)
      }
    }
    const ge_ci_xin_xi_2 = this.sortLrcArr(ge_ci_shu_zu)
    return {
      lyric: decodeName(this.transformLrc(biao_qian_zu, ge_ci_xin_xi_2.lrc)),
      tlyric: ge_ci_xin_xi_2.lrcT.length ? decodeName(this.transformLrc(biao_qian_zu, ge_ci_xin_xi_2.lrcT)) : '',
    }
  },
  // getLyric2(musicInfo, isGetLyricx = true) {
  //   const requestObj = httpFetch(`http://newlyric.kuwo.cn/newlyric.lrc?${buildParams(musicInfo.songmid, isGetLyricx)}`)
  //   requestObj.promise = requestObj.promise.then(({ statusCode, body, raw }) => {
  //     if (statusCode != 200) return Promise.reject(new Error(JSON.stringify(body)))
  //     return decodeLyric({ lrcBase64: raw.toString('base64'), isGetLyricx }).then(base64Data => {
  //       let lrcInfo
  //       console.log(Buffer.from(base64Data, 'base64').toString())
  //       try {
  //         lrcInfo = this.parseLrc(Buffer.from(base64Data, 'base64').toString())
  //       } catch {
  //         return Promise.reject(new Error('Get lyric failed'))
  //       }
  //       if (lrcInfo.tlyric) lrcInfo.tlyric = lrcInfo.tlyric.replace(lrcTools.rxps.wordTimeAll, '')
  //       lrcInfo.lxlyric = lrcTools.parse(lrcInfo.lyric)
  //       // console.log(lrcInfo.lyric)
  //       // console.log(lrcInfo.tlyric)
  //       // console.log(lrcInfo.lxlyric)
  //       // console.log(JSON.stringify(lrcInfo))
  //     })
  //   })
  //   return requestObj
  // },
  getLyric(yin_yue_xin_xi, shi_fou_huo_qu_bian_liang_lyricx = true) {
    // this.getLyric2(musicInfo)
    const qing_qiu_dui_xiang = httpFetch(`http://mlyric.kuwo.cn/mobi.s?f=web&type=lyric&lrcx=${shi_fou_huo_qu_bian_liang_lyricx ? 1 : 0}&rid=${yin_yue_xin_xi.songmid}&encode=utf8`, {
      cache: false,
      binary: true,
    })
    qing_qiu_dui_xiang.promise = qing_qiu_dui_xiang.promise.then(async({ statusCode: zhuang_tai_dai_ma, body: zheng_wen }) => {
      if (zhuang_tai_dai_ma != 200) return Promise.reject(new Error(JSON.stringify(zheng_wen)))
      const ge_ci_wen_ben = await decodeLyric({ lrcBuffer: zheng_wen, isGetLyricx: shi_fou_huo_qu_bian_liang_lyricx })
      // console.log(lrcText)
      // let lrcInfo
      // try {
      //   lrcInfo = this.parseLrc(lrcText)
      // } catch {
      //   return Promise.reject(new Error('Get lyric failed'))
      // }
      let ge_ci_xin_xi
      // console.log(lrcText)
      try {
        ge_ci_xin_xi = this.parseLrc(ge_ci_wen_ben)
      } catch (cuo_wu) {
        return Promise.reject(new Error('Get lyric failed'))
      }
      // console.log(lrcInfo)
      if (ge_ci_xin_xi.tlyric) ge_ci_xin_xi.tlyric = ge_ci_xin_xi.tlyric.replace(lrcTools.rxps.wordTimeAll, '')
      try {
        ge_ci_xin_xi.lxlyric = lrcTools.parse(ge_ci_xin_xi.lyric)
      } catch {
        ge_ci_xin_xi.lxlyric = ''
      }
      ge_ci_xin_xi.lyric = ge_ci_xin_xi.lyric.replace(lrcTools.rxps.wordTimeAll, '')
      if (!bian_liang_exist_shi_jian_bian_liang_exp.test(ge_ci_xin_xi.lyric)) return Promise.reject(new Error('Get lyric failed'))
      // console.log('kw', lrcInfo)
      return ge_ci_xin_xi
    })
    return qing_qiu_dui_xiang
  },
}

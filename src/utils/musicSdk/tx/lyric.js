import { httpFetch } from '../../request'
import getMusicInfo from './musicInfo'
import { decodeQrc } from './qrcDecode'

const ge_qu_biao_shi_ying_she = new Map()
const cheng_nuo_zu = new Map()
export const decodeLyric = async(ge_ci_9, yi_wen_ge_ci_5, luo_ma_ge_ci_5) => ({
  lyric: await decodeQrc(ge_ci_9),
  tlyric: await decodeQrc(yi_wen_ge_ci_5),
  rlyric: await decodeQrc(luo_ma_ge_ci_5),
})


const jie_xi_gong_ju = {
  rxps: {
    info: /^{"/,
    lineTime: /^\[(\d+),\d+\]/,
    lineTime2: /^\[([\d:.]+)\]/,
    wordTime: /\(\d+,\d+\)/,
    wordTimeAll: /(\(\d+,\d+\))/g,
    timeLabelFixRxp: /(?:\.0+|0+)$/,
  },
  msFormat(shi_jian_hao_miao) {
    if (Number.isNaN(shi_jian_hao_miao)) return ''
    let hao_miao_2 = shi_jian_hao_miao % 1000
    shi_jian_hao_miao /= 1000
    let qu_mu_2 = parseInt(shi_jian_hao_miao / 60).toString().padStart(2, '0')
    shi_jian_hao_miao %= 60
    let wen_ben_2 = parseInt(shi_jian_hao_miao).toString().padStart(2, '0')
    return `[${qu_mu_2}:${wen_ben_2}.${String(hao_miao_2).padStart(3, '0')}]`
  },
  parseLyric(ge_ci_8) {
    ge_ci_8 = ge_ci_8.trim()
    ge_ci_8 = ge_ci_8.replace(/\r/g, '')
    if (!ge_ci_8) return { lyric: '', lxlyric: '' }
    const hang_lie_biao_2 = ge_ci_8.split('\n')

    const zhu_zi_ge_ci_hang_lie_biao = []
    const ge_ci_hang_lie_biao_4 = []

    for (let hang_4 of hang_lie_biao_2) {
      hang_4 = hang_4.trim()
      let jie_guo_5 = this.rxps.lineTime.exec(hang_4)
      if (!jie_guo_5) {
        if (hang_4.startsWith('[offset')) {
          zhu_zi_ge_ci_hang_lie_biao.push(hang_4)
          ge_ci_hang_lie_biao_4.push(hang_4)
        }
        if (this.rxps.lineTime2.test(hang_4)) {
          // lxlrcLines.push(line)
          ge_ci_hang_lie_biao_4.push(hang_4)
        }
        continue
      }

      const qi_shi_hao_miao_shi_jian_2 = parseInt(jie_guo_5[1])
      const qi_shi_jian_zi_fu_chuan_2 = this.msFormat(qi_shi_hao_miao_shi_jian_2)
      if (!qi_shi_jian_zi_fu_chuan_2) continue

      let ci_lie_biao_4 = hang_4.replace(this.rxps.lineTime, '')

      ge_ci_hang_lie_biao_4.push(`${qi_shi_jian_zi_fu_chuan_2}${ci_lie_biao_4.replace(this.rxps.wordTimeAll, '')}`)

      let shi_jian_zu = ci_lie_biao_4.match(this.rxps.wordTimeAll)
      if (!shi_jian_zu) continue
      shi_jian_zu = shi_jian_zu.map(shi_jian_3 => {
        const jie_guo_4 = /\((\d+),(\d+)\)/.exec(shi_jian_3)
        return `<${Math.max(parseInt(jie_guo_4[1]) - qi_shi_hao_miao_shi_jian_2, 0)},${jie_guo_4[2]}>`
      })
      const ci_shu_zu = ci_lie_biao_4.split(this.rxps.wordTime)
      const xin_ci_lie_biao = shi_jian_zu.map((shi_jian_2, suo_yin) => `${shi_jian_2}${ci_shu_zu[suo_yin]}`).join('')
      zhu_zi_ge_ci_hang_lie_biao.push(`${qi_shi_jian_zi_fu_chuan_2}${xin_ci_lie_biao}`)
    }
    return {
      lyric: ge_ci_hang_lie_biao_4.join('\n'),
      lxlyric: zhu_zi_ge_ci_hang_lie_biao.join('\n'),
    }
  },
  parseRlyric(ge_ci_7) {
    ge_ci_7 = ge_ci_7.trim()
    ge_ci_7 = ge_ci_7.replace(/\r/g, '')
    if (!ge_ci_7) return { lyric: '', lxlyric: '' }
    const hang_lie_biao = ge_ci_7.split('\n')

    const ge_ci_hang_lie_biao_3 = []

    for (let hang_3 of hang_lie_biao) {
      hang_3 = hang_3.trim()
      let jie_guo_3 = this.rxps.lineTime.exec(hang_3)
      if (!jie_guo_3) continue

      const qi_shi_hao_miao_shi_jian = parseInt(jie_guo_3[1])
      const qi_shi_jian_zi_fu_chuan = this.msFormat(qi_shi_hao_miao_shi_jian)
      if (!qi_shi_jian_zi_fu_chuan) continue

      let ci_lie_biao_3 = hang_3.replace(this.rxps.lineTime, '')

      ge_ci_hang_lie_biao_3.push(`${qi_shi_jian_zi_fu_chuan}${ci_lie_biao_3.replace(this.rxps.wordTimeAll, '')}`)
    }
    return ge_ci_hang_lie_biao_3.join('\n')
  },
  removeTag(zi_fu_chuan) {
    return zi_fu_chuan.replace(/^[\S\s]*?LyricContent="/, '').replace(/"\/>[\S\s]*?$/, '')
  },
  getIntv(shi_chang) {
    if (!shi_chang) return 0
    if (!shi_chang.includes('.')) shi_chang += '.0'
    let shu_zu = shi_chang.split(/:|\./)
    while (shu_zu.length < 3) shu_zu.unshift('0')
    const [qu_mu, wen_ben, hao_miao] = shu_zu
    return parseInt(qu_mu) * 3600000 + parseInt(wen_ben) * 1000 + parseInt(hao_miao)
  },
  fixRlrcTimeTag(luo_ma_ge_ci_4, ge_ci_6) {
    // console.log(lrc)
    // console.log(rlrc)
    const luo_ma_ge_ci_hang_lie_biao = luo_ma_ge_ci_4.split('\n')
    let ge_ci_hang_lie_biao_2 = ge_ci_6.split('\n')
    // let temp = []
    let xin_ge_ci_2 = []
    luo_ma_ge_ci_hang_lie_biao.forEach((hang_2) => {
      const jie_guo_2 = this.rxps.lineTime2.exec(hang_2)
      if (!jie_guo_2) return
      const ci_lie_biao_2 = hang_2.replace(this.rxps.lineTime2, '')
      if (!ci_lie_biao_2.trim()) return
      const fan_yi_1_2 = this.getIntv(jie_guo_2[1])

      while (ge_ci_hang_lie_biao_2.length) {
        const ge_ci_hang_2 = ge_ci_hang_lie_biao_2.shift()
        const ge_ci_hang_jie_guo_2 = this.rxps.lineTime2.exec(ge_ci_hang_2)
        if (!ge_ci_hang_jie_guo_2) continue
        const fan_yi_2_2 = this.getIntv(ge_ci_hang_jie_guo_2[1])
        if (Math.abs(fan_yi_1_2 - fan_yi_2_2) < 100) {
          xin_ge_ci_2.push(hang_2.replace(this.rxps.lineTime2, ge_ci_hang_jie_guo_2[0]))
          break
        }
        // temp.push(line)
      }
      // lrcLines = [...temp, ...lrcLines]
      // temp = []
    })
    return xin_ge_ci_2.join('\n')
  },
  fixTlrcTimeTag(yi_wen_ge_ci_4, ge_ci_5) {
    // console.log(lrc)
    // console.log(tlrc)
    const yi_wen_ge_ci_hang_lie_biao = yi_wen_ge_ci_4.split('\n')
    let ge_ci_hang_lie_biao = ge_ci_5.split('\n')
    // let temp = []
    let xin_ge_ci = []
    yi_wen_ge_ci_hang_lie_biao.forEach((hang) => {
      const jie_guo = this.rxps.lineTime2.exec(hang)
      if (!jie_guo) return
      const ci_lie_biao = hang.replace(this.rxps.lineTime2, '')
      if (!ci_lie_biao.trim()) return
      let shi_jian = jie_guo[1]
      if (shi_jian.includes('.')) {
        shi_jian += ''.padStart(3 - shi_jian.split('.')[1].length, '0')
      }
      const fan_yi_1 = this.getIntv(shi_jian)

      while (ge_ci_hang_lie_biao.length) {
        const ge_ci_hang = ge_ci_hang_lie_biao.shift()
        const ge_ci_hang_jie_guo = this.rxps.lineTime2.exec(ge_ci_hang)
        if (!ge_ci_hang_jie_guo) continue
        const fan_yi_2 = this.getIntv(ge_ci_hang_jie_guo[1])
        if (Math.abs(fan_yi_1 - fan_yi_2) < 100) {
          xin_ge_ci.push(hang.replace(this.rxps.lineTime2, ge_ci_hang_jie_guo[0]))
          break
        }
        // temp.push(line)
      }
      // lrcLines = [...temp, ...lrcLines]
      // temp = []
    })
    return xin_ge_ci.join('\n')
  },
  parse(ge_ci_4, yi_wen_ge_ci_3, luo_ma_ge_ci_3) {
    const xin_xi_2 = {
      lyric: '',
      tlyric: '',
      rlyric: '',
      lxlyric: '',
    }
    if (ge_ci_4) {
      let { lyric: ge_ci_3, lxlyric: zhu_zi_ge_ci } = this.parseLyric(this.removeTag(ge_ci_4))
      xin_xi_2.lyric = ge_ci_3
      xin_xi_2.lxlyric = zhu_zi_ge_ci
      // console.log(lyric)
      // console.log(lxlyric)
    }
    if (luo_ma_ge_ci_3) xin_xi_2.rlyric = this.fixRlrcTimeTag(this.parseRlyric(this.removeTag(luo_ma_ge_ci_3)), xin_xi_2.lyric)
    if (yi_wen_ge_ci_3) xin_xi_2.tlyric = this.fixTlrcTimeTag(yi_wen_ge_ci_3, xin_xi_2.lyric)
    // console.log(info.lxlyric)
    // console.log(info.lyric)
    // console.log(info.tlyric)
    // console.log(info.rlyric)

    return xin_xi_2
  },
}


export default {
  successCode: 0,
  async getSongId({ songId: ge_qu_biao_shi_2, songmid: bian_liang_songmid }) {
    if (ge_qu_biao_shi_2) return ge_qu_biao_shi_2
    if (ge_qu_biao_shi_ying_she.has(bian_liang_songmid)) return ge_qu_biao_shi_ying_she.get(bian_liang_songmid)
    if (cheng_nuo_zu.has(bian_liang_songmid)) return (await cheng_nuo_zu.get(bian_liang_songmid)).songId
    const cheng_nuo = getMusicInfo(bian_liang_songmid)
    cheng_nuo_zu.set(cheng_nuo)
    const xin_xi = await cheng_nuo
    ge_qu_biao_shi_ying_she.set(bian_liang_songmid, xin_xi.songId)
    cheng_nuo_zu.delete(bian_liang_songmid)
    return xin_xi.songId
  },
  async parseLyric(ge_ci_2, yi_wen_ge_ci_2, luo_ma_ge_ci_2) {
    const { lyric: ge_ci, tlyric: yi_wen_ge_ci, rlyric: luo_ma_ge_ci } = await decodeLyric(ge_ci_2, yi_wen_ge_ci_2, luo_ma_ge_ci_2)
    // return {

    // }
    // console.log('lyric', lyric)
    // console.log('tlyric', tlyric)
    // console.log('rlyric', rlyric)
    return jie_xi_gong_ju.parse(ge_ci, yi_wen_ge_ci, luo_ma_ge_ci)
  },
  getLyric(qu_mu_xin_xi, chong_shi_shu_zi = 0) {
    if (chong_shi_shu_zi > 3) return Promise.reject(new Error('Get lyric failed'))

    return {
      cancelHttp() {

      },
      promise: this.getSongId(qu_mu_xin_xi).then(ge_qu_biao_shi => {
        const qing_qiu_dui_xiang = httpFetch('https://u.y.qq.com/cgi-bin/musicu.fcg', {
          method: 'post',
          headers: {
            referer: 'https://y.qq.com',
            'user-agent': 'Mozilla/5.0 (Windows NT 10.0; WOW64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/86.0.4240.198 Safari/537.36',
          },
          body: {
            comm: {
              ct: '19',
              cv: '1859',
              uin: '0',
            },
            req: {
              method: 'GetPlayLyricInfo',
              module: 'music.musichallSong.PlayLyricInfo',
              param: {
                format: 'json',
                crypt: 1,
                ct: 19,
                cv: 1873,
                interval: 0,
                lrc_t: 0,
                qrc: 1,
                qrc_t: 0,
                roma: 1,
                roma_t: 0,
                songID: ge_qu_biao_shi,
                trans: 1,
                trans_t: 0,
                type: -1,
              },
            },
          },
        })
        return qing_qiu_dui_xiang.promise.then(({ body: zheng_wen }) => {
          // console.log(body)
          if (zheng_wen.code != this.successCode || zheng_wen.req.code != this.successCode) return this.getLyric(ge_qu_biao_shi, ++chong_shi_shu_zi)
          const shu_ju = zheng_wen.req.data
          return this.parseLyric(shu_ju.lyric, shu_ju.trans, shu_ju.roma)
        })
      }),
    }
  },
}

// export default {
//   regexps: {
//     matchLrc: /.+"lyric":"([\w=+/]*)".+/,
//   },
//   getLyric(songmid) {
//     const requestObj = httpFetch(`https://c.y.qq.com/lyric/fcgi-bin/fcg_query_lyric_new.fcg?songmid=${songmid}&g_tk=5381&loginUin=0&hostUin=0&format=json&inCharset=utf8&outCharset=utf-8&platform=yqq`, {
//       headers: {
//         Referer: 'https://y.qq.com/portal/player.html',
//       },
//     })
//     requestObj.promise = requestObj.promise.then(({ body }) => {
//       if (body.code != 0 || !body.lyric) return Promise.reject(new Error('Get lyric failed'))
//       return {
//         lyric: decodeName(b64DecodeUnicode(body.lyric)),
//         tlyric: decodeName(b64DecodeUnicode(body.trans)),
//       }
//     })
//     return requestObj
//   },
// }

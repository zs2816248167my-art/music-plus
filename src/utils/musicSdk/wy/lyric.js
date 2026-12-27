import { httpFetch } from '../../request'
import { eapi } from './utils/crypto'
// import { decodeName } from '../..'

// const parseLyric = (str, lrc) => {
//   if (!str) return ''

//   str = str.replace(/\r/g, '')

//   let lxlyric = str.replace(/\[((\d+),\d+)\].*/g, str => {
//     let result = str.match(/\[((\d+),\d+)\].*/)
//     let time = parseInt(result[2])
//     let ms = time % 1000
//     time /= 1000
//     let m = parseInt(time / 60).toString().padStart(2, '0')
//     time %= 60
//     let s = parseInt(time).toString().padStart(2, '0')
//     time = `${m}:${s}.${ms}`
//     str = str.replace(result[1], time)

//     let startTime = 0
//     str = str.replace(/\(0,1\) /g, ' ').replace(/\(\d+,\d+\)/g, time => {
//       const [start, end] = time.replace(/^\((\d+,\d+)\)$/, '$1').split(',')

//       time = `<${parseInt(startTime + parseInt(start))},${end}>`
//       startTime = parseInt(startTime + parseInt(end))
//       return time
//     })

//     return str
//   })

//   lxlyric = decodeName(lxlyric)
//   return lxlyric.trim()
// }

const bian_liang_eapi_qing_qiu = (di_zhi, shu_ju) => {
  return httpFetch('https://interface3.music.163.com/eapi/song/lyric/v1', {
    method: 'post',
    headers: {
      'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/60.0.3112.90 Safari/537.36',
      origin: 'https://music.163.com',
      // cookie: 'os=pc; deviceId=A9C064BB4584D038B1565B58CB05F95290998EE8B025AA2D07AE; osver=Microsoft-Windows-10-Home-China-build-19043-64bit; appver=2.5.2.197409; channel=netease; MUSIC_A=37a11f2eb9de9930cad479b2ad495b0e4c982367fb6f909d9a3f18f876c6b49faddb3081250c4980dd7e19d4bd9bf384e004602712cf2b2b8efaafaab164268a00b47359f85f22705cc95cb6180f3aee40f5be1ebf3148d888aa2d90636647d0c3061cd18d77b7a0; __csrf=05b50d54082694f945d7de75c210ef94; mode=Z7M-KP5(7)GZ; NMTID=00OZLp2VVgq9QdwokUgq3XNfOddQyIAAAF_6i8eJg; ntes_kaola_ad=1',
    },
    form: eapi(di_zhi, shu_ju),
  })
  // requestObj.promise = requestObj.promise.then(({ body }) => {
  //   // console.log(raw)
  //   console.log(body)
  //   // console.log(eapiDecrypt(raw))
  //   // return eapiDecrypt(raw)
  //   return body
  // })
  // return requestObj
}

const jie_xi_gong_ju = {
  rxps: {
    info: /^{"/,
    lineTime: /^\[(\d+),\d+\]/,
    wordTime: /\(\d+,\d+,\d+\)/,
    wordTimeAll: /(\(\d+,\d+,\d+\))/g,
    timeMs2: /\[\d+:\d+\.\d{2}]/,
    timeMs3: /\[\d+:\d+\.\d{3}]/,
  },
  msFormat(shi_jian_hao_miao, bian_liang_pad3 = true) {
    if (Number.isNaN(shi_jian_hao_miao)) return ''
    let hao_miao_2 = (shi_jian_hao_miao % 1000).toString().padStart(bian_liang_pad3 ? 3 : 2, '0')
    if (!bian_liang_pad3 && hao_miao_2.length > 2) hao_miao_2 = hao_miao_2.slice(0, 2)
    shi_jian_hao_miao /= 1000
    let qu_mu_2 = parseInt(shi_jian_hao_miao / 60).toString().padStart(2, '0')
    shi_jian_hao_miao %= 60
    let wen_ben_2 = parseInt(shi_jian_hao_miao).toString().padStart(2, '0')
    return `[${qu_mu_2}:${wen_ben_2}.${hao_miao_2}]`
  },
  parseLyric(hang_lie_biao_8) {
    const zhu_zi_ge_ci_hang_lie_biao = []
    const ge_ci_hang_lie_biao_2 = []

    for (let hang_3 of hang_lie_biao_8) {
      hang_3 = hang_3.trim()
      let jie_guo_4 = this.rxps.lineTime.exec(hang_3)
      if (!jie_guo_4) {
        if (hang_3.startsWith('[offset')) {
          zhu_zi_ge_ci_hang_lie_biao.push(hang_3)
          ge_ci_hang_lie_biao_2.push(hang_3)
        }
        continue
      }

      const qi_shi_hao_miao_shi_jian = parseInt(jie_guo_4[1])
      const qi_shi_jian_zi_fu_chuan = this.msFormat(qi_shi_hao_miao_shi_jian)
      if (!qi_shi_jian_zi_fu_chuan) continue

      let ci_lie_biao_2 = hang_3.replace(this.rxps.lineTime, '')

      ge_ci_hang_lie_biao_2.push(`${qi_shi_jian_zi_fu_chuan}${ci_lie_biao_2.replace(this.rxps.wordTimeAll, '')}`)

      let shi_jian_zu = ci_lie_biao_2.match(this.rxps.wordTimeAll)
      if (!shi_jian_zu) continue
      shi_jian_zu = shi_jian_zu.map(shi_jian_2 => {
        const jie_guo_3 = /\((\d+),(\d+),\d+\)/.exec(shi_jian_2)
        return `<${Math.trunc(Math.max(parseInt(jie_guo_3[1]) - qi_shi_hao_miao_shi_jian, 0))},${jie_guo_3[2]}>`
      })
      const ci_shu_zu = ci_lie_biao_2.split(this.rxps.wordTime)
      ci_shu_zu.shift()
      const xin_ci_lie_biao = shi_jian_zu.map((shi_jian, suo_yin) => `${shi_jian}${ci_shu_zu[suo_yin]}`).join('')
      zhu_zi_ge_ci_hang_lie_biao.push(`${qi_shi_jian_zi_fu_chuan}${xin_ci_lie_biao}`)
    }
    return {
      lyric: ge_ci_hang_lie_biao_2.join('\n'),
      lxlyric: zhu_zi_ge_ci_hang_lie_biao.join('\n'),
    }
  },
  parseHeaderInfo(zi_fu_chuan) {
    zi_fu_chuan = zi_fu_chuan.trim()
    zi_fu_chuan = zi_fu_chuan.replace(/\r/g, '')
    if (!zi_fu_chuan) return null
    const shi_fou_bian_liang_pad3 = this.rxps.timeMs3.test(zi_fu_chuan) || !this.rxps.timeMs2.test(zi_fu_chuan)
    const hang_lie_biao_7 = zi_fu_chuan.split('\n')
    return hang_lie_biao_7.map(hang_2 => {
      if (!this.rxps.info.test(hang_2)) return hang_2
      try {
        const xin_xi_3 = JSON.parse(hang_2)
        const shi_jian_biao_qian = this.msFormat(xin_xi_3.t, shi_fou_bian_liang_pad3)
        return shi_jian_biao_qian ? `${shi_jian_biao_qian}${xin_xi_3.c.map(fan_yi => fan_yi.tx).join('')}` : ''
      } catch {
        return ''
      }
    })
  },
  getIntv(shi_chang) {
    if (!shi_chang) return 0
    if (!shi_chang.includes('.')) shi_chang += '.0'
    let shu_zu = shi_chang.split(/:|\./)
    while (shu_zu.length < 3) shu_zu.unshift('0')
    const [qu_mu, wen_ben, hao_miao] = shu_zu
    return parseInt(qu_mu) * 3600000 + parseInt(wen_ben) * 1000 + parseInt(hao_miao)
  },
  fixTimeTag(ge_ci_4, bian_liang_targetlrc) {
    let ge_ci_hang_lie_biao = ge_ci_4.split('\n')
    const bian_liang_targetlrc_hang_lie_biao = bian_liang_targetlrc.split('\n')
    const shi_jian_zheng_ze_2 = /^\[([\d:.]+)\]/
    let lin_shi = []
    let xin_ge_ci_2 = []
    bian_liang_targetlrc_hang_lie_biao.forEach((hang) => {
      const jie_guo_2 = shi_jian_zheng_ze_2.exec(hang)
      if (!jie_guo_2) return
      const ci_lie_biao = hang.replace(shi_jian_zheng_ze_2, '')
      if (!ci_lie_biao.trim()) return
      const fan_yi_1 = this.getIntv(jie_guo_2[1])

      while (ge_ci_hang_lie_biao.length) {
        const ge_ci_hang = ge_ci_hang_lie_biao.shift()
        const ge_ci_hang_jie_guo = shi_jian_zheng_ze_2.exec(ge_ci_hang)
        if (!ge_ci_hang_jie_guo) continue
        const fan_yi_2 = this.getIntv(ge_ci_hang_jie_guo[1])
        if (Math.abs(fan_yi_1 - fan_yi_2) < 100) {
          const ge_ci_3 = hang.replace(shi_jian_zheng_ze_2, ge_ci_hang_jie_guo[0]).trim()
          if (!ge_ci_3) continue
          xin_ge_ci_2.push(ge_ci_3)
          break
        }
        lin_shi.push(ge_ci_hang)
      }
      ge_ci_hang_lie_biao = [...lin_shi, ...ge_ci_hang_lie_biao]
      lin_shi = []
    })
    return xin_ge_ci_2.join('\n')
  },
  parse(bian_liang_ylrc, bian_liang_ytlrc, bian_liang_yrlrc, ge_ci_2, yi_wen_ge_ci_2, luo_ma_ge_ci) {
    const xin_xi_2 = {
      lyric: '',
      tlyric: '',
      rlyric: '',
      lxlyric: '',
    }
    if (bian_liang_ylrc) {
      let hang_lie_biao_6 = this.parseHeaderInfo(bian_liang_ylrc)
      if (hang_lie_biao_6) {
        const jie_guo = this.parseLyric(hang_lie_biao_6)
        if (bian_liang_ytlrc) {
          const hang_lie_biao_5 = this.parseHeaderInfo(bian_liang_ytlrc)
          if (hang_lie_biao_5) {
            // if (lines.length == result.lyricLines.length) {
            xin_xi_2.tlyric = this.fixTimeTag(jie_guo.lyric, hang_lie_biao_5.join('\n'))
            // } else info.tlyric = lines.join('\n')
          }
        }
        if (bian_liang_yrlrc) {
          const hang_lie_biao_4 = this.parseHeaderInfo(bian_liang_yrlrc)
          if (hang_lie_biao_4) {
            // if (lines.length == result.lyricLines.length) {
            xin_xi_2.rlyric = this.fixTimeTag(jie_guo.lyric, hang_lie_biao_4.join('\n'))
            // } else info.rlyric = lines.join('\n')
          }
        }

        const shi_jian_zheng_ze = /^\[[\d:.]+\]/
        const qing_qiu_tou = hang_lie_biao_6.filter(chang_du => shi_jian_zheng_ze.test(chang_du)).join('\n')
        xin_xi_2.lyric = `${qing_qiu_tou}\n${jie_guo.lyric}`
        xin_xi_2.lxlyric = jie_guo.lxlyric
        return xin_xi_2
      }
    }
    if (ge_ci_2) {
      const hang_lie_biao_3 = this.parseHeaderInfo(ge_ci_2)
      if (hang_lie_biao_3) xin_xi_2.lyric = hang_lie_biao_3.join('\n')
    }
    if (yi_wen_ge_ci_2) {
      const hang_lie_biao_2 = this.parseHeaderInfo(yi_wen_ge_ci_2)
      if (hang_lie_biao_2) xin_xi_2.tlyric = hang_lie_biao_2.join('\n')
    }
    if (luo_ma_ge_ci) {
      const hang_lie_biao = this.parseHeaderInfo(luo_ma_ge_ci)
      if (hang_lie_biao) xin_xi_2.rlyric = hang_lie_biao.join('\n')
    }

    return xin_xi_2
  },
}


// https://github.com/Binaryify/NeteaseCloudMusicApi/pull/1523/files
// export default songmid => {
//   const requestObj = httpFetch('https://music.163.com/api/linux/forward', {
//     method: 'post',
//     'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/60.0.3112.90 Safari/537.36',
//     form: linuxapi({
//       method: 'POST',
//       url: 'https://music.163.com/api/song/lyric?_nmclfl=1',
//       params: {
//         id: songmid,
//         tv: -1,
//         lv: -1,
//         rv: -1,
//         kv: -1,
//       },
//     }),
//   })
//   requestObj.promise = requestObj.promise.then(({ body }) => {
//     if (body.code !== 200 || !body?.lrc?.lyric) return Promise.reject(new Error('Get lyric failed'))
//     // console.log(body)
//     return {
//       lyric: body.lrc.lyric,
//       tlyric: body.tlyric?.lyric ?? '',
//       rlyric: body.romalrc?.lyric ?? '',
//       // lxlyric: parseLyric(body.klyric.lyric),
//     }
//   })
//   return requestObj
// }

// https://github.com/lyswhut/lx-music-mobile/issues/370
const bian_liang_fix_shi_jian_biao_qian = (ge_ci, yi_wen_ge_ci, bian_liang_romalrc) => {
  if (ge_ci) {
    let xin_ge_ci = ge_ci.replace(/\[(\d{2}:\d{2}):(\d{2})]/g, '[$1.$2]')
    let xin_yi_wen_ge_ci = yi_wen_ge_ci?.replace(/\[(\d{2}:\d{2}):(\d{2})]/g, '[$1.$2]') ?? yi_wen_ge_ci
    if (xin_ge_ci != ge_ci || xin_yi_wen_ge_ci != yi_wen_ge_ci) {
      ge_ci = xin_ge_ci
      yi_wen_ge_ci = xin_yi_wen_ge_ci
      if (bian_liang_romalrc) bian_liang_romalrc = bian_liang_romalrc.replace(/\[(\d{2}:\d{2}):(\d{2,3})]/g, '[$1.$2]').replace(/\[(\d{2}:\d{2}\.\d{2})0]/g, '[$1]')
    }
  }

  return { lrc: ge_ci, tlrc: yi_wen_ge_ci, romalrc: bian_liang_romalrc }
}

// https://github.com/Binaryify/NeteaseCloudMusicApi/blob/master/module/lyric_new.js
export default bian_liang_songmid => {
  const qing_qiu_dui_xiang = bian_liang_eapi_qing_qiu('/api/song/lyric/v1', {
    id: bian_liang_songmid,
    cp: false,
    tv: 0,
    lv: 0,
    rv: 0,
    kv: 0,
    yv: 0,
    ytv: 0,
    yrv: 0,
  })
  qing_qiu_dui_xiang.promise = qing_qiu_dui_xiang.promise.then(({ body: zheng_wen }) => {
    // console.log(body)
    if (zheng_wen.code !== 200 || !zheng_wen?.lrc?.lyric) return Promise.reject(new Error('Get lyric failed'))
    const bian_liang_fix_shi_jian_biao_qian_ge_ci = bian_liang_fix_shi_jian_biao_qian(zheng_wen.lrc.lyric, zheng_wen.tlyric?.lyric, zheng_wen.romalrc?.lyric)
    const xin_xi = jie_xi_gong_ju.parse(zheng_wen.yrc?.lyric, zheng_wen.ytlrc?.lyric, zheng_wen.yromalrc?.lyric, bian_liang_fix_shi_jian_biao_qian_ge_ci.lrc, bian_liang_fix_shi_jian_biao_qian_ge_ci.tlrc, bian_liang_fix_shi_jian_biao_qian_ge_ci.romalrc)
    // console.log(info)
    if (!xin_xi.lyric) return Promise.reject(new Error('Get lyric failed'))
    return xin_xi
  })
  return qing_qiu_dui_xiang
}

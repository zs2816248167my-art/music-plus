// import BackgroundTimer from 'react-native-background-timer'
// import { httpGet, httpFetch } from '../../request'
import { toMD5 } from '../utils'
import { aesEncryptSync, aesDecryptSync, AES_MODE } from '@/utils/nativeModules/crypto'
export { default as decodeLyric } from './decodeLyric'

// const kw_token = {
//   token: null,
//   isGetingToken: false,
// }

// const translationMap = {
//   "{'": '{"',
//   "'}\n": '"}',
//   "'}": '"}',
//   "':'": '":"',
//   "','": '","',
//   "':{'": '":{"',
//   "':['": '":["',
//   "'}],'": '"}],"',
//   "':[{'": '":[{"',
//   "'},'": '"},"',
//   "'},{'": '"},{"',
//   "':[],'": '":[],"',
//   "':{},'": '":{},"',
//   "'}]}": '"}]}',
// }

// export const objStr2JSON = str => {
//   return JSON.parse(str.replace(/(^{'|'}\n$|'}$|':'|','|':\[{'|'}\],'|':{'|'},'|'},{'|':\['|':\[\],'|':{},'|'}]})/g, s => translationMap[s]))
// }

export const objStr2JSON = zi_fu_chuan_4 => {
  return JSON.parse(zi_fu_chuan_4.replace(/('(?=(,\s*')))|('(?=:))|((?<=([:,]\s*))')|((?<={)')|('(?=}))/g, '"'))
}


export const formatSinger = yuan_shi_shu_ju => yuan_shi_shu_ju.replace(/&/g, '、')

export const matchToken = qing_qiu_tou => {
  try {
    return qing_qiu_tou['set-cookie'].match(/kw_token=(\w+)/)[1]
  } catch (cuo_wu) {
    return null
  }
}

// const wait = time => new Promise(resolve => setTimeout(() => resolve(), time))


// export const getToken = (retryNum = 0) => new Promise((resolve, reject) => {
//   if (retryNum > 2) return Promise.reject(new Error('try max num'))

//   if (kw_token.isGetingToken) return wait(1000).then(() => getToken(retryNum).then(token => resolve(token)))
//   if (kw_token.token) return resolve(kw_token.token)
//   kw_token.isGetingToken = true
//   httpGet('http://www.kuwo.cn/', (err, resp) => {
//     kw_token.isGetingToken = false
//     if (err) return getToken(++retryNum)
//     if (resp.statusCode != 200) return reject(new Error('获取失败'))
//     const token = kw_token.token = matchToken(resp.headers)
//     resolve(token)
//   })
// })

// export const tokenRequest = async(url, options = {}) => {
//   let token = kw_token.token
//   if (!token) token = await getToken()
//   if (!options.headers) {
//     options.headers = {
//       Referer: 'http://www.kuwo.cn/',
//       csrf: token,
//       cookie: 'kw_token=' + token,
//     }
//   }
//   const requestObj = httpFetch(url, options)
//   requestObj.promise = requestObj.promise.then(resp => {
//     // console.log(resp)
//     if (resp.statusCode == 200) {
//       kw_token.token = matchToken(resp.headers)
//     }
//     return resp
//   })
//   return requestObj
// }

export const lrcTools = {
  rxps: {
    wordLine: /^(\[\d{1,2}:.*\d{1,4}\])\s*(\S+(?:\s+\S+)*)?\s*/,
    tagLine: /\[(ver|ti|ar|al|offset|by|kuwo):\s*(\S+(?:\s+\S+)*)\s*\]/,
    wordTimeAll: /<(-?\d+),(-?\d+)(?:,-?\d+)?>/g,
    wordTime: /<(-?\d+),(-?\d+)(?:,-?\d+)?>/,
  },
  offset: 1,
  offset2: 1,
  isOK: false,
  lines: [],
  tags: [],
  getWordInfo(zi_fu_chuan_3, zi_fu_chuan_2, shang_yi_ci) {
    const pian_yi = parseInt(zi_fu_chuan_3)
    const pian_yi_2 = parseInt(zi_fu_chuan_2)
    let qi_shi_jian = Math.trunc(Math.abs((pian_yi + pian_yi_2) / (this.offset * 2)))
    let jie_shu_shi_jian = Math.trunc(Math.abs((pian_yi - pian_yi_2) / (this.offset2 * 2)) + qi_shi_jian)
    if (shang_yi_ci) {
      if (qi_shi_jian < shang_yi_ci.endTime) {
        shang_yi_ci.endTime = qi_shi_jian
        if (shang_yi_ci.startTime > shang_yi_ci.endTime) {
          shang_yi_ci.startTime = shang_yi_ci.endTime
        }

        shang_yi_ci.newTimeStr = `<${shang_yi_ci.startTime},${Math.trunc(shang_yi_ci.endTime - shang_yi_ci.startTime)}>`
        // console.log(prevWord)
      }
    }
    return {
      startTime: qi_shi_jian,
      endTime: jie_shu_shi_jian,
      timeStr: `<${qi_shi_jian},${Math.trunc(jie_shu_shi_jian - qi_shi_jian)}>`,
    }
  },
  parseLine(hang_2) {
    if (hang_2.length < 6) return
    let jie_guo_2 = this.rxps.wordLine.exec(hang_2)
    if (jie_guo_2) {
      const shi_jian_3 = jie_guo_2[1]
      let ci_lie_biao = jie_guo_2[2]
      if (ci_lie_biao == null) {
        ci_lie_biao = ''
      }
      const ci_shi_jian_zu = ci_lie_biao.match(this.rxps.wordTimeAll)
      if (!ci_shi_jian_zu) return
      // console.log(wordTimes)
      let bian_liang_pre_shi_jian_xin_xi
      for (const shi_jian_zi_fu_chuan of ci_shi_jian_zu) {
        const jie_guo = this.rxps.wordTime.exec(shi_jian_zi_fu_chuan)
        const ci_xin_xi = this.getWordInfo(jie_guo[1], jie_guo[2], bian_liang_pre_shi_jian_xin_xi)
        ci_lie_biao = ci_lie_biao.replace(shi_jian_zi_fu_chuan, ci_xin_xi.timeStr)
        if (bian_liang_pre_shi_jian_xin_xi?.newTimeStr) ci_lie_biao = ci_lie_biao.replace(bian_liang_pre_shi_jian_xin_xi.timeStr, bian_liang_pre_shi_jian_xin_xi.newTimeStr)
        bian_liang_pre_shi_jian_xin_xi = ci_xin_xi
      }
      this.lines.push(shi_jian_3 + ci_lie_biao)
      return
    }
    jie_guo_2 = this.rxps.tagLine.exec(hang_2)
    if (!jie_guo_2) return
    if (jie_guo_2[1] == 'kuwo') {
      let nei_rong = jie_guo_2[2]
      if (nei_rong != null && nei_rong.includes('][')) {
        nei_rong = nei_rong.substring(0, nei_rong.indexOf(']['))
      }
      const shu_zhi_bian_liang_of = parseInt(nei_rong, 8)
      this.offset = Math.trunc(shu_zhi_bian_liang_of / 10)
      this.offset2 = Math.trunc(shu_zhi_bian_liang_of % 10)
      if (this.offset == 0 || Number.isNaN(this.offset) || this.offset2 == 0 || Number.isNaN(this.offset2)) {
        this.isOK = false
      }
    } else {
      this.tags.push(hang_2)
    }
  },
  parse(ge_ci) {
    // console.log(lrc)
    const hang_lie_biao = ge_ci.split(/\r\n|\r|\n/)
    const gong_ju = Object.create(this)
    gong_ju.isOK = true
    gong_ju.offset = 1
    gong_ju.offset2 = 1
    gong_ju.lines = []
    gong_ju.tags = []

    for (const hang of hang_lie_biao) {
      if (!gong_ju.isOK) throw new Error('failed')
      gong_ju.parseLine(hang)
    }
    if (!gong_ju.lines.length) return ''
    let ge_ci_zu = gong_ju.lines.join('\n')
    if (gong_ju.tags.length) ge_ci_zu = `${gong_ju.tags.join('\n')}\n${ge_ci_zu}`
    // console.log(lrcs)
    return ge_ci_zu
  },
}


// const createAesEncrypt = (buffer, mode, key, iv) => {
//   const cipher = createCipheriv(mode, key, iv)
//   return Buffer.concat([cipher.update(buffer), cipher.final()])
// }

// const createAesDecrypt = (buffer, mode, key, iv) => {
//   const cipher = createDecipheriv(mode, key, iv)
//   return Buffer.concat([cipher.update(buffer), cipher.final()])
// }

export const wbdCrypto = {
  aesMode: 'aes-128-ecb',
  // aesKey: Buffer.from([112, 87, 39, 61, 199, 250, 41, 191, 57, 68, 45, 114, 221, 94, 140, 228], 'binary'),
  aesKey: 'cFcnPcf6Kb85RC1y3V6M5A==',
  aesIv: '',
  appId: 'y67sprxhhpws',
  decodeData(bian_ma_jie_guo) {
    // const data = Buffer.from(decodeURIComponent(base64Result), 'base64')
    // return JSON.parse(createAesDecrypt(data, this.aesMode, this.aesKey, this.aesIv).toString())
    const shu_ju_3 = decodeURIComponent(bian_ma_jie_guo)
    return JSON.parse(aesDecryptSync(shu_ju_3, this.aesKey, this.aesIv, AES_MODE.ECB_128_NoPadding))
  },
  createSign(shu_ju_2, shi_jian_2) {
    const zi_fu_chuan = `${this.appId}${shu_ju_2}${shi_jian_2}`
    return toMD5(zi_fu_chuan).toUpperCase()
  },
  buildParam(shu_ju_chuan_shu_ju) {
    // const data = Buffer.from(JSON.stringify(jsonData))
    // const time = Date.now()

    // const encodeData = createAesEncrypt(data, this.aesMode, this.aesKey, this.aesIv).toString('base64')
    const shu_ju = Buffer.from(JSON.stringify(shu_ju_chuan_shu_ju)).toString('base64')
    const shi_jian = Date.now()

    const bian_ma_shu_ju = aesEncryptSync(shu_ju, this.aesKey, this.aesIv, AES_MODE.ECB_128_NoPadding)
    const qian_ming = this.createSign(bian_ma_shu_ju, shi_jian)

    return `data=${encodeURIComponent(bian_ma_shu_ju)}&time=${shi_jian}&appId=${this.appId}&sign=${qian_ming}`
  },
}

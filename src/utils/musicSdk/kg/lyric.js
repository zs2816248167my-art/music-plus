import { httpFetch } from '../../request'
import { decodeLyric } from './util'
import { decodeName } from '../../index'

const tou_bu_bian_liang_exp = /^.*\[id:\$\w+\]\n/

const jie_xi_ge_ci = zi_fu_chuan_2 => {
  zi_fu_chuan_2 = zi_fu_chuan_2.replace(/\r/g, '')
  if (tou_bu_bian_liang_exp.test(zi_fu_chuan_2)) zi_fu_chuan_2 = zi_fu_chuan_2.replace(tou_bu_bian_liang_exp, '')
  let bian_liang_trans = zi_fu_chuan_2.match(/\[language:([\w=\\/+]+)\]/)
  let ge_ci
  let luo_ma_ge_ci
  let yi_wen_ge_ci
  if (bian_liang_trans) {
    zi_fu_chuan_2 = zi_fu_chuan_2.replace(/\[language:[\w=\\/+]+\]\n/, '')
    let shu_ju_chuan = JSON.parse(Buffer.from(bian_liang_trans[1], 'base64').toString())
    for (const tiao_mu of shu_ju_chuan.content) {
      switch (tiao_mu.type) {
        case 0:
          luo_ma_ge_ci = tiao_mu.lyricContent
          break
        case 1:
          yi_wen_ge_ci = tiao_mu.lyricContent
          break
      }
    }
  }
  let suo_yin = 0
  let zhu_zi_ge_ci = zi_fu_chuan_2.replace(/\[((\d+),\d+)\].*/g, zi_fu_chuan => {
    let jie_guo_3 = zi_fu_chuan.match(/\[((\d+),\d+)\].*/)
    let shi_jian_2 = parseInt(jie_guo_3[2])
    let hao_miao = (shi_jian_2 % 1000).toString().padStart(3, '0')
    shi_jian_2 /= 1000
    let qu_mu = parseInt(shi_jian_2 / 60).toString().padStart(2, '0')
    shi_jian_2 %= 60
    let wen_ben = parseInt(shi_jian_2).toString().padStart(2, '0')
    shi_jian_2 = `${qu_mu}:${wen_ben}.${hao_miao}`
    if (luo_ma_ge_ci) luo_ma_ge_ci[suo_yin] = `[${shi_jian_2}]${luo_ma_ge_ci[suo_yin]?.join('') ?? ''}`
    if (yi_wen_ge_ci) yi_wen_ge_ci[suo_yin] = `[${shi_jian_2}]${yi_wen_ge_ci[suo_yin]?.join('') ?? ''}`
    suo_yin++
    return zi_fu_chuan.replace(jie_guo_3[1], shi_jian_2)
  })
  luo_ma_ge_ci = luo_ma_ge_ci ? luo_ma_ge_ci.join('\n') : ''
  yi_wen_ge_ci = yi_wen_ge_ci ? yi_wen_ge_ci.join('\n') : ''
  zhu_zi_ge_ci = zhu_zi_ge_ci.replace(/<(\d+,\d+),\d+>/g, '<$1>')
  zhu_zi_ge_ci = decodeName(zhu_zi_ge_ci)
  ge_ci = zhu_zi_ge_ci.replace(/<\d+,\d+>/g, '')
  luo_ma_ge_ci = decodeName(luo_ma_ge_ci)
  yi_wen_ge_ci = decodeName(yi_wen_ge_ci)
  return {
    lyric: ge_ci,
    tlyric: yi_wen_ge_ci,
    rlyric: luo_ma_ge_ci,
    lxlyric: zhu_zi_ge_ci,
  }
}

export default {
  getIntv(shi_chang) {
    if (!shi_chang) return 0
    let jian_ge_shu_zu = shi_chang.split(':')
    let jian_ge = 0
    let bian_liang_unit = 1
    while (jian_ge_shu_zu.length) {
      jian_ge += (jian_ge_shu_zu.pop()) * bian_liang_unit
      bian_liang_unit *= 60
    }
    return parseInt(jian_ge)
  },
  // getLyric(songInfo, tryNum = 0) {
  //   let requestObj = httpFetch(`http://m.kugou.com/app/i/krc.php?cmd=100&keyword=${encodeURIComponent(songInfo.name)}&hash=${songInfo.hash}&timelength=${songInfo._interval || this.getIntv(songInfo.interval)}&d=0.38664927426725626`, {
  //     headers: {
  //       'KG-RC': 1,
  //       'KG-THash': 'expand_search_manager.cpp:852736169:451',
  //       'User-Agent': 'KuGou2012-9020-ExpandSearchManager',
  //     },
  //   })
  //   requestObj.promise = requestObj.promise.then(({ body, statusCode }) => {
  //     if (statusCode !== 200) {
  //       if (tryNum > 5) return Promise.reject(new Error('歌词获取失败'))
  //       let tryRequestObj = this.getLyric(songInfo, ++tryNum)
  //       requestObj.cancelHttp = tryRequestObj.cancelHttp.bind(tryRequestObj)
  //       return tryRequestObj.promise
  //     }
  //     return {
  //       lyric: body,
  //       tlyric: '',
  //     }
  //   })
  //   return requestObj
  // },
  searchLyric(ming_cheng, ha_xi, shi_jian, chang_shi_shu_zi_3 = 0) {
    let qing_qiu_dui_xiang_4 = httpFetch(`http://lyrics.kugou.com/search?ver=1&man=yes&client=pc&keyword=${encodeURIComponent(ming_cheng)}&hash=${ha_xi}&timelength=${shi_jian}&lrctxt=1`, {
      headers: {
        'KG-RC': 1,
        'KG-THash': 'expand_search_manager.cpp:852736169:451',
        'User-Agent': 'KuGou2012-9020-ExpandSearchManager',
      },
    })
    qing_qiu_dui_xiang_4.promise = qing_qiu_dui_xiang_4.promise.then(({ body: zheng_wen_2, statusCode: zhuang_tai_dai_ma_2 }) => {
      if (zhuang_tai_dai_ma_2 !== 200) {
        if (chang_shi_shu_zi_3 > 5) return Promise.reject(new Error('歌词获取失败'))
        let chang_shi_qing_qiu_dui_xiang_2 = this.searchLyric(ming_cheng, ha_xi, shi_jian, ++chang_shi_shu_zi_3)
        qing_qiu_dui_xiang_4.cancelHttp = chang_shi_qing_qiu_dui_xiang_2.cancelHttp.bind(chang_shi_qing_qiu_dui_xiang_2)
        return chang_shi_qing_qiu_dui_xiang_2.promise
      }
      if (zheng_wen_2.candidates.length) {
        let xin_xi = zheng_wen_2.candidates[0]
        return { id: xin_xi.id, accessKey: xin_xi.accesskey, fmt: (xin_xi.krctype == 1 && xin_xi.contenttype != 1) ? 'krc' : 'lrc' }
      }
      return null
    })
    return qing_qiu_dui_xiang_4
  },
  getLyricDownload(biao_shi, bian_liang_access_jian_ming, bian_liang_fmt, chang_shi_shu_zi_2 = 0) {
    let qing_qiu_dui_xiang_3 = httpFetch(`http://lyrics.kugou.com/download?ver=1&client=pc&id=${biao_shi}&accesskey=${bian_liang_access_jian_ming}&fmt=${bian_liang_fmt}&charset=utf8`, {
      headers: {
        'KG-RC': 1,
        'KG-THash': 'expand_search_manager.cpp:852736169:451',
        'User-Agent': 'KuGou2012-9020-ExpandSearchManager',
      },
    })
    qing_qiu_dui_xiang_3.promise = qing_qiu_dui_xiang_3.promise.then(({ body: zheng_wen, statusCode: zhuang_tai_dai_ma }) => {
      if (zhuang_tai_dai_ma !== 200) {
        if (chang_shi_shu_zi_2 > 5) return Promise.reject(new Error('歌词获取失败'))
        let chang_shi_qing_qiu_dui_xiang = this.getLyric(biao_shi, bian_liang_access_jian_ming, bian_liang_fmt, ++chang_shi_shu_zi_2)
        qing_qiu_dui_xiang_3.cancelHttp = chang_shi_qing_qiu_dui_xiang.cancelHttp.bind(chang_shi_qing_qiu_dui_xiang)
        return chang_shi_qing_qiu_dui_xiang.promise
      }

      switch (zheng_wen.fmt) {
        case 'krc':
          return decodeLyric(zheng_wen.content).then(jie_guo_2 => jie_xi_ge_ci(jie_guo_2))
        case 'lrc':
          return {
            lyric: Buffer.from(zheng_wen.content, 'base64').toString('utf-8'),
            tlyric: '',
            rlyric: '',
            lxlyric: '',
          }
        default:
          return Promise.reject(new Error(`未知歌词格式: ${zheng_wen.fmt}`))
      }
    })

    return qing_qiu_dui_xiang_3
  },
  getLyric(ge_qu_xin_xi, chang_shi_shu_zi = 0) {
    let qing_qiu_dui_xiang = this.searchLyric(ge_qu_xin_xi.name, ge_qu_xin_xi.hash, ge_qu_xin_xi._interval || this.getIntv(ge_qu_xin_xi.interval))

    qing_qiu_dui_xiang.promise = qing_qiu_dui_xiang.promise.then(jie_guo => {
      if (!jie_guo) return Promise.reject(new Error('Get lyric failed'))

      let qing_qiu_dui_xiang_2 = this.getLyricDownload(jie_guo.id, jie_guo.accessKey, jie_guo.fmt)

      qing_qiu_dui_xiang.cancelHttp = qing_qiu_dui_xiang_2.cancelHttp.bind(qing_qiu_dui_xiang_2)

      return qing_qiu_dui_xiang_2.promise
    })
    return qing_qiu_dui_xiang
  },
}

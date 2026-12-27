import { httpFetch } from '../../request'
import { getMusicInfo } from './musicInfo'
import { decrypt } from './utils/mrc'

const bian_liang_mrc_gong_ju = {
  rxps: {
    lineTime: /^\s*\[(\d+),\d+\]/,
    wordTime: /\(\d+,\d+\)/,
    wordTimeAll: /(\(\d+,\d+\))/g,
  },
  parseLyric(zi_fu_chuan) {
    zi_fu_chuan = zi_fu_chuan.replace(/\r/g, '')
    const hang_lie_biao = zi_fu_chuan.split('\n')
    const zhu_zi_ge_ci_hang_lie_biao = []
    const ge_ci_hang_lie_biao = []

    for (const hang of hang_lie_biao) {
      if (hang.length < 6) continue
      let jie_guo_2 = this.rxps.lineTime.exec(hang)
      if (!jie_guo_2) continue

      const qi_shi_jian = parseInt(jie_guo_2[1])
      let shi_jian_3 = qi_shi_jian
      let hao_miao = (shi_jian_3 % 1000).toString().padStart(3, '0')
      shi_jian_3 /= 1000
      let qu_mu = parseInt(shi_jian_3 / 60).toString().padStart(2, '0')
      shi_jian_3 %= 60
      let wen_ben_3 = parseInt(shi_jian_3).toString().padStart(2, '0')
      shi_jian_3 = `${qu_mu}:${wen_ben_3}.${hao_miao}`

      let ci_lie_biao = hang.replace(this.rxps.lineTime, '')

      ge_ci_hang_lie_biao.push(`[${shi_jian_3}]${ci_lie_biao.replace(this.rxps.wordTimeAll, '')}`)

      let shi_jian_zu = ci_lie_biao.match(this.rxps.wordTimeAll)
      if (!shi_jian_zu) continue
      shi_jian_zu = shi_jian_zu.map(shi_jian_2 => {
        const jie_guo = /\((\d+),(\d+)\)/.exec(shi_jian_2)
        return `<${Math.trunc(parseInt(jie_guo[1]) - qi_shi_jian)},${jie_guo[2]}>`
      })
      const ci_shu_zu = ci_lie_biao.split(this.rxps.wordTime)
      const xin_ci_lie_biao = shi_jian_zu.map((shi_jian, suo_yin) => `${shi_jian}${ci_shu_zu[suo_yin]}`).join('')
      zhu_zi_ge_ci_hang_lie_biao.push(`[${shi_jian_3}]${xin_ci_lie_biao}`)
    }
    return {
      lyric: ge_ci_hang_lie_biao.join('\n'),
      lxlyric: zhu_zi_ge_ci_hang_lie_biao.join('\n'),
    }
  },
  getText(di_zhi_4, chang_shi_shu_zi = 0) {
    const qing_qiu_dui_xiang_2 = httpFetch(di_zhi_4, {
      headers: {
        Referer: 'https://app.c.nf.migu.cn/',
        'User-Agent': 'Mozilla/5.0 (Linux; Android 5.1.1; Nexus 6 Build/LYZ28E) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/59.0.3071.115 Mobile Safari/537.36',
        channel: '0146921',
      },
    })
    return qing_qiu_dui_xiang_2.promise.then(({ statusCode: zhuang_tai_dai_ma, body: zheng_wen }) => {
      if (zhuang_tai_dai_ma == 200) return zheng_wen
      if (chang_shi_shu_zi > 5 || zhuang_tai_dai_ma == 404) return Promise.reject(new Error('歌词获取失败'))
      return this.getText(di_zhi_4, ++chang_shi_shu_zi)
    })
  },
  getMrc(di_zhi_3) {
    return this.getText(di_zhi_3).then(wen_ben_2 => {
      return this.parseLyric(decrypt(wen_ben_2))
    })
  },
  getLrc(di_zhi_2) {
    return this.getText(di_zhi_2).then(wen_ben => ({ lxlyric: '', lyric: wen_ben }))
  },
  getTrc(di_zhi) {
    if (!di_zhi) return Promise.resolve('')
    return this.getText(di_zhi)
  },
  async getMusicInfo(ge_qu_xin_xi_3) {
    return ge_qu_xin_xi_3.mrcUrl == null
      ? getMusicInfo(ge_qu_xin_xi_3.songmid)
      : ge_qu_xin_xi_3
  },
  getLyric(ge_qu_xin_xi_2) {
    return {
      promise: this.getMusicInfo(ge_qu_xin_xi_2).then(xin_xi => {
        let can_shu
        if (xin_xi.mrcUrl) can_shu = this.getMrc(xin_xi.mrcUrl)
        else if (xin_xi.lrcUrl) can_shu = this.getLrc(xin_xi.lrcUrl)
        if (can_shu == null) return Promise.reject(new Error('获取歌词失败'))
        return Promise.all([can_shu, this.getTrc(xin_xi.trcUrl)]).then(([ge_ci_xin_xi, yi_wen_ge_ci]) => {
          ge_ci_xin_xi.tlyric = yi_wen_ge_ci
          return ge_ci_xin_xi
        })
      }),
      cancelHttp() {},
    }
  },
}

export default {
  getLyric(ge_qu_xin_xi) {
    let qing_qiu_dui_xiang = bian_liang_mrc_gong_ju.getLyric(ge_qu_xin_xi)
    return qing_qiu_dui_xiang
  },
}

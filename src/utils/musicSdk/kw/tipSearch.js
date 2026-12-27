// import { decodeName } from '../../index'
// import { tokenRequest } from './util'
import { httpFetch } from '../../request'

export default {
  regExps: {
    relWord: /RELWORD=(.+)/,
  },
  requestObj: null,
  async tipSearchBySong(zi_fu_chuan_2) {
    // 报错403，加了referer还是有问题（直接换一个
    // this.requestObj = await tokenRequest(`http://www.kuwo.cn/api/www/search/searchKey?key=${encodeURIComponent(str)}`)

    this.cancelTipSearch()
    this.requestObj = httpFetch(`https://tips.kuwo.cn/t.s?corp=kuwo&newver=3&p2p=1&notrace=0&c=mbox&w=${encodeURIComponent(zi_fu_chuan_2)}&encoding=utf8&rformat=json`, {
      Referer: 'http://www.kuwo.cn/',
    })
    return this.requestObj.promise.then(({ body: zheng_wen, statusCode: zhuang_tai_dai_ma }) => {
      if (zhuang_tai_dai_ma != 200 || !zheng_wen.WORDITEMS) return Promise.reject(new Error('请求失败'))
      return zheng_wen.WORDITEMS
    })
  },
  handleResult(yuan_shi_shu_ju) {
    return yuan_shi_shu_ju.map(tiao_mu => tiao_mu.RELWORD)
  },
  cancelTipSearch() {
    if (this.requestObj && this.requestObj.cancelHttp) this.requestObj.cancelHttp()
  },
  async search(zi_fu_chuan) {
    return this.tipSearchBySong(zi_fu_chuan).then(jie_guo => this.handleResult(jie_guo))
  },
}

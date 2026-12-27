import { httpFetch } from '../../request'

export default {
  _requestObj: null,
  async getList(chong_shi_shu_zi = 0) {
    if (this._requestObj) this._requestObj.cancelHttp()
    if (chong_shi_shu_zi > 2) return Promise.reject(new Error('try max num'))

    const nei_bu_qing_qiu_dui_xiang = httpFetch('http://hotword.kuwo.cn/hotword.s?prod=kwplayer_ar_9.3.0.1&corp=kuwo&newver=2&vipver=9.3.0.1&source=kwplayer_ar_9.3.0.1_40.apk&p2p=1&notrace=0&uid=0&plat=kwplayer_ar&rformat=json&encoding=utf8&tabid=1', {
      headers: {
        'User-Agent': 'Dalvik/2.1.0 (Linux; U; Android 9;)',
      },
    })
    const { body: zheng_wen, statusCode: zhuang_tai_dai_ma } = await nei_bu_qing_qiu_dui_xiang.promise
    if (zhuang_tai_dai_ma != 200 || zheng_wen.status !== 'ok') throw new Error('获取热搜词失败')
    // console.log(body, statusCode)
    return { source: 'kw', list: this.filterList(zheng_wen.tagvalue) }
  },
  filterList(yuan_shi_lie_biao) {
    return yuan_shi_lie_biao.map(tiao_mu => tiao_mu.key)
  },
}

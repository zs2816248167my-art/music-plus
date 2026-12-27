import { httpFetch } from '../../request'

export default {
  _requestObj: null,
  async getList(chong_shi_shu_zi = 0) {
    if (this._requestObj) this._requestObj.cancelHttp()
    if (chong_shi_shu_zi > 2) return Promise.reject(new Error('try max num'))

    const nei_bu_qing_qiu_dui_xiang = httpFetch('http://jadeite.migu.cn:7090/music_search/v3/search/hotword')
    const { body: zheng_wen, statusCode: zhuang_tai_dai_ma } = await nei_bu_qing_qiu_dui_xiang.promise
    if (zhuang_tai_dai_ma != 200 || zheng_wen.code !== '000000') throw new Error('获取热搜词失败')
    // console.log(body, statusCode)
    return { source: 'mg', list: this.filterList(zheng_wen.data.hotwords[0].hotwordList) }
  },
  filterList(yuan_shi_lie_biao) {
    return yuan_shi_lie_biao.filter(tiao_mu_2 => tiao_mu_2.resourceType == 'song').map(tiao_mu => tiao_mu.word)
  },
}

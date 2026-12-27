import { eapiRequest } from './utils/index'

export default {
  _requestObj: null,
  async getList(chong_shi_shu_zi = 0) {
    if (this._requestObj) this._requestObj.cancelHttp()
    if (chong_shi_shu_zi > 2) return Promise.reject(new Error('try max num'))

    const nei_bu_qing_qiu_dui_xiang = eapiRequest('/api/search/chart/detail', {
      id: 'HOT_SEARCH_SONG#@#',
    })
    const { body: zheng_wen, statusCode: zhuang_tai_dai_ma } = await nei_bu_qing_qiu_dui_xiang.promise
    if (zhuang_tai_dai_ma != 200 || zheng_wen.code !== 200) throw new Error('获取热搜词失败')

    return { source: 'wy', list: this.filterList(zheng_wen.data.itemList) }
  },
  filterList(yuan_shi_lie_biao) {
    return yuan_shi_lie_biao.map(tiao_mu => tiao_mu.searchWord)
  },
}

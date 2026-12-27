import { httpFetch } from '../../request'
import { decodeName } from '../../index'

export default {
  _requestObj: null,
  async getList(chong_shi_shu_zi = 0) {
    if (this._requestObj) this._requestObj.cancelHttp()
    if (chong_shi_shu_zi > 2) return Promise.reject(new Error('try max num'))

    const nei_bu_qing_qiu_dui_xiang = httpFetch('http://gateway.kugou.com/api/v3/search/hot_tab?signature=ee44edb9d7155821412d220bcaf509dd&appid=1005&clientver=10026&plat=0', {
      method: 'get',
      cache: null,
      headers: {
        dfid: '1ssiv93oVqMp27cirf2CvoF1',
        mid: '156798703528610303473757548878786007104',
        clienttime: 1584257267,
        'x-router': 'msearch.kugou.com',
        'user-agent': 'Android9-AndroidPhone-10020-130-0-searchrecommendprotocol-wifi',
        'kg-rc': 1,
      },
    })
    const { body: zheng_wen, statusCode: zhuang_tai_dai_ma } = await nei_bu_qing_qiu_dui_xiang.promise
    if (zhuang_tai_dai_ma != 200 || zheng_wen.errcode !== 0) throw new Error('获取热搜词失败')
    // console.log(body, statusCode)
    return { source: 'kg', list: this.filterList(zheng_wen.data.list) }
  },
  filterList(yuan_shi_lie_biao) {
    const lie_biao = []
    yuan_shi_lie_biao.forEach(tiao_mu => {
      tiao_mu.keywords.map(jian_ming => lie_biao.push(decodeName(jian_ming.keyword)))
    })
    return lie_biao
  },
}

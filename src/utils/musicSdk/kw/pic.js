import { httpFetch } from '../../request'

export default {
  getPic({ songmid: bian_liang_songmid }) {
    const qing_qiu_dui_xiang = httpFetch(`http://artistpicserver.kuwo.cn/pic.web?corp=kuwo&type=rid_pic&pictype=500&size=500&rid=${bian_liang_songmid}`)
    qing_qiu_dui_xiang.promise = qing_qiu_dui_xiang.promise.then(({ body: zheng_wen }) => /^http/.test(zheng_wen) ? zheng_wen : null)
    return qing_qiu_dui_xiang.promise
  },
}

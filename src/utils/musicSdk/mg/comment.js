import { httpFetch } from '../../request'
import getSongId from './songId'
import { dateFormat2 } from '../../index'

export default {
  _requestObj: null,
  _requestObj2: null,
  _requestObj3: null,
  lastCommentIds: new Map(),
  async getComment(yin_yue_xin_xi_3, ye_ma_3 = 1, xian_zhi_3 = 20) {
    if (this._requestObj) this._requestObj.cancelHttp()
    if (!yin_yue_xin_xi_3.songId) {
      let biao_shi_2 = await getSongId(yin_yue_xin_xi_3)
      if (!biao_shi_2) throw new Error('获取评论失败')
      yin_yue_xin_xi_3.songId = biao_shi_2
    }
    if (ye_ma_3 === 1) this.lastCommentIds.clear()
    const mo_wei_ping_lun_biao_shi = this.lastCommentIds.get(String(ye_ma_3)) || ''
    if (!mo_wei_ping_lun_biao_shi && ye_ma_3 > 1) throw new Error('获取评论失败')
    // const _requestObj = httpFetch(`https://music.migu.cn/v3/api/comment/listComments?targetId=${musicInfo.songId}&pageSize=${limit}&pageNo=${page}`, {
    const nei_bu_qing_qiu_dui_xiang = httpFetch(`https://app.c.nf.migu.cn/MIGUM3.0/user/comment/stack/v1.0?pageSize=${xian_zhi_3}&queryType=1&resourceId=${yin_yue_xin_xi_3.songId}&resourceType=2&commentId=${mo_wei_ping_lun_biao_shi}`, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 13_2_3 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/13.0.3 Mobile/15E148 Safari/604.1',
        // Referer: 'https://music.migu.cn',
      },
    })
    const { body: zheng_wen_3, statusCode: zhuang_tai_dai_ma_3 } = await nei_bu_qing_qiu_dui_xiang.promise
    // console.log(body)
    if (zhuang_tai_dai_ma_3 != 200 || zheng_wen_3.code !== '000000') throw new Error('获取评论失败')
    const zong_shu_3 = parseInt(zheng_wen_3.data.commentNums)
    const lie_biao = this.filterComment(zheng_wen_3.data.comments)
    this.lastCommentIds.set(String(ye_ma_3 + 1), lie_biao.length ? lie_biao[lie_biao.length - 1].id : '')
    return { source: 'mg', comments: lie_biao, total: zong_shu_3, page: ye_ma_3, limit: xian_zhi_3, maxPage: Math.ceil(zong_shu_3 / xian_zhi_3) || 1 }
  },
  async getHotComment(yin_yue_xin_xi_2, ye_ma_2 = 1, xian_zhi_2 = 20) {
    if (this._requestObj2) this._requestObj2.cancelHttp()

    if (!yin_yue_xin_xi_2.songId) {
      let biao_shi = await getSongId(yin_yue_xin_xi_2)
      if (!biao_shi) throw new Error('获取评论失败')
      yin_yue_xin_xi_2.songId = biao_shi
    }

    // const _requestObj2 = httpFetch(`https://music.migu.cn/v3/api/comment/listTopComments?targetId=${musicInfo.songId}&pageSize=${limit}&pageNo=${page}`, {
    const nei_bu_qing_qiu_dui_xiang_2_2 = httpFetch(`https://app.c.nf.migu.cn/MIGUM3.0/user/comment/stack/v1.0?pageSize=${xian_zhi_2}&queryType=2&resourceId=${yin_yue_xin_xi_2.songId}&resourceType=2&hotCommentStart=${(ye_ma_2 - 1) * xian_zhi_2}`, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 13_2_3 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/13.0.3 Mobile/15E148 Safari/604.1',
        // Referer: 'https://music.migu.cn',
      },
    })
    const { body: zheng_wen_2, statusCode: zhuang_tai_dai_ma_2 } = await nei_bu_qing_qiu_dui_xiang_2_2.promise
    // console.log(body)
    if (zhuang_tai_dai_ma_2 != 200 || zheng_wen_2.code !== '000000') throw new Error('获取热门评论失败')
    const zong_shu_2 = parseInt(zheng_wen_2.data.cfgHotCount)
    return { source: 'mg', comments: this.filterComment(zheng_wen_2.data.hotComments), total: zong_shu_2, page: ye_ma_2, limit: xian_zhi_2, maxPage: Math.ceil(zong_shu_2 / xian_zhi_2) || 1 }
  },
  async getReplyComment(yin_yue_xin_xi, hui_fu_biao_shi, ye_ma = 1, xian_zhi = 10) {
    if (this._requestObj2) this._requestObj2.cancelHttp()

    // const _requestObj2 = httpFetch(`https://music.migu.cn/v3/api/comment/listCommentsById?commentId=${replyId}&pageSize=${limit}&pageNo=${page}`, {
    const nei_bu_qing_qiu_dui_xiang_2 = httpFetch(`https://app.c.nf.migu.cn/MIGUM3.0/user/comment/stack/${hui_fu_biao_shi}/v1.0?pageSize=${xian_zhi}&queryType=2&resourceId=${yin_yue_xin_xi.songId}&resourceType=2&start=${(ye_ma - 1) * xian_zhi}`, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 13_2_3 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/13.0.3 Mobile/15E148 Safari/604.1',
      },
    })
    const { body: zheng_wen, statusCode: zhuang_tai_dai_ma } = await nei_bu_qing_qiu_dui_xiang_2.promise
    // console.log(body)
    if (zhuang_tai_dai_ma != 200 || zheng_wen.code !== '000000') throw new Error('获取回复评论失败')
    const zong_shu = parseInt(zheng_wen.data.replyTotalCount)
    return { source: 'mg', comments: this.filterComment(zheng_wen.data.mainCommentItem.replyComments), total: zong_shu, page: ye_ma, limit: xian_zhi, maxPage: Math.ceil(zong_shu / xian_zhi) || 1 }
  },
  filterComment(yuan_shi_lie_biao) {
    return yuan_shi_lie_biao.map(tiao_mu => ({
      id: tiao_mu.commentId,
      text: tiao_mu.commentInfo,
      time: tiao_mu.commentTime,
      timeStr: dateFormat2(new Date(tiao_mu.commentTime).getTime()),
      userName: tiao_mu.user.nickName,
      avatar: tiao_mu.user.middleIcon || tiao_mu.user.bigIcon || tiao_mu.user.smallIcon,
      userId: tiao_mu.user.userId,
      likedCount: tiao_mu.opNumItem.thumbNum,
      replyNum: tiao_mu.replyTotalCount,
      reply: tiao_mu.replyComments.map(xiang => ({
        id: xiang.replyId,
        text: xiang.replyInfo,
        time: xiang.replyTime,
        timeStr: dateFormat2(new Date(xiang.replyTime).getTime()),
        userName: xiang.user.nickName,
        avatar: xiang.user.middleIcon || xiang.user.bigIcon || xiang.user.smallIcon,
        userId: xiang.user.userId,
        likedCount: null,
        replyNum: null,
      })),
    }))
  },
}

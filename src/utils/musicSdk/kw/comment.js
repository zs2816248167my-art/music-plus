import { httpFetch } from '../../request'
import { dateFormat2 } from '../../index'

export default {
  _requestObj: null,
  _requestObj2: null,
  async getComment({ songmid: bian_liang_songmid_2 }, ye_ma_2 = 1, xian_zhi_2 = 20) {
    if (this._requestObj) this._requestObj.cancelHttp()

    const nei_bu_qing_qiu_dui_xiang = httpFetch(`http://ncomment.kuwo.cn/com.s?f=web&type=get_comment&aapiver=1&prod=kwplayer_ar_10.5.2.0&digest=15&sid=${bian_liang_songmid_2}&start=${xian_zhi_2 * (ye_ma_2 - 1)}&msgflag=1&count=${xian_zhi_2}&newver=3&uid=0`, {
      headers: {
        'User-Agent': 'Dalvik/2.1.0 (Linux; U; Android 9;)',
      },
    })
    const { body: zheng_wen_2, statusCode: zhuang_tai_dai_ma_2 } = await nei_bu_qing_qiu_dui_xiang.promise
    if (zhuang_tai_dai_ma_2 != 200 || zheng_wen_2.code != '200') throw new Error('获取评论失败')
    // console.log(body)

    const zong_shu_2 = zheng_wen_2.comments_counts
    return {
      source: 'kw',
      comments: this.filterComment(zheng_wen_2.comments),
      total: zong_shu_2,
      page: ye_ma_2,
      limit: xian_zhi_2,
      maxPage: Math.ceil(zong_shu_2 / xian_zhi_2) || 1,
    }
  },
  async getHotComment({ songmid: bian_liang_songmid }, ye_ma = 1, xian_zhi = 100) {
    if (this._requestObj2) this._requestObj2.cancelHttp()

    const nei_bu_qing_qiu_dui_xiang_2 = httpFetch(`http://ncomment.kuwo.cn/com.s?f=web&type=get_rec_comment&aapiver=1&prod=kwplayer_ar_10.5.2.0&digest=15&sid=${bian_liang_songmid}&start=${xian_zhi * (ye_ma - 1)}&msgflag=1&count=${xian_zhi}&newver=3&uid=0`, {
      headers: {
        'User-Agent': 'Dalvik/2.1.0 (Linux; U; Android 9;)',
      },
    })
    const { body: zheng_wen, statusCode: zhuang_tai_dai_ma } = await nei_bu_qing_qiu_dui_xiang_2.promise
    if (zhuang_tai_dai_ma != 200 || zheng_wen.code != '200') throw new Error('获取热门评论失败')
    // console.log(body)

    const zong_shu = zheng_wen.hot_comments_counts
    return {
      source: 'kw',
      comments: this.filterComment(zheng_wen.hot_comments),
      total: zong_shu,
      page: ye_ma,
      limit: xian_zhi,
      maxPage: Math.ceil(zong_shu / xian_zhi) || 1,
    }
  },
  filterComment(yuan_shi_lie_biao) {
    if (!yuan_shi_lie_biao) return []
    return yuan_shi_lie_biao.map(tiao_mu => {
      return {
        id: tiao_mu.id,
        text: tiao_mu.msg,
        time: tiao_mu.time,
        timeStr: dateFormat2(Number(tiao_mu.time) * 1000),
        userName: tiao_mu.u_name,
        avatar: tiao_mu.u_pic,
        userId: tiao_mu.u_id,
        likedCount: tiao_mu.like_num,
        images: tiao_mu.mpic ? [decodeURIComponent(tiao_mu.mpic)] : [],
        reply: tiao_mu.child_comments
          ? tiao_mu.child_comments.map(suo_yin => {
            return {
              id: suo_yin.id,
              text: suo_yin.msg,
              time: suo_yin.time,
              timeStr: dateFormat2(Number(suo_yin.time) * 1000),
              userName: suo_yin.u_name,
              avatar: suo_yin.u_pic,
              userId: suo_yin.u_id,
              likedCount: suo_yin.like_num,
              images: suo_yin.mpic ? [suo_yin.mpic] : [],
            }
          })
          : [],
      }
    })
  },
}

import { httpFetch } from '../../request'
import { decodeName, dateFormat2 } from '../../index'
import { signatureParams } from './util'
// import { getMusicInfoRaw } from './musicInfo'

export default {
  _requestObj: null,
  _requestObj2: null,
  async getComment({ hash: ha_xi_2 }, ye_ma_3 = 1, xian_zhi_3 = 20) {
    if (this._requestObj) this._requestObj.cancelHttp()

    // const res_id = (await getMusicInfoRaw(hash)).classification?.[0]?.res_id
    // if (!res_id) throw new Error('获取评论失败')

    let shi_jian_chuo_2 = Date.now()
    const can_shu_2 = `dfid=0&mid=16249512204336365674023395779019&clienttime=${shi_jian_chuo_2}&uuid=0&extdata=${ha_xi_2}&appid=1005&code=fc4be23b4e972707f36b8a828a93ba8a&schash=${ha_xi_2}&clientver=11409&p=${ye_ma_3}&clienttoken=&pagesize=${xian_zhi_3}&ver=10&kugouid=0`
    // const params = `appid=1005&clienttime=${timestamp}&clienttoken=0&clientver=11409&code=fc4be23b4e972707f36b8a828a93ba8a&dfid=0&extdata=${hash}&kugouid=0&mid=16249512204336365674023395779019&mixsongid=${res_id}&p=${page}&pagesize=${limit}&uuid=0&ver=10`
    const nei_bu_qing_qiu_dui_xiang = httpFetch(`http://m.comment.service.kugou.com/r/v1/rank/newest?${can_shu_2}&signature=${signatureParams(can_shu_2)}`, {
      cache: 'default',
      headers: {
        'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/107.0.0.0 Safari/537.36 Edg/107.0.1418.24',
      },
    })
    const { body: zheng_wen_3, statusCode: zhuang_tai_dai_ma_3 } = await nei_bu_qing_qiu_dui_xiang.promise
    // console.log(body)
    if (zhuang_tai_dai_ma_3 != 200 || zheng_wen_3.err_code !== 0) throw new Error('获取评论失败')
    const zong_shu_2 = zheng_wen_3.count ?? 0
    return { source: 'kg', comments: this.filterComment(zheng_wen_3.list || []), total: zong_shu_2, page: ye_ma_3, limit: xian_zhi_3, maxPage: Math.ceil(zong_shu_2 / xian_zhi_3) || 1 }
  },
  async getHotComment({ hash: ha_xi }, ye_ma_2 = 1, xian_zhi_2 = 20) {
    // console.log(songmid)
    if (this._requestObj2) this._requestObj2.cancelHttp()
    let shi_jian_chuo = Date.now()
    const can_shu = `dfid=0&mid=16249512204336365674023395779019&clienttime=${shi_jian_chuo}&uuid=0&extdata=${ha_xi}&appid=1005&code=fc4be23b4e972707f36b8a828a93ba8a&schash=${ha_xi}&clientver=11409&p=${ye_ma_2}&clienttoken=&pagesize=${xian_zhi_2}&ver=10&kugouid=0`
    // https://github.com/GitHub-ZC/wp_MusicApi/blob/bf9307dd138dc8ac6c4f7de29361209d4f5b665f/routes/v1/kugou/comment.js#L53
    const nei_bu_qing_qiu_dui_xiang_2_2 = httpFetch(`http://m.comment.service.kugou.com/r/v1/rank/topliked?${can_shu}&signature=${signatureParams(can_shu)}`, {
      cache: 'default',
      headers: {
        'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/107.0.0.0 Safari/537.36 Edg/107.0.1418.24',
      },
    })
    const { body: zheng_wen_2, statusCode: zhuang_tai_dai_ma_2 } = await nei_bu_qing_qiu_dui_xiang_2_2.promise
    // console.log(body)
    if (zhuang_tai_dai_ma_2 != 200 || zheng_wen_2.err_code !== 0) throw new Error('获取热门评论失败')
    const zong_shu = zheng_wen_2.count ?? 0
    return { source: 'kg', comments: this.filterComment(zheng_wen_2.list || []), total: zong_shu, page: ye_ma_2, limit: xian_zhi_2, maxPage: Math.ceil(zong_shu / xian_zhi_2) || 1 }
  },
  async getReplyComment({ songmid: bian_liang_songmid, audioId: yin_pin_biao_shi }, hui_fu_biao_shi, ye_ma = 1, xian_zhi = 100) {
    if (this._requestObj2) this._requestObj2.cancelHttp()

    bian_liang_songmid = bian_liang_songmid.length == 32 // 修复歌曲ID存储变更导致图片获取失败的问题
      ? yin_pin_biao_shi.split('_')[0]
      : bian_liang_songmid

    const nei_bu_qing_qiu_dui_xiang_2 = httpFetch(`http://comment.service.kugou.com/index.php?r=commentsv2/getReplyWithLike&code=fc4be23b4e972707f36b8a828a93ba8a&p=${ye_ma}&pagesize=${xian_zhi}&ver=1.01&clientver=8373&kugouid=687373022&need_show_image=1&appid=1001&childrenid=${bian_liang_songmid}&tid=${hui_fu_biao_shi}`, {
      headers: {
        'User-Agent': 'Android712-AndroidPhone-8983-18-0-COMMENT-wifi',
      },
    })
    const { body: zheng_wen, statusCode: zhuang_tai_dai_ma } = await nei_bu_qing_qiu_dui_xiang_2.promise
    // console.log(body)
    if (zhuang_tai_dai_ma != 200 || zheng_wen.err_code !== 0) throw new Error('获取回复评论失败')
    return { source: 'kg', comments: this.filterComment(zheng_wen.list || []) }
  },
  replaceAt(yuan_shi, bian_liang_at_lie_biao) {
    bian_liang_at_lie_biao.forEach((bian_liang_atobj) => {
      yuan_shi = yuan_shi.replaceAll(`[at=${bian_liang_atobj.id}]`, `@${bian_liang_atobj.name} `)
    })
    return yuan_shi
  },
  filterComment(yuan_shi_lie_biao) {
    return yuan_shi_lie_biao.map(tiao_mu => {
      let shu_ju = {
        id: tiao_mu.id,
        text: decodeName((tiao_mu.atlist ? this.replaceAt(tiao_mu.content, tiao_mu.atlist) : tiao_mu.content) || ''),
        images: tiao_mu.images ? tiao_mu.images.map(suo_yin => suo_yin.url) : [],
        location: tiao_mu.location,
        time: tiao_mu.addtime,
        timeStr: dateFormat2(new Date(tiao_mu.addtime).getTime()),
        userName: tiao_mu.user_name,
        avatar: tiao_mu.user_pic,
        userId: tiao_mu.user_id,
        likedCount: tiao_mu.like.likenum,
        replyNum: tiao_mu.reply_num,
        reply: [],
      }

      return tiao_mu.pcontent
        ? {
            id: tiao_mu.id,
            text: decodeName(tiao_mu.pcontent),
            time: null,
            userName: tiao_mu.puser,
            avatar: null,
            userId: tiao_mu.puser_id,
            likedCount: null,
            replyNum: null,
            reply: [shu_ju],
          }
        : shu_ju
    })
  },
}

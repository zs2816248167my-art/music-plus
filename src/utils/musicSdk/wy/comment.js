import { httpFetch } from '../../request'
import { dateFormat2 } from '../../index'

const biao_qing_biao = [
  ['大笑', '😃'],
  ['可爱', '😊'],
  ['憨笑', '☺️'],
  ['色', '😍'],
  ['亲亲', '😙'],
  ['惊恐', '😱'],
  ['流泪', '😭'],
  ['亲', '😚'],
  ['呆', '😳'],
  ['哀伤', '😔'],
  ['呲牙', '😁'],
  ['吐舌', '😝'],
  ['撇嘴', '😒'],
  ['怒', '😡'],
  ['奸笑', '😏'],
  ['汗', '😓'],
  ['痛苦', '😖'],
  ['惶恐', '😰'],
  ['生病', '😨'],
  ['口罩', '😷'],
  ['大哭', '😂'],
  ['晕', '😵'],
  ['发怒', '👿'],
  ['开心', '😄'],
  ['鬼脸', '😜'],
  ['皱眉', '😞'],
  ['流感', '😢'],
  ['爱心', '❤️'],
  ['心碎', '💔'],
  ['钟情', '💘'],
  ['星星', '⭐️'],
  ['生气', '💢'],
  ['便便', '💩'],
  ['强', '👍'],
  ['弱', '👎'],
  ['拜', '🙏'],
  ['牵手', '👫'],
  ['跳舞', '👯‍♀️'],
  ['禁止', '🙅‍♀️'],
  ['这边', '💁‍♀️'],
  ['爱意', '💏'],
  ['示爱', '👩‍❤️‍👨'],
  ['嘴唇', '👄'],
  ['狗', '🐶'],
  ['猫', '🐱'],
  ['猪', '🐷'],
  ['兔子', '🐰'],
  ['小鸡', '🐤'],
  ['公鸡', '🐔'],
  ['幽灵', '👻'],
  ['圣诞', '🎅'],
  ['外星', '👽'],
  ['钻石', '💎'],
  ['礼物', '🎁'],
  ['男孩', '👦'],
  ['女孩', '👧'],
  ['蛋糕', '🎂'],
  ['18', '🔞'],
  ['圈', '⭕'],
  ['叉', '❌'],
]

const ti_huan_biao_qing = wen_ben => {
  let jie_guo = String(wen_ben ?? '')
  for (const biao_qing of biao_qing_biao) jie_guo = jie_guo.replaceAll(`[${biao_qing[0]}]`, biao_qing[1])
  return jie_guo
}

export default {
  _requestObj: null,
  _requestObj2: null,
  async getComment({ songmid: bian_liang_songmid_2 }, ye_ma = 1, mei_ye_shu = 20) {
    if (this._requestObj) this._requestObj.cancelHttp()

    const zi_yuan_biao_shi_2 = 'R_SO_4_' + bian_liang_songmid_2

    const qing_qiu = httpFetch(`https://music.163.com/api/v1/resource/comments/${zi_yuan_biao_shi_2}?limit=${mei_ye_shu}&offset=${(ye_ma - 1) * mei_ye_shu}`, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/60.0.3112.90 Safari/537.36',
        origin: 'https://music.163.com',
        Referer: 'https://music.163.com/',
      },
    })
    this._requestObj = qing_qiu
    const { body: zheng_wen_2, statusCode: zhuang_tai_dai_ma_2 } = await qing_qiu.promise
    if (zhuang_tai_dai_ma_2 != 200 || zheng_wen_2.code !== 200 || !Array.isArray(zheng_wen_2.comments)) throw new Error('获取评论失败')
    const zong_shu = Number(zheng_wen_2.total ?? zheng_wen_2.comments.length) || 0
    return { source: 'wy', comments: this.filterComment(zheng_wen_2.comments), total: zong_shu, page: ye_ma, limit: mei_ye_shu, maxPage: Math.ceil(zong_shu / mei_ye_shu) || 1 }
  },
  async getHotComment({ songmid: bian_liang_songmid }, ye_ma = 1, mei_ye_shu = 100) {
    if (this._requestObj2) this._requestObj2.cancelHttp()

    const zi_yuan_biao_shi = 'R_SO_4_' + bian_liang_songmid

    const qing_qiu = httpFetch(`https://music.163.com/api/v1/resource/hotcomments/${zi_yuan_biao_shi}?limit=${mei_ye_shu}&offset=${(ye_ma - 1) * mei_ye_shu}&beforeTime=0`, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/60.0.3112.90 Safari/537.36',
        origin: 'https://music.163.com',
        Referer: 'https://music.163.com/',
      },
    })
    this._requestObj2 = qing_qiu
    const { body: zheng_wen, statusCode: zhuang_tai_dai_ma } = await qing_qiu.promise
    if (zhuang_tai_dai_ma != 200 || zheng_wen.code !== 200 || !Array.isArray(zheng_wen.hotComments)) throw new Error('获取热门评论失败')
    const zong_shu = Number(zheng_wen.total ?? zheng_wen.hotComments.length) || 0
    return { source: 'wy', comments: this.filterComment(zheng_wen.hotComments), total: zong_shu, page: ye_ma, limit: mei_ye_shu, maxPage: Math.ceil(zong_shu / mei_ye_shu) || 1 }
  },
  filterComment(yuan_shi_lie_biao) {
    if (!Array.isArray(yuan_shi_lie_biao)) return []
    return yuan_shi_lie_biao.filter(Boolean).map(tiao_mu => {
      const yong_hu = tiao_mu.user || {}
      const ping_lun_shu_ju = {
        id: tiao_mu.commentId,
        text: tiao_mu.content ? ti_huan_biao_qing(tiao_mu.content) : '',
        time: tiao_mu.time ? tiao_mu.time : '',
        timeStr: tiao_mu.time ? dateFormat2(tiao_mu.time) : '',
        location: tiao_mu.ipLocation?.location,
        userName: yong_hu.nickname || '',
        avatar: yong_hu.avatarUrl,
        userId: yong_hu.userId,
        likedCount: tiao_mu.likedCount,
        reply: [],
      }

      const hui_fu_yuan = Array.isArray(tiao_mu.beReplied) ? tiao_mu.beReplied[0] : null
      const hui_fu_yong_hu = hui_fu_yuan?.user || {}
      return hui_fu_yuan
        ? {
            id: tiao_mu.commentId,
            rootId: hui_fu_yuan.beRepliedCommentId,
            text: hui_fu_yuan.content ? ti_huan_biao_qing(hui_fu_yuan.content) : '',
            time: tiao_mu.time,
            timeStr: null,
            location: hui_fu_yuan.ipLocation?.location,
            userName: hui_fu_yong_hu.nickname || '',
            avatar: hui_fu_yong_hu.avatarUrl,
            userId: hui_fu_yong_hu.userId,
            likedCount: null,
            reply: [ping_lun_shu_ju],
          }
        : ping_lun_shu_ju
    })
  },
}

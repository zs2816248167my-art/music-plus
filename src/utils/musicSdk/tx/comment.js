import { httpFetch } from '../../request'
import { dateFormat2 } from '../../index'
import getMusicInfo from './musicInfo'

const biao_qing_ying_she = {
  e400846: '😘',
  e400874: '😴',
  e400825: '😃',
  e400847: '😙',
  e400835: '😍',
  e400873: '😳',
  e400836: '😎',
  e400867: '😭',
  e400832: '😊',
  e400837: '😏',
  e400875: '😫',
  e400831: '😉',
  e400855: '😡',
  e400823: '😄',
  e400862: '😨',
  e400844: '😖',
  e400841: '😓',
  e400830: '😈',
  e400828: '😆',
  e400833: '😋',
  e400822: '😀',
  e400843: '😕',
  e400829: '😇',
  e400824: '😂',
  e400834: '😌',
  e400877: '😷',
  e400132: '🍉',
  e400181: '🍺',
  e401067: '☕️',
  e400186: '🥧',
  e400343: '🐷',
  e400116: '🌹',
  e400126: '🍃',
  e400613: '💋',
  e401236: '❤️',
  e400622: '💔',
  e400637: '💣',
  e400643: '💩',
  e400773: '🔪',
  e400102: '🌛',
  e401328: '🌞',
  e400420: '👏',
  e400914: '🙌',
  e400408: '👍',
  e400414: '👎',
  e401121: '✋',
  e400396: '👋',
  e400384: '👉',
  e401115: '✊',
  e400402: '👌',
  e400905: '🙈',
  e400906: '🙉',
  e400907: '🙊',
  e400562: '👻',
  e400932: '🙏',
  e400644: '💪',
  e400611: '💉',
  e400185: '🎁',
  e400655: '💰',
  e400325: '🐥',
  e400612: '💊',
  e400198: '🎉',
  e401685: '⚡️',
  e400631: '💝',
  e400768: '🔥',
  e400432: '👑',
}

const ge_qu_biao_shi_huan_cun = new Map()
const qing_qiu_huan_cun = new Map()
const shi_chun_shu_zi = zhi => zhi != null && /^\d+$/.test(String(zhi).trim())

const ji_suan_fen_ye_xin_xi = (yuan_shi_zong_shu, tiao_shu, ye_ma, mei_ye_shu) => {
  const zong_shu = Number(yuan_shi_zong_shu)
  if (Number.isFinite(zong_shu) && zong_shu > 0) return { total: zong_shu, maxPage: Math.max(1, Math.ceil(zong_shu / mei_ye_shu)) }
  if (!tiao_shu) return { total: 0, maxPage: 1 }
  return { total: null, maxPage: tiao_shu >= mei_ye_shu ? ye_ma + 1 : ye_ma }
}

export default {
  _requestObj: null,
  _requestObj2: null,
  async getSongId({ songId: ge_qu_biao_shi_3, songmid: bian_liang_songmid }) {
    if (shi_chun_shu_zi(ge_qu_biao_shi_3)) return Number.isSafeInteger(Number(ge_qu_biao_shi_3)) ? (typeof ge_qu_biao_shi_3 === 'number' ? ge_qu_biao_shi_3 : String(ge_qu_biao_shi_3).trim()) : String(ge_qu_biao_shi_3).trim()
    const cha_xun_mid = bian_liang_songmid || ge_qu_biao_shi_3
    if (!cha_xun_mid) throw new Error('QQ音乐歌曲资料暂不可用')
    if (ge_qu_biao_shi_huan_cun.has(cha_xun_mid)) return ge_qu_biao_shi_huan_cun.get(cha_xun_mid)
    if (qing_qiu_huan_cun.has(cha_xun_mid)) return (await qing_qiu_huan_cun.get(cha_xun_mid)).songId
    const ren_wu = getMusicInfo(cha_xun_mid)
    qing_qiu_huan_cun.set(cha_xun_mid, ren_wu)
    try {
      const xin_xi = await ren_wu
      if (!xin_xi?.songId) throw new Error('QQ音乐歌曲资料暂不可用')
      ge_qu_biao_shi_huan_cun.set(cha_xun_mid, xin_xi.songId)
      return xin_xi.songId
    } finally { qing_qiu_huan_cun.delete(cha_xun_mid) }
  },
  async getComment(ge_qu_xin_xi, ye_ma = 1, mei_ye_shu = 20) {
    if (this._requestObj) this._requestObj.cancelHttp()
    const ge_qu_biao_shi_2 = await this.getSongId(ge_qu_xin_xi)

    const qing_qiu = httpFetch('https://c.y.qq.com/base/fcgi-bin/fcg_global_comment_h5.fcg', {
      method: 'POST',
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; MSIE 9.0; Windows NT 6.1; WOW64; Trident/5.0)',
      },
      form: {
        uin: '0',
        format: 'json',
        cid: '205360772',
        reqtype: '2',
        biztype: '1',
        topid: ge_qu_biao_shi_2,
        cmd: '8',
        needmusiccrit: '1',
        pagenum: ye_ma - 1,
        pagesize: mei_ye_shu,
      },
    })
    this._requestObj = qing_qiu
    const { body: zheng_wen_2, statusCode: zhuang_tai_dai_ma_2 } = await qing_qiu.promise
    if (zhuang_tai_dai_ma_2 != 200 || zheng_wen_2.code !== 0) throw new Error('获取评论失败')
    const ping_lun_kuai = zheng_wen_2.comment || {}
    const ping_lun_lie_biao = this.filterNewComment(ping_lun_kuai.commentlist)
    return {
      source: 'tx',
      comments: ping_lun_lie_biao,
      ...ji_suan_fen_ye_xin_xi(ping_lun_kuai.commenttotal, ping_lun_lie_biao.length, ye_ma, mei_ye_shu),
      page: ye_ma,
      limit: mei_ye_shu,
    }
  },
  async getHotComment(ge_qu_xin_xi, ye_ma = 1, mei_ye_shu = 20) {
    if (this._requestObj2) this._requestObj2.cancelHttp()
    const ge_qu_biao_shi = await this.getSongId(ge_qu_xin_xi)

    const qing_qiu = httpFetch('https://u.y.qq.com/cgi-bin/musicu.fcg', {
      method: 'POST',
      body: {
        comm: {
          cv: 4747474,
          ct: 24,
          format: 'json',
          inCharset: 'utf-8',
          outCharset: 'utf-8',
          notice: 0,
          platform: 'yqq.json',
          needNewCode: 1,
          uin: 0,
        },
        req: {
          module: 'music.globalComment.CommentRead',
          method: 'GetHotCommentList',
          param: {
            BizType: 1,
            BizId: String(ge_qu_biao_shi),
            LastCommentSeqNo: '',
            PageSize: mei_ye_shu,
            PageNum: ye_ma - 1,
            HotType: 1,
            WithAirborne: 0,
            PicEnable: 1,
          },
        },
      },
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/113.0.0.0 Safari/537.36 Edg/113.0.0.0',
        referer: 'https://y.qq.com/',
        origin: 'https://y.qq.com',
      },
    })
    this._requestObj2 = qing_qiu
    const { body: zheng_wen, statusCode: zhuang_tai_dai_ma } = await qing_qiu.promise
    if (zhuang_tai_dai_ma != 200 || zheng_wen.code !== 0 || zheng_wen.req?.code !== 0) throw new Error('获取热门评论失败')
    const ping_lun_kuai = zheng_wen.req?.data?.CommentList || {}
    const ping_lun_lie_biao = this.filterHotComment(ping_lun_kuai.Comments)
    return {
      source: 'tx',
      comments: ping_lun_lie_biao,
      ...ji_suan_fen_ye_xin_xi(ping_lun_kuai.Total, ping_lun_lie_biao.length, ye_ma, mei_ye_shu),
      page: ye_ma,
      limit: mei_ye_shu,
    }
  },
  filterNewComment(yuan_shi_lie_biao) {
    if (!Array.isArray(yuan_shi_lie_biao)) return []
    return yuan_shi_lie_biao.filter(Boolean).map(tiao_mu => {
      const shi_jian = this.formatTime(tiao_mu.time)
      const shi_jian_wen_ben = shi_jian ? dateFormat2(shi_jian) : null
      const zhong_jian_lie_biao = Array.isArray(tiao_mu.middlecommentcontent) ? [...tiao_mu.middlecommentcontent] : null
      let tou_xiang = tiao_mu.avatarurl
      let dian_zan_shu = tiao_mu.praisenum
      if (zhong_jian_lie_biao && zhong_jian_lie_biao.length) {
        const shou_xiang = { ...zhong_jian_lie_biao[0], avatarurl: tou_xiang, praisenum: dian_zan_shu }
        zhong_jian_lie_biao[0] = shou_xiang
        tou_xiang = null
        dian_zan_shu = null
        zhong_jian_lie_biao.reverse()
      }
      return {
        id: `${tiao_mu.rootcommentid}_${tiao_mu.commentid}`,
        rootId: tiao_mu.rootcommentid,
        text: tiao_mu.rootcommentcontent ? this.replaceEmoji(tiao_mu.rootcommentcontent).replace(/\\n/g, '\n') : '',
        time: tiao_mu.rootcommentid == tiao_mu.commentid ? shi_jian : null,
        timeStr: tiao_mu.rootcommentid == tiao_mu.commentid ? shi_jian_wen_ben : null,
        userName: tiao_mu.rootcommentnick ? tiao_mu.rootcommentnick.substring(1) : '',
        avatar: tou_xiang,
        userId: tiao_mu.encrypt_rootcommentuin,
        likedCount: dian_zan_shu,
        reply: zhong_jian_lie_biao
          ? zhong_jian_lie_biao.map(zi_xiang => ({
            id: `sub_${tiao_mu.rootcommentid}_${zi_xiang.subcommentid}`,
            text: this.replaceEmoji(zi_xiang.subcommentcontent || '').replace(/\\n/g, '\n'),
            time: zi_xiang.subcommentid == tiao_mu.commentid ? shi_jian : null,
            timeStr: zi_xiang.subcommentid == tiao_mu.commentid ? shi_jian_wen_ben : null,
            userName: zi_xiang.replynick ? zi_xiang.replynick.substring(1) : '',
            avatar: zi_xiang.avatarurl,
            userId: zi_xiang.encrypt_replyuin,
            likedCount: zi_xiang.praisenum,
          }))
          : [],
      }
    })
  },
  filterHotComment(yuan_shi_lie_biao) {
    if (!Array.isArray(yuan_shi_lie_biao)) return []
    return yuan_shi_lie_biao.filter(Boolean).map(tiao_mu => ({
      id: `${tiao_mu.SeqNo}_${tiao_mu.CmId}`,
      rootId: tiao_mu.SeqNo,
      text: tiao_mu.Content ? this.replaceEmoji(tiao_mu.Content).replace(/\\n/g, '\n') : '',
      time: tiao_mu.PubTime ? this.formatTime(tiao_mu.PubTime) : null,
      timeStr: tiao_mu.PubTime ? dateFormat2(this.formatTime(tiao_mu.PubTime)) : null,
      userName: tiao_mu.Nick ?? '',
      images: tiao_mu.Pic ? [tiao_mu.Pic] : [],
      avatar: tiao_mu.Avatar,
      location: tiao_mu.Location ? tiao_mu.Location : '',
      userId: tiao_mu.EncryptUin,
      likedCount: tiao_mu.PraiseNum,
      reply: Array.isArray(tiao_mu.SubComments)
        ? tiao_mu.SubComments.map(zi_xiang => ({
          id: `sub_${zi_xiang.SeqNo}_${zi_xiang.CmId}`,
          text: this.replaceEmoji(zi_xiang.Content || '').replace(/\\n/g, '\n'),
          time: zi_xiang.PubTime ? this.formatTime(zi_xiang.PubTime) : null,
          timeStr: zi_xiang.PubTime ? dateFormat2(this.formatTime(zi_xiang.PubTime)) : null,
          userName: zi_xiang.Nick ?? '',
          avatar: zi_xiang.Avatar,
          images: zi_xiang.Pic ? [zi_xiang.Pic] : [],
          userId: zi_xiang.EncryptUin,
          likedCount: zi_xiang.PraiseNum,
        }))
        : [],
    }))
  },
  replaceEmoji(wen_ben) {
    const zheng_ze = /^\[em\](e\d+)\[\/em\]$/
    let pi_pei_zu = String(wen_ben ?? '').match(/\[em\]e\d+\[\/em\]/g)
    if (!pi_pei_zu) return String(wen_ben ?? '')
    pi_pei_zu = Array.from(new Set(pi_pei_zu))
    let jie_guo = String(wen_ben ?? '')
    for (const tiao_mu of pi_pei_zu) {
      const dai_ma = tiao_mu.replace(zheng_ze, '$1')
      jie_guo = jie_guo.replace(new RegExp(tiao_mu.replace('[em]', '\\[em\\]').replace('[/em]', '\\[\\/em\\]'), 'g'), biao_qing_ying_she[dai_ma] || '')
    }
    return jie_guo
  },
  formatTime(shi_jian) {
    return String(shi_jian).length < 10 ? null : parseInt(shi_jian + '000')
  },
}

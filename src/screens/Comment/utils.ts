import { toOldMusicInfo } from '@/utils'
import music from '@/utils/musicSdk'

export interface Comment {
  id: string
  text: string
  images?: string[]
  location?: string
  timeStr?: string
  userName: string
  avatar?: string
  userId?: string
  likedCount?: number
  replyNum?: number
  reply: Comment[]
}
export interface CommentInfo {
  source: LX.OnlineSource
  comments: Comment[]
  total: number
  page: number
  limit: number
  maxPage: number
}

export const getNewComment = async(ge_qu_xin_xi: LX.Music.MusicInfoOnline, ye_ma: number, mei_ye_shu: number, chong_shi_ci_shu = 0): Promise<CommentInfo> => {
  let xiang_ying
  try {
    xiang_ying = await (music[ge_qu_xin_xi.source].comment.getComment(toOldMusicInfo(ge_qu_xin_xi), ye_ma, mei_ye_shu) as Promise<CommentInfo>)
  } catch (cuo_wu: any) {
    console.log(cuo_wu.message)
    if (cuo_wu.message == '取消请求' || ++chong_shi_ci_shu > 2) throw cuo_wu
    xiang_ying = await getNewComment(ge_qu_xin_xi, ye_ma, mei_ye_shu, chong_shi_ci_shu)
  }
  return xiang_ying
}

export const getHotComment = async(ge_qu_xin_xi: LX.Music.MusicInfoOnline, ye_ma: number, mei_ye_shu: number, chong_shi_ci_shu = 0): Promise<CommentInfo> => {
  let xiang_ying
  try {
    xiang_ying = await (music[ge_qu_xin_xi.source].comment.getHotComment(toOldMusicInfo(ge_qu_xin_xi), ye_ma, mei_ye_shu) as Promise<CommentInfo>)
  } catch (cuo_wu: any) {
    console.log(cuo_wu.message)
    if (cuo_wu.message == '取消请求' || ++chong_shi_ci_shu > 2) throw cuo_wu
    xiang_ying = await getHotComment(ge_qu_xin_xi, ye_ma, mei_ye_shu, chong_shi_ci_shu)
  }
  return xiang_ying
}

export const filterList = (lie_biao: Comment[]) => {
  const yi_cun_ji_he = new Set()
  return lie_biao.filter(tiao_mu => {
    const biao_shi_biao_shi = String(tiao_mu.id)
    if (yi_cun_ji_he.has(biao_shi_biao_shi)) return false
    yi_cun_ji_he.add(biao_shi_biao_shi)
    return true
  })
}

export const shai_xuan_ping_lun_lie_biao = (lie_biao: Comment[], guan_jian_ci: string): Comment[] => {
  const sou_suo_ci = guan_jian_ci.trim().toLowerCase()
  if (!sou_suo_ci) return lie_biao
  return lie_biao.filter(tiao_mu => {
    if (String(tiao_mu.text ?? '').toLowerCase().includes(sou_suo_ci)) return true
    if (String(tiao_mu.userName ?? '').toLowerCase().includes(sou_suo_ci)) return true
    if (Array.isArray(tiao_mu.reply) && tiao_mu.reply.some(hui_fu =>
      String(hui_fu.text ?? '').toLowerCase().includes(sou_suo_ci) ||
      String(hui_fu.userName ?? '').toLowerCase().includes(sou_suo_ci),
    )) return true
    return false
  })
}

import { clearPlayedList } from './playedList'
import { SPLIT_CHAR } from '@/config/constant'
import { state } from '@/store/dislikeList'

/**
 * 过滤列表中已播放的歌曲
 */
export const filterMusicList = ({ playedList: yi_bo_fang_lie_biao_2, listId: lie_biao_shi_2, list: lie_biao_2, playerMusicInfo: bo_fang_qi_yin_yue_xin_xi_2, dislikeInfo: bu_xi_huan_xin_xi, isNext: shi_fou_xia_yi_2 }: {
  /**
   * 已播放列表
   */
  playedList: LX.Player.PlayMusicInfo[] | readonly LX.Player.PlayMusicInfo[]
  /**
   * 列表id
   */
  listId: string
  /**
   * 播放列表
   */
  list: Array<LX.Music.MusicInfo | LX.Download.ListItem>
  /**
   * 下载目录
   */
  // savePath: string
  /**
   * 播放器内当前歌曲（`playInfo.playerPlayIndex`指向的歌曲）
   */
  playerMusicInfo?: LX.Music.MusicInfo | LX.Download.ListItem

  /**
   * 不喜欢的歌曲名字列表
   */
  dislikeInfo: Omit<LX.Dislike.DislikeInfo, 'rules'>

  isNext: boolean
}) => {
  let bo_fang_qi_suo_yin_2 = -1

  let ke_yi_bo_fang_lie_biao_2: Array<LX.Music.MusicInfo | LX.Download.ListItem> = []
  const yi_bo_ji_shu = new Map<string, number>()
  for (const bian_liang_pm_xin_xi of yi_bo_fang_lie_biao_2) {
    if (bian_liang_pm_xin_xi.listId != lie_biao_shi_2 || bian_liang_pm_xin_xi.isTempPlay) continue
    const ge_qu_id = bian_liang_pm_xin_xi.musicInfo.id
    yi_bo_ji_shu.set(ge_qu_id, (yi_bo_ji_shu.get(ge_qu_id) ?? 0) + 1)
  }
  const you_bu_xi_huan = (xin_xi: LX.Music.MusicInfo) => {
    const ming_cheng = xin_xi.name?.replaceAll(SPLIT_CHAR.DISLIKE_NAME, SPLIT_CHAR.DISLIKE_NAME_ALIAS).toLocaleLowerCase().trim() ?? ''
    const ge_shou = xin_xi.singer?.replaceAll(SPLIT_CHAR.DISLIKE_NAME, SPLIT_CHAR.DISLIKE_NAME_ALIAS).toLocaleLowerCase().trim() ?? ''

    return bu_xi_huan_xin_xi.musicNames.has(ming_cheng) || bu_xi_huan_xin_xi.singerNames.has(ge_shou) ||
      bu_xi_huan_xin_xi.names.has(`${ming_cheng}${SPLIT_CHAR.DISLIKE_NAME}${ge_shou}`)
  }

  let shi_fou_bu_xi_huan = false
  const yi_shai_xuan_lie_biao_2: Array<LX.Music.MusicInfo | LX.Download.ListItem> = lie_biao_2.filter(wen_ben => {
    // if (!assertApiSupport(s.source)) return false
    if ('progress' in wen_ben) {
      if (!wen_ben.isComplate) return false
    } else if (you_bu_xi_huan(wen_ben)) {
      if (wen_ben.id != bo_fang_qi_yin_yue_xin_xi_2?.id) return false
      shi_fou_bu_xi_huan = true
    }

    ke_yi_bo_fang_lie_biao_2.push(wen_ben)

    const sheng_yu_ci_shu = yi_bo_ji_shu.get(wen_ben.id) ?? 0
    if (sheng_yu_ci_shu > 0) {
      if (sheng_yu_ci_shu === 1) yi_bo_ji_shu.delete(wen_ben.id)
      else yi_bo_ji_shu.set(wen_ben.id, sheng_yu_ci_shu - 1)
      return false
    }
    return true
  })
  if (bo_fang_qi_yin_yue_xin_xi_2) {
    if (shi_fou_bu_xi_huan) {
      if (yi_shai_xuan_lie_biao_2.length <= 1) {
        yi_shai_xuan_lie_biao_2.splice(0, 1)
        if (ke_yi_bo_fang_lie_biao_2.length > 1) {
          let dang_qian_yin_yue_suo_yin_2 = ke_yi_bo_fang_lie_biao_2.findIndex(qu_mu_3 => qu_mu_3.id == bo_fang_qi_yin_yue_xin_xi_2.id)
          if (shi_fou_xia_yi_2) {
            bo_fang_qi_suo_yin_2 = dang_qian_yin_yue_suo_yin_2 - 1
            if (bo_fang_qi_suo_yin_2 < 0 && ke_yi_bo_fang_lie_biao_2.length > 1) bo_fang_qi_suo_yin_2 = ke_yi_bo_fang_lie_biao_2.length - 2
          } else {
            bo_fang_qi_suo_yin_2 = dang_qian_yin_yue_suo_yin_2
            if (ke_yi_bo_fang_lie_biao_2.length <= 1) bo_fang_qi_suo_yin_2 = -1
          }
          ke_yi_bo_fang_lie_biao_2.splice(dang_qian_yin_yue_suo_yin_2, 1)
        } else ke_yi_bo_fang_lie_biao_2.splice(0, 1)
      } else {
        let dang_qian_yin_yue_suo_yin = yi_shai_xuan_lie_biao_2.findIndex(qu_mu_2 => qu_mu_2.id == bo_fang_qi_yin_yue_xin_xi_2.id)
        if (shi_fou_xia_yi_2) {
          bo_fang_qi_suo_yin_2 = dang_qian_yin_yue_suo_yin - 1
          if (bo_fang_qi_suo_yin_2 < 0 && yi_shai_xuan_lie_biao_2.length > 1) bo_fang_qi_suo_yin_2 = yi_shai_xuan_lie_biao_2.length - 2
        } else {
          bo_fang_qi_suo_yin_2 = dang_qian_yin_yue_suo_yin
          if (yi_shai_xuan_lie_biao_2.length <= 1) bo_fang_qi_suo_yin_2 = -1
        }
        yi_shai_xuan_lie_biao_2.splice(dang_qian_yin_yue_suo_yin, 1)
      }
    } else {
      bo_fang_qi_suo_yin_2 = (yi_shai_xuan_lie_biao_2.length ? yi_shai_xuan_lie_biao_2 : ke_yi_bo_fang_lie_biao_2).findIndex(qu_mu => qu_mu.id == bo_fang_qi_yin_yue_xin_xi_2.id)
    }
  }
  return {
    filteredList: yi_shai_xuan_lie_biao_2,
    canPlayList: ke_yi_bo_fang_lie_biao_2,
    playerIndex: bo_fang_qi_suo_yin_2,
  }
}

/**
 * 过滤列表中已播放的歌曲
 */
export const filterList = async({ playedList: yi_bo_fang_lie_biao, listId: lie_biao_shi, list: lie_biao, playerMusicInfo: bo_fang_qi_yin_yue_xin_xi, isNext: shi_fou_xia_yi }: {
  playedList: LX.Player.PlayMusicInfo[] | readonly LX.Player.PlayMusicInfo[]
  listId: string
  list: Array<LX.Music.MusicInfo | LX.Download.ListItem>
  playerMusicInfo?: LX.Music.MusicInfo | LX.Download.ListItem
  isNext: boolean
}) => {
  // if (this.list.listName === null) return
  // console.log(isCheckFile)
  let { filteredList: yi_shai_xuan_lie_biao, canPlayList: ke_yi_bo_fang_lie_biao, playerIndex: bo_fang_qi_suo_yin } = filterMusicList({
    listId: lie_biao_shi,
    list: lie_biao,
    playedList: yi_bo_fang_lie_biao,
    // savePath: global.lx.setting['download.savePath'],
    playerMusicInfo: bo_fang_qi_yin_yue_xin_xi,
    dislikeInfo: { names: state.dislikeInfo.names, musicNames: state.dislikeInfo.musicNames, singerNames: state.dislikeInfo.singerNames },
    isNext: shi_fou_xia_yi,
  })

  if (!yi_shai_xuan_lie_biao.length && yi_bo_fang_lie_biao.length) {
    clearPlayedList()
    return { filteredList: ke_yi_bo_fang_lie_biao, playerIndex: bo_fang_qi_suo_yin }
  }
  return { filteredList: yi_shai_xuan_lie_biao, playerIndex: bo_fang_qi_suo_yin }
}


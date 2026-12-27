import { arrPush, arrUnshift, formatPlayTime2 } from '@/utils'
import state from './state'

type PlayerMusicInfoKeys = keyof LX.Player.MusicInfo
const yin_yue_xin_xi_jian_ming_zu: PlayerMusicInfoKeys[] = Object.keys(state.musicInfo) as PlayerMusicInfoKeys[]

export default {
  updatePlayIndex(bo_fang_suo_yin: number, bo_fang_qi_bo_fang_suo_yin: number) {
    state.playInfo.playIndex = bo_fang_suo_yin
    state.playInfo.playerPlayIndex = bo_fang_qi_bo_fang_suo_yin

    global.state_event.playInfoChanged({ ...state.playInfo })
  },
  setPlayListId(bo_fang_qi_lie_biao_shi: string | null) {
    state.playInfo.playerListId = bo_fang_qi_lie_biao_shi

    global.state_event.playInfoChanged({ ...state.playInfo })
  },
  setPlayMusicInfo(lie_biao_shi_3: string | null, yin_yue_xin_xi_4: LX.Download.ListItem | LX.Music.MusicInfo | null, shi_fou_lin_shi_bo_fang: boolean = false) {
    state.playMusicInfo = { listId: lie_biao_shi_3, musicInfo: yin_yue_xin_xi_4, isTempPlay: shi_fou_lin_shi_bo_fang }

    global.state_event.playMusicInfoChanged(state.playMusicInfo)
  },
  setMusicInfo(nei_bu_yin_yue_xin_xi: Partial<LX.Player.MusicInfo>) {
    for (const jian_ming of yin_yue_xin_xi_jian_ming_zu) {
      const shu_zhi = nei_bu_yin_yue_xin_xi[jian_ming]
      if (shu_zhi !== undefined) {
        // @ts-expect-error
        state.musicInfo[jian_ming] = shu_zhi
      }
    }

    global.state_event.playerMusicInfoChanged({ ...state.musicInfo })
  },
  setIsPlay(shi_fou_bo_fang: boolean) {
    state.isPlay = shi_fou_bo_fang

    global.state_event.playStateChanged(shi_fou_bo_fang)
  },
  setStatusText(zhuang_tai_wen_ben: string) {
    state.statusText = zhuang_tai_wen_ben
    global.state_event.playStateTextChanged(zhuang_tai_wen_ben)
  },
  setNowPlayTime(shi_jian_2: number) {
    state.progress.nowPlayTime = shi_jian_2
    state.progress.nowPlayTimeStr = formatPlayTime2(shi_jian_2)
    state.progress.progress = state.progress.maxPlayTime ? shi_jian_2 / state.progress.maxPlayTime : 0

    global.state_event.playProgressChanged({ ...state.progress })
  },
  setMaxplayTime(shi_jian: number) {
    state.progress.maxPlayTime = shi_jian
    state.progress.maxPlayTimeStr = formatPlayTime2(shi_jian)
    state.progress.progress = shi_jian ? state.progress.nowPlayTime / shi_jian : 0

    global.state_event.playProgressChanged({ ...state.progress })
  },
  setProgress(dang_qian_shi_jian: number, zong_shu_shi_jian: number) {
    state.progress.nowPlayTime = dang_qian_shi_jian
    state.progress.nowPlayTimeStr = formatPlayTime2(dang_qian_shi_jian)
    state.progress.maxPlayTime = zong_shu_shi_jian
    state.progress.maxPlayTimeStr = formatPlayTime2(zong_shu_shi_jian)
    state.progress.progress = zong_shu_shi_jian ? dang_qian_shi_jian / zong_shu_shi_jian : 0

    global.state_event.playProgressChanged({ ...state.progress })
  },
  addPlayedList(xin_xi: LX.Player.PlayMusicInfo) {
    if (state.playedList.some(qu_mu => qu_mu.musicInfo.id == xin_xi.musicInfo.id)) return
    state.playedList.push(xin_xi)

    global.state_event.playPlayedListChanged({ ...state.playedList })
  },
  removePlayedList(suo_yin_2: number) {
    state.playedList.splice(suo_yin_2, 1)

    global.state_event.playPlayedListChanged({ ...state.playedList })
  },
  clearPlayedList() {
    state.playedList = []

    global.state_event.playPlayedListChanged({ ...state.playedList })
  },
  addTempPlayList(lie_biao: LX.Player.TempPlayListItem[]) {
    const ding_bu_lie_biao: Array<{ listId: string | null, musicInfo: LX.Music.MusicInfo | LX.Download.ListItem }> = []
    const di_bu_lie_biao = lie_biao.filter(({ isTop: shi_fou_ding_bu, ...yin_yue_xin_xi_3 }) => {
      if (shi_fou_ding_bu) {
        ding_bu_lie_biao.push(yin_yue_xin_xi_3)
        return false
      }
      return true
    })
    if (ding_bu_lie_biao.length) arrUnshift(state.tempPlayList, ding_bu_lie_biao.map(({ musicInfo: yin_yue_xin_xi_2, listId: lie_biao_shi_2 }) => ({ musicInfo: yin_yue_xin_xi_2, listId: lie_biao_shi_2, isTempPlay: true })))
    if (di_bu_lie_biao.length) arrPush(state.tempPlayList, di_bu_lie_biao.map(({ musicInfo: yin_yue_xin_xi, listId: lie_biao_shi }) => ({ musicInfo: yin_yue_xin_xi, listId: lie_biao_shi, isTempPlay: true })))

    global.state_event.playTempPlayListChanged({ ...state.tempPlayList })
  },
  removeTempPlayList(suo_yin: number) {
    state.tempPlayList.splice(suo_yin, 1)

    global.state_event.playTempPlayListChanged({ ...state.tempPlayList })
  },
  clearTempPlayeList() {
    state.tempPlayList = []

    global.state_event.playTempPlayListChanged({ ...state.tempPlayList })
  },
  setLoadErrorPicUrl(di_zhi: string) {
    state.loadErrorPicUrl = di_zhi
  },
  setLastLyric(ge_ci?: string) {
    state.lastLyric = ge_ci
  },
}

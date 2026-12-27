import playerActions from '@/store/player/action'
import playerState from '@/store/player/state'

import { getListMusicSync } from '@/utils/listManage'
import { setProgress } from '@/core/player/progress'
import { LIST_IDS } from '@/config/constant'


export const setMusicInfo = (yin_yue_xin_xi_4: Partial<LX.Player.MusicInfo>) => {
  playerActions.setMusicInfo(yin_yue_xin_xi_4)
}

export const setLoadErrorPicUrl = (di_zhi: string) => {
  playerActions.setLoadErrorPicUrl(di_zhi)
}

export const setLastLyric = (ge_ci?: string) => {
  playerActions.setLastLyric(ge_ci)
}

export const setPlayListId = (lie_biao_shi_4: string | null) => {
  playerActions.setPlayListId(lie_biao_shi_4)
}


/**
 * 更新播放位置
 * @returns 播放位置
 */
export const updatePlayIndex = () => {
  const suo_yin_xin_xi = getPlayIndex(playerState.playMusicInfo.listId, playerState.playMusicInfo.musicInfo, playerState.playMusicInfo.isTempPlay)
  // console.log('indexInfo', indexInfo)
  playerActions.updatePlayIndex(suo_yin_xin_xi.playIndex, suo_yin_xin_xi.playerPlayIndex)
  return suo_yin_xin_xi
}


export const getPlayIndex = (lie_biao_shi_3: string | null, yin_yue_xin_xi_3: LX.Download.ListItem | LX.Music.MusicInfo | null, shi_fou_lin_shi_bo_fang_2: boolean): {
  playIndex: number
  playerPlayIndex: number
} => {
  const { playInfo: bo_fang_xin_xi } = playerState
  const bo_fang_qi_lie_biao = getListMusicSync(bo_fang_xin_xi.playerListId)

  // if (listIndex < 0) throw new Error('music info not found')
  // playInfo.playIndex = listIndex

  let bo_fang_suo_yin_2 = -1
  let bo_fang_qi_bo_fang_suo_yin_2 = -1
  if (bo_fang_qi_lie_biao.length) {
    bo_fang_qi_bo_fang_suo_yin_2 = Math.min(bo_fang_xin_xi.playerPlayIndex, bo_fang_qi_lie_biao.length - 1)
  }

  const lie_biao = getListMusicSync(lie_biao_shi_3)
  if (lie_biao.length && yin_yue_xin_xi_3) {
    const dang_qian_biao_shi = yin_yue_xin_xi_3.id
    bo_fang_suo_yin_2 = lie_biao.findIndex(qu_mu => qu_mu.id == dang_qian_biao_shi)
    if (!shi_fou_lin_shi_bo_fang_2) {
      if (bo_fang_suo_yin_2 < 0) {
        bo_fang_qi_bo_fang_suo_yin_2 = bo_fang_qi_bo_fang_suo_yin_2 < 1 ? (lie_biao.length - 1) : (bo_fang_qi_bo_fang_suo_yin_2 - 1)
      } else {
        bo_fang_qi_bo_fang_suo_yin_2 = bo_fang_suo_yin_2
      }
    }
  }

  return {
    playIndex: bo_fang_suo_yin_2,
    playerPlayIndex: bo_fang_qi_bo_fang_suo_yin_2,
  }
}

export const resetPlayerMusicInfo = () => {
  setMusicInfo({
    id: null,
    pic: null,
    lrc: null,
    tlrc: null,
    rlrc: null,
    lxlrc: null,
    rawlrc: null,
    name: '',
    singer: '',
    album: '',
  })
}

const ji_he_bo_fang_qi_yin_yue_xin_xi = (yin_yue_xin_xi_2: LX.Music.MusicInfo | LX.Download.ListItem | null) => {
  if (yin_yue_xin_xi_2) {
    setMusicInfo('progress' in yin_yue_xin_xi_2 ? {
      id: yin_yue_xin_xi_2.id,
      pic: yin_yue_xin_xi_2.metadata.musicInfo.meta.picUrl,
      name: yin_yue_xin_xi_2.metadata.musicInfo.name,
      singer: yin_yue_xin_xi_2.metadata.musicInfo.singer,
      album: yin_yue_xin_xi_2.metadata.musicInfo.meta.albumName ?? '',
      lrc: null,
      tlrc: null,
      rlrc: null,
      lxlrc: null,
      rawlrc: null,
    } : {
      id: yin_yue_xin_xi_2.id,
      pic: yin_yue_xin_xi_2.meta.picUrl,
      name: yin_yue_xin_xi_2.name,
      singer: yin_yue_xin_xi_2.singer,
      album: yin_yue_xin_xi_2.meta.albumName ?? '',
      lrc: null,
      tlrc: null,
      rlrc: null,
      lxlrc: null,
      rawlrc: null,
    })
  } else resetPlayerMusicInfo()
}

/**
 * 设置当前播放歌曲的信息
 * @param lie_biao_shi_2 歌曲所属的列表id
 * @param yin_yue_xin_xi 歌曲信息
 * @param shi_fou_lin_shi_bo_fang 是否临时播放
 */
export const setPlayMusicInfo = (lie_biao_shi_2: string | null, yin_yue_xin_xi: LX.Download.ListItem | LX.Music.MusicInfo | null, shi_fou_lin_shi_bo_fang: boolean = false) => {
  playerActions.setPlayMusicInfo(lie_biao_shi_2, yin_yue_xin_xi, shi_fou_lin_shi_bo_fang)
  ji_he_bo_fang_qi_yin_yue_xin_xi(yin_yue_xin_xi)

  setProgress(0, 0)

  if (yin_yue_xin_xi == null) {
    playerActions.updatePlayIndex(-1, -1)
    setPlayListId(null)
  } else {
    const { playIndex: bo_fang_suo_yin, playerPlayIndex: bo_fang_qi_bo_fang_suo_yin } = getPlayIndex(lie_biao_shi_2, yin_yue_xin_xi, shi_fou_lin_shi_bo_fang)

    playerActions.updatePlayIndex(bo_fang_suo_yin, bo_fang_qi_bo_fang_suo_yin)
    global.app_event.musicToggled()
  }
}

export const getList = (lie_biao_shi: string | null): LX.Music.MusicInfo[] | LX.Download.ListItem[] => {
  // return listId == LIST_ID_DOWNLOAD ? downloadList : getListMusicSync(listId)
  return lie_biao_shi == LIST_IDS.DOWNLOAD ? [] : getListMusicSync(lie_biao_shi)
}

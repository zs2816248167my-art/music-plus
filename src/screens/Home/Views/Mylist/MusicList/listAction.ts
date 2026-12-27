import { addListMusics, removeListMusics, updateListMusicPosition, updateListMusics } from '@/core/list'
import { playList, playListById, playNext } from '@/core/player/player'
import { addTempPlayList } from '@/core/player/tempPlayList'
import settingState from '@/store/setting/state'
import { similar, sortInsert, toOldMusicInfo } from '@/utils'
import { confirmDialog, openUrl, shareMusic, toast } from '@/utils/tools'
import { addDislikeInfo, hasDislike } from '@/core/dislikeList'
import playerState from '@/store/player/state'

import type { SelectInfo } from './ListMenu'
import { type Metadata } from '@/components/MetadataEditModal'
import musicSdk from '@/utils/musicSdk'
import { getListMusicSync } from '@/utils/listManage'
import { clearMusicUrlByMusic } from '@/utils/data'

export const handlePlay = (lie_biao_shi_6: SelectInfo['listId'], suo_yin_2: SelectInfo['index']) => {
  void playList(lie_biao_shi_6, suo_yin_2)
}
export const handlePlayLater = (lie_biao_shi_5: SelectInfo['listId'], yin_yue_xin_xi_8: SelectInfo['musicInfo'], xuan_zhong_lie_biao_3: SelectInfo['selectedList'], xiang_ying_qu_xiao_xuan_ze_3: () => void) => {
  if (xuan_zhong_lie_biao_3.length) {
    addTempPlayList(xuan_zhong_lie_biao_3.map(wen_ben_5 => ({ listId: lie_biao_shi_5, musicInfo: wen_ben_5 })))
    xiang_ying_qu_xiao_xuan_ze_3()
  } else {
    addTempPlayList([{ listId: lie_biao_shi_5, musicInfo: yin_yue_xin_xi_8 }])
  }
}

export const handleRemove = (lie_biao_shi_4: SelectInfo['listId'], yin_yue_xin_xi_7: SelectInfo['musicInfo'], xuan_zhong_lie_biao_2: SelectInfo['selectedList'], xiang_ying_qu_xiao_xuan_ze_2: () => void) => {
  if (xuan_zhong_lie_biao_2.length) {
    void confirmDialog({
      message: global.i18n.t('list_remove_music_multi_tip', { num: xuan_zhong_lie_biao_2.length }),
      confirmButtonText: global.i18n.t('list_remove_tip_button'),
    }).then(shi_fou_yi_chu => {
      if (!shi_fou_yi_chu) return
      void removeListMusics(lie_biao_shi_4, xuan_zhong_lie_biao_2.map(wen_ben_4 => wen_ben_4.id))
      xiang_ying_qu_xiao_xuan_ze_2()
    })
  } else {
    void removeListMusics(lie_biao_shi_4, [yin_yue_xin_xi_7.id])
  }
}

export const handleUpdateMusicPosition = (wei_zhi: number, lie_biao_shi_3: SelectInfo['listId'], yin_yue_xin_xi_6: SelectInfo['musicInfo'], xuan_zhong_lie_biao: SelectInfo['selectedList'], xiang_ying_qu_xiao_xuan_ze: () => void) => {
  if (xuan_zhong_lie_biao.length) {
    void updateListMusicPosition(lie_biao_shi_3, wei_zhi, xuan_zhong_lie_biao.map(wen_ben_3 => wen_ben_3.id))
    xiang_ying_qu_xiao_xuan_ze()
  } else {
    // console.log(listId, position, [musicInfo.id])
    void updateListMusicPosition(lie_biao_shi_3, wei_zhi, [yin_yue_xin_xi_6.id])
  }
}

export const handleUpdateMusicInfo = (lie_biao_shi_2: SelectInfo['listId'], yin_yue_xin_xi_5: LX.Music.MusicInfoLocal, xin_xi: Metadata) => {
  void updateListMusics([
    {
      id: lie_biao_shi_2,
      musicInfo: {
        ...yin_yue_xin_xi_5,
        name: xin_xi.name,
        singer: xin_xi.singer,
        meta: {
          ...yin_yue_xin_xi_5.meta,
          albumName: xin_xi.albumName,
        },
      },
    },
  ])
}


export const handleShare = (yin_yue_xin_xi_4: SelectInfo['musicInfo']) => {
  shareMusic(settingState.setting['common.shareType'], settingState.setting['download.fileName'], yin_yue_xin_xi_4)
}


export const searchListMusic = (lie_biao_2: LX.Music.MusicInfo[], wen_ben_2: string) => {
  const wan_zheng_bian_liang_math_ming_cheng_jie_guo_zu = new Set<LX.Music.MusicInfo>()
  const wan_zheng_bian_liang_math_ge_shou_jie_guo_zu = new Set<LX.Music.MusicInfo>()
  const wan_zheng_bian_liang_math_zhuan_ji_jie_guo_zu = new Set<LX.Music.MusicInfo>()
  const wen_ben_bian_liang_lower = wen_ben_2.toLowerCase()
  for (const qu_mu_xin_xi_3 of lie_biao_2) {
    if (qu_mu_xin_xi_3.name?.toLowerCase().includes(wen_ben_bian_liang_lower)) {
      wan_zheng_bian_liang_math_ming_cheng_jie_guo_zu.add(qu_mu_xin_xi_3)
    } else if (qu_mu_xin_xi_3.singer?.toLowerCase().includes(wen_ben_bian_liang_lower)) {
      wan_zheng_bian_liang_math_ge_shou_jie_guo_zu.add(qu_mu_xin_xi_3)
    } else if (qu_mu_xin_xi_3.meta.albumName?.toLowerCase().includes(wen_ben_bian_liang_lower)) {
      wan_zheng_bian_liang_math_zhuan_ji_jie_guo_zu.add(qu_mu_xin_xi_3)
    }
  }
  let jie_guo: LX.Music.MusicInfo[] = []
  let zheng_ze = new RegExp(wen_ben_2.split('').map(wen_ben => wen_ben.replace(/[.*+?^${}()|[\]\\]/, '\\$&')).join('.*') + '.*', 'i')
  for (const qu_mu_xin_xi_2 of lie_biao_2) {
    if (wan_zheng_bian_liang_math_ming_cheng_jie_guo_zu.has(qu_mu_xin_xi_2) || wan_zheng_bian_liang_math_ge_shou_jie_guo_zu.has(qu_mu_xin_xi_2) || wan_zheng_bian_liang_math_zhuan_ji_jie_guo_zu.has(qu_mu_xin_xi_2)) continue

    const zi_fu_chuan = `${qu_mu_xin_xi_2.name}${qu_mu_xin_xi_2.singer}${qu_mu_xin_xi_2.meta.albumName ? qu_mu_xin_xi_2.meta.albumName : ''}`
    if (zheng_ze.test(zi_fu_chuan)) jie_guo.push(qu_mu_xin_xi_2)
  }

  const yi_pai_xu_lie_biao: Array<{ num: number, data: LX.Music.MusicInfo }> = []

  for (const qu_mu_xin_xi of jie_guo) {
    sortInsert(yi_pai_xu_lie_biao, {
      num: similar(wen_ben_2, `${qu_mu_xin_xi.name}${qu_mu_xin_xi.singer}${qu_mu_xin_xi.meta.albumName ? qu_mu_xin_xi.meta.albumName : ''}`),
      data: qu_mu_xin_xi,
    })
  }
  return [
    ...wan_zheng_bian_liang_math_ming_cheng_jie_guo_zu.values(),
    ...wan_zheng_bian_liang_math_ge_shou_jie_guo_zu.values(),
    ...wan_zheng_bian_liang_math_zhuan_ji_jie_guo_zu.values(),
    ...yi_pai_xu_lie_biao.map(tiao_mu => tiao_mu.data).reverse(),
  ]
}

export const handleShowMusicSourceDetail = async(bian_liang_minfo: SelectInfo['musicInfo']) => {
  const di_zhi = musicSdk[bian_liang_minfo.source as LX.OnlineSource]?.getMusicDetailPageUrl(toOldMusicInfo(bian_liang_minfo))
  if (!di_zhi) return
  void openUrl(di_zhi)
}

export const clearMusicUrl = async(yin_yue_xin_xi_3: SelectInfo['musicInfo']) => {
  try {
    await clearMusicUrlByMusic(yin_yue_xin_xi_3)
  } catch (cuo_wu) {
    toast(global.i18n.t('list_remove_cache_fail_tip', { msg: (cuo_wu as Error).message }))
    return
  }
  toast(global.i18n.t('list_remove_cache_success_tip'))
}


export const handleDislikeMusic = async(yin_yue_xin_xi_2: SelectInfo['musicInfo']) => {
  const que_ren = await confirmDialog({
    message: yin_yue_xin_xi_2.singer ? global.i18n.t('lists_dislike_music_singer_tip', { name: yin_yue_xin_xi_2.name, singer: yin_yue_xin_xi_2.singer }) : global.i18n.t('lists_dislike_music_tip', { name: yin_yue_xin_xi_2.name }),
    cancelButtonText: global.i18n.t('cancel_button_text_2'),
    confirmButtonText: global.i18n.t('confirm_button_text'),
    bgClose: false,
  })
  if (!que_ren) return
  await addDislikeInfo([{ name: yin_yue_xin_xi_2.name, singer: yin_yue_xin_xi_2.singer }])
  toast(global.i18n.t('lists_dislike_music_add_tip'))
  if (hasDislike(playerState.playMusicInfo.musicInfo)) {
    void playNext(true)
  }
}

export const handleToggleSource = async(lie_biao_shi: string, yin_yue_xin_xi: LX.Music.MusicInfo, qie_huan_yin_yue_xin_xi: LX.Music.MusicInfoOnline) => {
  const lie_biao = getListMusicSync(lie_biao_shi)
  const jiu_biao_shi = yin_yue_xin_xi.id
  let jiu_suo_yin = lie_biao.findIndex(qu_mu_2 => qu_mu_2.id == jiu_biao_shi)
  if (jiu_suo_yin < 0) {
    void addListMusics(lie_biao_shi, [qie_huan_yin_yue_xin_xi], settingState.setting['list.addMusicLocationType'])
    return true
  }
  const biao_shi = qie_huan_yin_yue_xin_xi.id
  const suo_yin = lie_biao.findIndex(qu_mu => qu_mu.id == biao_shi)
  const yi_chu_biao_shi_zu = [jiu_biao_shi]
  if (suo_yin > -1) {
    if (!await confirmDialog({
      message: global.i18n.t('music_toggle__duplicate_tip'),
      cancelButtonText: global.i18n.t('dialog_cancel'),
      confirmButtonText: global.i18n.t('dialog_confirm'),
    })) return false
    yi_chu_biao_shi_zu.push(biao_shi)
  }
  void removeListMusics(lie_biao_shi, yi_chu_biao_shi_zu).then(async() => {
    await addListMusics(lie_biao_shi, [qie_huan_yin_yue_xin_xi], 'bottom')
    if (suo_yin != -1 && suo_yin < jiu_suo_yin) jiu_suo_yin--
    await updateListMusicPosition(lie_biao_shi, jiu_suo_yin, [biao_shi])
    if (playerState.playMusicInfo.listId == lie_biao_shi && playerState.playMusicInfo.musicInfo?.id == jiu_biao_shi) {
      void playListById(lie_biao_shi, qie_huan_yin_yue_xin_xi.id)
    }
  })
  return true
}

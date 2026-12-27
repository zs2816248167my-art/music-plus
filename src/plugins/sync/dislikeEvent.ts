import { state } from '@/store/dislikeList'

export const getLocalDislikeData = async(): Promise<LX.Dislike.DislikeRules> => {
  return state.dislikeInfo.rules
}

export const setLocalDislikeData = async(lie_biao_shu_ju_2: LX.Dislike.DislikeRules) => {
  await global.dislike_event.dislike_data_overwrite(lie_biao_shu_ju_2, true)
}

export const registerDislikeActionEvent = (fa_song_bu_xi_huan_dong_zuo: (action: LX.Sync.Dislike.ActionList) => (void | Promise<void>)) => {
  const bu_xi_huan_yin_yue_tian_jia = async(lie_biao_shu_ju: LX.Dislike.DislikeMusicInfo[], shi_fou_yuan_cheng_3: boolean = false) => {
    if (shi_fou_yuan_cheng_3) return
    await fa_song_bu_xi_huan_dong_zuo({ action: 'dislike_music_add', data: lie_biao_shu_ju })
  }
  const bu_xi_huan_shu_ju_bian_liang_overwrite = async(lie_biao_xin_xi_zu: LX.Dislike.DislikeRules, shi_fou_yuan_cheng_2: boolean = false) => {
    if (shi_fou_yuan_cheng_2) return
    await fa_song_bu_xi_huan_dong_zuo({ action: 'dislike_data_overwrite', data: lie_biao_xin_xi_zu })
  }
  const bu_xi_huan_yin_yue_qing_kong = async(shi_fou_yuan_cheng: boolean = false) => {
    if (shi_fou_yuan_cheng) return
    await fa_song_bu_xi_huan_dong_zuo({ action: 'dislike_music_clear' })
  }

  global.dislike_event.on('dislike_music_add', bu_xi_huan_yin_yue_tian_jia)
  global.dislike_event.on('dislike_data_overwrite', bu_xi_huan_shu_ju_bian_liang_overwrite)
  global.dislike_event.on('dislike_music_clear', bu_xi_huan_yin_yue_qing_kong)
  return () => {
    global.dislike_event.off('dislike_music_add', bu_xi_huan_yin_yue_tian_jia)
    global.dislike_event.off('dislike_data_overwrite', bu_xi_huan_shu_ju_bian_liang_overwrite)
    global.dislike_event.off('dislike_music_clear', bu_xi_huan_yin_yue_qing_kong)
  }
}

export const handleRemoteDislikeAction = async(shi_jian: LX.Sync.Dislike.ActionList) => {
  // console.log('handleRemoteDislikeAction', event)

  switch (shi_jian.action) {
    case 'dislike_music_add':
      await global.dislike_event.dislike_music_add(shi_jian.data, true)
      break
    case 'dislike_data_overwrite':
      await global.dislike_event.dislike_data_overwrite(shi_jian.data, true)
      break
    case 'dislike_music_clear':
      await global.dislike_event.dislike_music_clear(true)
      break
    default:
      throw new Error('unknown dislike sync action')
  }
}

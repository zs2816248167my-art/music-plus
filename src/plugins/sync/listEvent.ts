import { LIST_IDS } from '@/config/constant'
import { getListMusics } from '@/core/list'
import { userLists } from '@/utils/listManage'

// 构建列表信息对象，用于统一字段位置顺序
export const buildUserListInfoFull = ({ id: biao_shi_2, name: ming_cheng, source: lai_yuan, sourceListId: lai_yuan_lie_biao_shi, list: lie_biao, locationUpdateTime: wei_zhi_geng_xin_shi_jian }: LX.List.UserListInfoFull) => {
  return {
    id: biao_shi_2,
    name: ming_cheng,
    source: lai_yuan,
    sourceListId: lai_yuan_lie_biao_shi,
    locationUpdateTime: wei_zhi_geng_xin_shi_jian,
    list: lie_biao,
  }
}

export const getLocalListData = async(): Promise<LX.Sync.List.ListData> => {
  return Promise.all([
    getListMusics(LIST_IDS.DEFAULT),
    getListMusics(LIST_IDS.LOVE),
    // eslint-disable-next-line @typescript-eslint/promise-function-async
    ...userLists.map(chang_du_2 => getListMusics(chang_du_2.id)),
  ]).then(([mo_ren_lie_biao, xi_huan_lie_biao, ...yong_hu_lie_biao]) => {
    return {
      defaultList: mo_ren_lie_biao,
      loveList: xi_huan_lie_biao,
      userList: userLists.map((chang_du, suo_yin) => buildUserListInfoFull({ ...chang_du, list: yong_hu_lie_biao[suo_yin] })),
    }
  })
}

export const setLocalListData = async(lie_biao_shu_ju_2: LX.Sync.List.ListData) => {
  await global.list_event.list_data_overwrite(lie_biao_shu_ju_2, true)
}


export const registerListActionEvent = (fa_song_lie_biao_dong_zuo: (action: LX.Sync.List.ActionList) => (void | Promise<void>)) => {
  const lie_biao_shu_ju_bian_liang_overwrite = async(lie_biao_shu_ju: MakeOptional<LX.List.ListDataFull, 'tempList'>, shi_fou_yuan_cheng_12: boolean = false) => {
    if (shi_fou_yuan_cheng_12) return
    await fa_song_lie_biao_dong_zuo({ action: 'list_data_overwrite', data: lie_biao_shu_ju })
  }
  const lie_biao_chuang_jian = async(wei_zhi_3: number, lie_biao_xin_xi_zu: LX.List.UserListInfo[], shi_fou_yuan_cheng_11: boolean = false) => {
    if (shi_fou_yuan_cheng_11) return
    await fa_song_lie_biao_dong_zuo({ action: 'list_create', data: { position: wei_zhi_3, listInfos: lie_biao_xin_xi_zu } })
  }
  const lie_biao_yi_chu = async(biao_shi_zu_5: string[], shi_fou_yuan_cheng_10: boolean = false) => {
    if (shi_fou_yuan_cheng_10) return
    await fa_song_lie_biao_dong_zuo({ action: 'list_remove', data: biao_shi_zu_5 })
  }
  const lie_biao_geng_xin = async(lie_biao_zu: LX.List.UserListInfo[], shi_fou_yuan_cheng_9: boolean = false) => {
    if (shi_fou_yuan_cheng_9) return
    await fa_song_lie_biao_dong_zuo({ action: 'list_update', data: lie_biao_zu })
  }
  const lie_biao_geng_xin_wei_zhi = async(wei_zhi_2: number, biao_shi_zu_4: string[], shi_fou_yuan_cheng_8: boolean = false) => {
    if (shi_fou_yuan_cheng_8) return
    await fa_song_lie_biao_dong_zuo({ action: 'list_update_position', data: { position: wei_zhi_2, ids: biao_shi_zu_4 } })
  }
  const lie_biao_yin_yue_bian_liang_overwrite = async(lie_biao_shi_3: string, yin_yue_xin_xi_zu_4: LX.Music.MusicInfo[], shi_fou_yuan_cheng_7: boolean = false) => {
    if (shi_fou_yuan_cheng_7 || lie_biao_shi_3 == LIST_IDS.TEMP) return
    await fa_song_lie_biao_dong_zuo({ action: 'list_music_overwrite', data: { listId: lie_biao_shi_3, musicInfos: yin_yue_xin_xi_zu_4 } })
  }
  const lie_biao_yin_yue_tian_jia = async(biao_shi: string, yin_yue_xin_xi_zu_3: LX.Music.MusicInfo[], tian_jia_yin_yue_wei_zhi_lei_xing_2: LX.AddMusicLocationType, shi_fou_yuan_cheng_6: boolean = false) => {
    if (shi_fou_yuan_cheng_6) return
    await fa_song_lie_biao_dong_zuo({ action: 'list_music_add', data: { id: biao_shi, musicInfos: yin_yue_xin_xi_zu_3, addMusicLocationType: tian_jia_yin_yue_wei_zhi_lei_xing_2 } })
  }
  const lie_biao_yin_yue_yi_dong = async(lai_zi_biao_shi: string, mu_biao_shi: string, yin_yue_xin_xi_zu_2: LX.Music.MusicInfo[], tian_jia_yin_yue_wei_zhi_lei_xing: LX.AddMusicLocationType, shi_fou_yuan_cheng_5: boolean = false) => {
    if (shi_fou_yuan_cheng_5) return
    await fa_song_lie_biao_dong_zuo({ action: 'list_music_move', data: { fromId: lai_zi_biao_shi, toId: mu_biao_shi, musicInfos: yin_yue_xin_xi_zu_2, addMusicLocationType: tian_jia_yin_yue_wei_zhi_lei_xing } })
  }
  const lie_biao_yin_yue_yi_chu = async(lie_biao_shi_2: string, biao_shi_zu_3: string[], shi_fou_yuan_cheng_4: boolean = false) => {
    if (shi_fou_yuan_cheng_4 || lie_biao_shi_2 == LIST_IDS.TEMP) return
    await fa_song_lie_biao_dong_zuo({ action: 'list_music_remove', data: { listId: lie_biao_shi_2, ids: biao_shi_zu_3 } })
  }
  const lie_biao_yin_yue_geng_xin = async(yin_yue_xin_xi_zu: LX.List.ListActionMusicUpdate, shi_fou_yuan_cheng_3: boolean = false) => {
    yin_yue_xin_xi_zu = yin_yue_xin_xi_zu.filter(tiao_mu => tiao_mu.id != LIST_IDS.TEMP)
    if (shi_fou_yuan_cheng_3 || !yin_yue_xin_xi_zu.length) return
    await fa_song_lie_biao_dong_zuo({ action: 'list_music_update', data: yin_yue_xin_xi_zu })
  }
  const lie_biao_yin_yue_qing_kong = async(biao_shi_zu_2: string[], shi_fou_yuan_cheng_2: boolean = false) => {
    if (shi_fou_yuan_cheng_2) return
    await fa_song_lie_biao_dong_zuo({ action: 'list_music_clear', data: biao_shi_zu_2 })
  }
  const lie_biao_yin_yue_geng_xin_wei_zhi = async(lie_biao_shi: string, wei_zhi: number, biao_shi_zu: string[], shi_fou_yuan_cheng: boolean = false) => {
    if (shi_fou_yuan_cheng || lie_biao_shi == LIST_IDS.TEMP) return
    await fa_song_lie_biao_dong_zuo({ action: 'list_music_update_position', data: { listId: lie_biao_shi, position: wei_zhi, ids: biao_shi_zu } })
  }
  global.list_event.on('list_data_overwrite', lie_biao_shu_ju_bian_liang_overwrite)
  global.list_event.on('list_create', lie_biao_chuang_jian)
  global.list_event.on('list_remove', lie_biao_yi_chu)
  global.list_event.on('list_update', lie_biao_geng_xin)
  global.list_event.on('list_update_position', lie_biao_geng_xin_wei_zhi)
  global.list_event.on('list_music_overwrite', lie_biao_yin_yue_bian_liang_overwrite)
  global.list_event.on('list_music_add', lie_biao_yin_yue_tian_jia)
  global.list_event.on('list_music_move', lie_biao_yin_yue_yi_dong)
  global.list_event.on('list_music_remove', lie_biao_yin_yue_yi_chu)
  global.list_event.on('list_music_update', lie_biao_yin_yue_geng_xin)
  global.list_event.on('list_music_clear', lie_biao_yin_yue_qing_kong)
  global.list_event.on('list_music_update_position', lie_biao_yin_yue_geng_xin_wei_zhi)
  return () => {
    global.list_event.off('list_data_overwrite', lie_biao_shu_ju_bian_liang_overwrite)
    global.list_event.off('list_create', lie_biao_chuang_jian)
    global.list_event.off('list_remove', lie_biao_yi_chu)
    global.list_event.off('list_update', lie_biao_geng_xin)
    global.list_event.off('list_update_position', lie_biao_geng_xin_wei_zhi)
    global.list_event.off('list_music_overwrite', lie_biao_yin_yue_bian_liang_overwrite)
    global.list_event.off('list_music_add', lie_biao_yin_yue_tian_jia)
    global.list_event.off('list_music_move', lie_biao_yin_yue_yi_dong)
    global.list_event.off('list_music_remove', lie_biao_yin_yue_yi_chu)
    global.list_event.off('list_music_update', lie_biao_yin_yue_geng_xin)
    global.list_event.off('list_music_clear', lie_biao_yin_yue_qing_kong)
    global.list_event.off('list_music_update_position', lie_biao_yin_yue_geng_xin_wei_zhi)
  }
}

export const handleRemoteListAction = async({ action: dong_zuo, data: shu_ju }: LX.Sync.List.ActionList) => {
  // console.log('handleRemoteListAction', action)

  switch (dong_zuo) {
    case 'list_data_overwrite':
      await global.list_event.list_data_overwrite(shu_ju, true)
      break
    case 'list_create':
      await global.list_event.list_create(shu_ju.position, shu_ju.listInfos, true)
      break
    case 'list_remove':
      await global.list_event.list_remove(shu_ju, true)
      break
    case 'list_update':
      await global.list_event.list_update(shu_ju, true)
      break
    case 'list_update_position':
      await global.list_event.list_update_position(shu_ju.position, shu_ju.ids, true)
      break
    case 'list_music_add':
      await global.list_event.list_music_add(shu_ju.id, shu_ju.musicInfos, shu_ju.addMusicLocationType, true)
      break
    case 'list_music_move':
      await global.list_event.list_music_move(shu_ju.fromId, shu_ju.toId, shu_ju.musicInfos, shu_ju.addMusicLocationType, true)
      break
    case 'list_music_remove':
      await global.list_event.list_music_remove(shu_ju.listId, shu_ju.ids, true)
      break
    case 'list_music_update':
      await global.list_event.list_music_update(shu_ju, true)
      break
    case 'list_music_update_position':
      await global.list_event.list_music_update_position(shu_ju.listId, shu_ju.position, shu_ju.ids, true)
      break
    case 'list_music_overwrite':
      await global.list_event.list_music_overwrite(shu_ju.listId, shu_ju.musicInfos, true)
      break
    case 'list_music_clear':
      await global.list_event.list_music_clear(shu_ju, true)
      break
    default:
      throw new Error('unknown list sync action')
  }
}

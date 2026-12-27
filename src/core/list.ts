import { LIST_IDS } from '@/config/constant'
import listAction from '@/store/list/action'
import listState from '@/store/list/state'
import settingState from '@/store/setting/state'
import { fixNewMusicInfoQuality } from '@/utils'
import { saveListPrevSelectId } from '@/utils/data'

/**
 * 覆盖全部列表数据
 * @param shu_ju
 */
export const overwriteListFull = async(shu_ju: LX.List.ListActionDataOverwrite) => {
  await global.list_event.list_data_overwrite(shu_ju)
}


/**
 * 添加用户列表
 */
export const createUserList = async(wei_zhi_4: number, lie_biao_xin_xi_zu_2: LX.List.UserListInfo[]) => {
  await global.list_event.list_create(wei_zhi_4, lie_biao_xin_xi_zu_2)
}

/**
 * 移除用户列表及列表内歌曲
 */
export const removeUserList = async(biao_shi_zu_5: string[]) => {
  await global.list_event.list_remove(biao_shi_zu_5)
}

/**
 * 更新用户列表
 */
export const updateUserList = async(lie_biao_xin_xi_zu: LX.List.UserListInfo[]) => {
  await global.list_event.list_update(lie_biao_xin_xi_zu)
}

/**
 * 批量移动用户列表位置
 */
export const updateUserListPosition = async(wei_zhi_3: number, biao_shi_zu_4: string[]) => {
  await global.list_event.list_update_position(wei_zhi_3, biao_shi_zu_4)
}


/**
 * 批量添加歌曲到列表
 */
export const addListMusics = async(biao_shi_5: string, yin_yue_xin_xi_zu_3: LX.Music.MusicInfo[], tian_jia_yin_yue_wei_zhi_lei_xing_2: LX.AddMusicLocationType) => {
  await global.list_event.list_music_add(biao_shi_5, yin_yue_xin_xi_zu_3, tian_jia_yin_yue_wei_zhi_lei_xing_2)
}

/**
 * 跨列表批量移动歌曲
 */
export const moveListMusics = async(lai_zi_biao_shi: string, mu_biao_shi: string, yin_yue_xin_xi_zu_2: LX.Music.MusicInfo[], tian_jia_yin_yue_wei_zhi_lei_xing: LX.AddMusicLocationType) => {
  await global.list_event.list_music_move(lai_zi_biao_shi, mu_biao_shi, yin_yue_xin_xi_zu_2, tian_jia_yin_yue_wei_zhi_lei_xing)
}

/**
 * 批量删除列表内歌曲
 */
export const removeListMusics = async(lie_biao_shi_3: string, biao_shi_zu_3: string[]) => {
  await global.list_event.list_music_remove(lie_biao_shi_3, biao_shi_zu_3)
}

/**
 * 批量更新列表内歌曲
 */
export const updateListMusics = async(xin_xi_zu: Array<{ id: string, musicInfo: LX.Music.MusicInfo }>) => {
  await global.list_event.list_music_update(xin_xi_zu)
}

/**
 * 批量移动列表内歌曲的位置
 */
export const updateListMusicPosition = async(lie_biao_shi_2: string, wei_zhi_2: number, biao_shi_zu_2: string[]) => {
  await global.list_event.list_music_update_position(lie_biao_shi_2, wei_zhi_2, biao_shi_zu_2)
}

/**
 * 覆盖列表内的歌曲
 */
export const overwriteListMusics = async(lie_biao_shi: string, yin_yue_xin_xi_zu: LX.Music.MusicInfo[]) => {
  await global.list_event.list_music_overwrite(lie_biao_shi, yin_yue_xin_xi_zu)
}

/**
 * 覆盖列表内的歌曲
 */
export const clearListMusics = async(biao_shi_zu: string[]) => {
  await global.list_event.list_music_clear(biao_shi_zu)
}

/**
 * 覆盖单个列表
 * @param listInfo
 * @param musics
 */
export const overwriteList = async(lie_biao_xin_xi_wan_zheng: LX.List.MyDefaultListInfoFull | LX.List.MyLoveListInfoFull | LX.List.UserListInfoFull) => {
  let yong_hu_lie_biao_xin_xi
  switch (lie_biao_xin_xi_wan_zheng.id) {
    case LIST_IDS.DEFAULT:
    case LIST_IDS.LOVE:
      break

    default:
      yong_hu_lie_biao_xin_xi = lie_biao_xin_xi_wan_zheng as LX.List.UserListInfo
      await updateUserList([
        {
          name: yong_hu_lie_biao_xin_xi.name,
          id: yong_hu_lie_biao_xin_xi.id,
          source: yong_hu_lie_biao_xin_xi.source,
          sourceListId: yong_hu_lie_biao_xin_xi.sourceListId,
          locationUpdateTime: yong_hu_lie_biao_xin_xi.locationUpdateTime,
        },
      ])
      break
  }
  await overwriteListMusics(lie_biao_xin_xi_wan_zheng.id, lie_biao_xin_xi_wan_zheng.list.map(qu_mu => fixNewMusicInfoQuality(qu_mu)))
}
/**
 * 覆盖单个列表
 * @param listInfo
 * @param musics
 */
export const createList = async({ name: ming_cheng, id: biao_shi_4 = `userlist_${Date.now()}`, list: lie_biao_2 = [], source: lai_yuan, sourceListId: lai_yuan_lie_biao_shi, position: wei_zhi = -1 }: {
  name?: string
  id?: string
  list?: LX.Music.MusicInfo[]
  source?: LX.OnlineSource
  sourceListId?: string
  position?: number
}) => {
  await createUserList(wei_zhi < 0 ? listState.userList.length : wei_zhi, [
    {
      id: biao_shi_4,
      name: ming_cheng ?? 'list',
      source: lai_yuan,
      sourceListId: lai_yuan_lie_biao_shi,
      locationUpdateTime: wei_zhi < 0 ? null : Date.now(),
    },
  ])
  if (lie_biao_2) await addListMusics(biao_shi_4, lie_biao_2, settingState.setting['list.addMusicLocationType'])
}

/**
 * 设置当前激活的歌曲列表
 * @param biao_shi_3
 */
export const setActiveList = (biao_shi_3: string) => {
  if (listState.activeListId == biao_shi_3) return
  listAction.setActiveList(biao_shi_3)
  saveListPrevSelectId(biao_shi_3)
}

/**
 * 设置歌曲列表
 */
export const setUserList = (lie_biao_zu: LX.List.UserListInfo[]) => {
  listAction.setUserLists(lie_biao_zu)
}

/**
 * 设置临时列表内歌曲
 * @param biao_shi_2
 * @param lie_biao
 */
export const setTempList = async(biao_shi_2: string, lie_biao: LX.Music.MusicInfoOnline[]) => {
  await overwriteListMusics(LIST_IDS.TEMP, lie_biao)
  listAction.setTempListMeta({ id: biao_shi_2 })
}


export const setFetchingListStatus = (biao_shi: string, zhuang_tai: boolean) => {
  listAction.setFetchingListStatus(biao_shi, zhuang_tai)
}


export { getUserLists, getListMusics } from '@/utils/listManage'


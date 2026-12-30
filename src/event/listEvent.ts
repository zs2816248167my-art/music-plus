import Event from './Event'

import { saveUserList, removeListMusics, saveListMusics } from '@/utils/data'
import {
  userLists,
  userListCreate,
  userListsUpdate,
  userListsRemove,
  userListsUpdatePosition,
  listDataOverwrite,
  listMusicOverwrite,
  listMusicAdd,
  listMusicMove,
  listMusicRemove,
  listMusicUpdateInfo,
  listMusicUpdatePosition,
  listMusicClear,
  allMusicList,
} from '@/utils/listManage'
import { LIST_IDS } from '@/config/constant'
import { setActiveList, setUserList } from '@/core/list'
import listState from '@/store/list/state'

const geng_xin_yong_hu_lie_biao = async(yong_hu_lie_biao_zu: LX.List.UserListInfo[]) => {
  await saveUserList(yong_hu_lie_biao_zu)
  setUserList(yong_hu_lie_biao_zu)
}

const jian_cha_lie_biao_bian_liang_exist = (yi_bian_geng_biao_shi_zu_11: string[]) => {
  const suo_yin = yi_bian_geng_biao_shi_zu_11.indexOf(listState.activeListId)
  if (suo_yin < 0 || listState.allList.some(chang_du_3 => chang_du_3.id == listState.activeListId)) return
  setActiveList(LIST_IDS.DEFAULT)
}

export const checkUpdateList = async(yi_bian_geng_biao_shi_zu_10: string[]) => {
  if (!yi_bian_geng_biao_shi_zu_10.length) return
  await saveListMusics(yi_bian_geng_biao_shi_zu_10.map(biao_shi_3 => ({ id: biao_shi_3, musics: allMusicList.get(biao_shi_3) as LX.List.ListMusics })))
  global.app_event.myListMusicUpdate(yi_bian_geng_biao_shi_zu_10)
}


// {
//   // sync: {
//   //   send_action_list: 'send_action_list',
//   //   handle_action_list: 'handle_action_list',
//   //   send_sync_list: 'send_sync_list',
//   //   handle_sync_list: 'handle_sync_list',
//   // },
// }

// 兼容v2.3.0之前版本插入数字类型的ID导致其意外在末尾追加 .0 的问题，确保所有ID都是字符串类型
const bian_liang_fix_lie_biao_shi_lei_xing = (lie_biao_zu_3: LX.List.UserListInfo[] | LX.List.UserListInfoFull[]) => {
  for (const lie_biao_2 of lie_biao_zu_3) {
    if (typeof lie_biao_2.sourceListId == 'number') {
      lie_biao_2.sourceListId = String(lie_biao_2.sourceListId)
      if (typeof lie_biao_2.id == 'number') {
        lie_biao_2.id = String(lie_biao_2.id)
      }
    }
  }
}


export class ListEvent extends Event {
  /**
   * 现有歌曲列表更改时触发的事件
   * @param ids
   */
  // list_music_changed(ids: string[]) {
  //   this.emit('list_music_changed', ids)
  // }

  /**
   * 覆盖整个列表数据
   * @param lie_biao_shu_ju 列表数据
   * @param shi_fou_yuan_cheng_12 是否属于远程操作
   */
  async list_data_overwrite(lie_biao_shu_ju: MakeOptional<LX.List.ListDataFull, 'tempList'>, shi_fou_yuan_cheng_12: boolean = false) {
    bian_liang_fix_lie_biao_shi_lei_xing(lie_biao_shu_ju.userList)
    const jiu_biao_shi_zu = userLists.map(chang_du_2 => chang_du_2.id)
    const yi_bian_geng_biao_shi_zu_9 = listDataOverwrite(lie_biao_shu_ju)
    await geng_xin_yong_hu_lie_biao(userLists)
    // await checkUpdateList(changedIds)
    const bian_liang_removed_lie_biao = jiu_biao_shi_zu.filter(biao_shi_2 => !allMusicList.has(biao_shi_2))
    if (bian_liang_removed_lie_biao.length) await removeListMusics(bian_liang_removed_lie_biao)
    const quan_bu_lie_biao_shi_zu = [LIST_IDS.DEFAULT, LIST_IDS.LOVE, ...userLists.map(chang_du => chang_du.id)]
    if (yi_bian_geng_biao_shi_zu_9.includes(LIST_IDS.TEMP)) quan_bu_lie_biao_shi_zu.push(LIST_IDS.TEMP)
    await saveListMusics([...quan_bu_lie_biao_shi_zu.map(biao_shi => ({ id: biao_shi, musics: allMusicList.get(biao_shi) as LX.List.ListMusics }))])

    global.app_event.myListMusicUpdate(yi_bian_geng_biao_shi_zu_9)
    this.emit('list_data_overwrite', lie_biao_shu_ju, shi_fou_yuan_cheng_12)
    jian_cha_lie_biao_bian_liang_exist(yi_bian_geng_biao_shi_zu_9)
  }

  /**
   * 批量创建列表
   * @param wei_zhi_3 列表位置
   * @param lie_biao_zu_2 列表信息
   * @param shi_fou_yuan_cheng_11 是否属于远程操作
   */
  async list_create(wei_zhi_3: number, lie_biao_zu_2: LX.List.UserListInfo[], shi_fou_yuan_cheng_11: boolean = false) {
    // const changedIds: string[] = []
    bian_liang_fix_lie_biao_shi_lei_xing(lie_biao_zu_2)
    for (const lie_biao of lie_biao_zu_2) {
      userListCreate({ ...lie_biao, position: wei_zhi_3 })
      // changedIds.push(list.id)
    }
    await geng_xin_yong_hu_lie_biao(userLists)
    this.emit('list_create', wei_zhi_3, lie_biao_zu_2, shi_fou_yuan_cheng_11)
  }

  /**
   * 批量删除列表及列表内歌曲
   * @param biao_shi_zu_5 列表ids
   * @param shi_fou_yuan_cheng_10 是否属于远程操作
   */
  async list_remove(biao_shi_zu_5: string[], shi_fou_yuan_cheng_10: boolean = false) {
    const yi_bian_geng_biao_shi_zu_8 = userListsRemove(biao_shi_zu_5)
    await geng_xin_yong_hu_lie_biao(userLists)
    await removeListMusics(biao_shi_zu_5)
    this.emit('list_remove', biao_shi_zu_5, shi_fou_yuan_cheng_10)
    global.app_event.myListMusicUpdate(yi_bian_geng_biao_shi_zu_8)

    jian_cha_lie_biao_bian_liang_exist(yi_bian_geng_biao_shi_zu_8)
  }

  /**
   * 批量更新列表信息
   * @param lie_biao_zu 列表信息
   * @param shi_fou_yuan_cheng_9 是否属于远程操作
   */
  async list_update(lie_biao_zu: LX.List.UserListInfo[], shi_fou_yuan_cheng_9: boolean = false) {
    userListsUpdate(lie_biao_zu)
    await geng_xin_yong_hu_lie_biao(userLists)
    this.emit('list_update', lie_biao_zu, shi_fou_yuan_cheng_9)
  }

  /**
   * 批量更新列表位置
   * @param wei_zhi_2 列表位置
   * @param biao_shi_zu_4 列表ids
   * @param shi_fou_yuan_cheng_8 是否属于远程操作
   */
  async list_update_position(wei_zhi_2: number, biao_shi_zu_4: string[], shi_fou_yuan_cheng_8: boolean = false) {
    userListsUpdatePosition(wei_zhi_2, biao_shi_zu_4)
    await geng_xin_yong_hu_lie_biao(userLists)
    this.emit('list_update_position', wei_zhi_2, biao_shi_zu_4, shi_fou_yuan_cheng_8)
  }

  /**
   * 覆盖列表内歌曲
   * @param lie_biao_shi_4 列表id
   * @param yin_yue_xin_xi_zu_4 音乐信息
   * @param shi_fou_yuan_cheng_7 是否属于远程操作
   */
  async list_music_overwrite(lie_biao_shi_4: string, yin_yue_xin_xi_zu_4: LX.Music.MusicInfo[], shi_fou_yuan_cheng_7: boolean = false) {
    const yi_bian_geng_biao_shi_zu_7 = await listMusicOverwrite(lie_biao_shi_4, yin_yue_xin_xi_zu_4)
    await checkUpdateList(yi_bian_geng_biao_shi_zu_7)
    this.emit('list_music_overwrite', lie_biao_shi_4, yin_yue_xin_xi_zu_4, shi_fou_yuan_cheng_7)
  }

  /**
   * 批量添加歌曲到列表
   * @param lie_biao_shi_3 列表id
   * @param yin_yue_xin_xi_zu_3 添加的歌曲信息
   * @param tian_jia_yin_yue_wei_zhi_lei_xing_2 添加在到列表的位置
   * @param shi_fou_yuan_cheng_6 是否属于远程操作
   */
  async list_music_add(lie_biao_shi_3: string, yin_yue_xin_xi_zu_3: LX.Music.MusicInfo[], tian_jia_yin_yue_wei_zhi_lei_xing_2: LX.AddMusicLocationType, shi_fou_yuan_cheng_6: boolean = false) {
    const yi_bian_geng_biao_shi_zu_6 = await listMusicAdd(lie_biao_shi_3, yin_yue_xin_xi_zu_3, tian_jia_yin_yue_wei_zhi_lei_xing_2)
    await checkUpdateList(yi_bian_geng_biao_shi_zu_6)
    this.emit('list_music_add', lie_biao_shi_3, yin_yue_xin_xi_zu_3, tian_jia_yin_yue_wei_zhi_lei_xing_2, shi_fou_yuan_cheng_6)
  }

  /**
   * 仅持久化已写入内存的新增曲目并广播同步事件，避免二次 listMusicAdd 导致已删除曲目复活
   */
  async persist_music_add_after_play(
    yi_bian_geng_biao_shi_zu: string[],
    lie_biao_shi_3: string,
    yin_yue_xin_xi_zu_3: LX.Music.MusicInfo[],
    tian_jia_yin_yue_wei_zhi_lei_xing_2: LX.AddMusicLocationType,
    shi_fou_yuan_cheng_6: boolean = false,
  ) {
    await checkUpdateList(yi_bian_geng_biao_shi_zu)
    this.emit('list_music_add', lie_biao_shi_3, yin_yue_xin_xi_zu_3, tian_jia_yin_yue_wei_zhi_lei_xing_2, shi_fou_yuan_cheng_6)
  }

  /**
   * 批量移动歌曲
   * @param lai_zi_biao_shi 源列表id
   * @param mu_biao_shi 目标列表id
   * @param yin_yue_xin_xi_zu_2 移动的歌曲信息
   * @param tian_jia_yin_yue_wei_zhi_lei_xing 添加在到列表的位置
   * @param shi_fou_yuan_cheng_5 是否属于远程操作
   */
  async list_music_move(lai_zi_biao_shi: string, mu_biao_shi: string, yin_yue_xin_xi_zu_2: LX.Music.MusicInfo[], tian_jia_yin_yue_wei_zhi_lei_xing: LX.AddMusicLocationType, shi_fou_yuan_cheng_5: boolean = false) {
    const yi_bian_geng_biao_shi_zu_5 = await listMusicMove(lai_zi_biao_shi, mu_biao_shi, yin_yue_xin_xi_zu_2, tian_jia_yin_yue_wei_zhi_lei_xing)
    await checkUpdateList(yi_bian_geng_biao_shi_zu_5)
    this.emit('list_music_move', lai_zi_biao_shi, mu_biao_shi, yin_yue_xin_xi_zu_2, tian_jia_yin_yue_wei_zhi_lei_xing, shi_fou_yuan_cheng_5)
  }

  /**
   * 批量移除歌曲
   * @param lie_biao_shi_2
   * @param lie_biao_shi_2 列表Id
   * @param biao_shi_zu_3 要删除歌曲的id
   * @param shi_fou_yuan_cheng_4 是否属于远程操作
   */
  async list_music_remove(lie_biao_shi_2: string, biao_shi_zu_3: string[], shi_fou_yuan_cheng_4: boolean = false) {
    const yi_bian_geng_biao_shi_zu_4 = await listMusicRemove(lie_biao_shi_2, biao_shi_zu_3)
    // console.log(changedIds)
    await checkUpdateList(yi_bian_geng_biao_shi_zu_4)
    this.emit('list_music_remove', lie_biao_shi_2, biao_shi_zu_3, shi_fou_yuan_cheng_4)
  }

  /**
   * 批量更新歌曲信息
   * @param yin_yue_xin_xi_zu 歌曲&列表信息
   * @param shi_fou_yuan_cheng_3 是否属于远程操作
   */
  async list_music_update(yin_yue_xin_xi_zu: LX.List.ListActionMusicUpdate, shi_fou_yuan_cheng_3: boolean = false) {
    const yi_bian_geng_biao_shi_zu_3 = await listMusicUpdateInfo(yin_yue_xin_xi_zu)
    await checkUpdateList(yi_bian_geng_biao_shi_zu_3)
    this.emit('list_music_update', yin_yue_xin_xi_zu, shi_fou_yuan_cheng_3)
  }

  /**
   * 清空列表内的歌曲
   * @param biao_shi_zu_2 列表Id
   * @param shi_fou_yuan_cheng_2 是否属于远程操作
   */
  async list_music_clear(biao_shi_zu_2: string[], shi_fou_yuan_cheng_2: boolean = false) {
    const yi_bian_geng_biao_shi_zu_2 = await listMusicClear(biao_shi_zu_2)
    await checkUpdateList(yi_bian_geng_biao_shi_zu_2)
    this.emit('list_music_clear', biao_shi_zu_2, shi_fou_yuan_cheng_2)
  }

  /**
   * 批量更新歌曲位置
   * @param lie_biao_shi 列表ID
   * @param wei_zhi 新位置
   * @param biao_shi_zu 歌曲id
   * @param shi_fou_yuan_cheng 是否属于远程操作
   */
  async list_music_update_position(lie_biao_shi: string, wei_zhi: number, biao_shi_zu: string[], shi_fou_yuan_cheng: boolean = false) {
    const yi_bian_geng_biao_shi_zu = await listMusicUpdatePosition(lie_biao_shi, wei_zhi, biao_shi_zu)
    await checkUpdateList(yi_bian_geng_biao_shi_zu)
    this.emit('list_music_update_position', lie_biao_shi, wei_zhi, biao_shi_zu, shi_fou_yuan_cheng)
  }
}


type EventMethods = Omit<EventType, keyof Event>


declare class EventType extends ListEvent {
  on<K extends keyof EventMethods>(event: K, listener: EventMethods[K]): any
  off<K extends keyof EventMethods>(event: K, listener: EventMethods[K]): any
}

export type ListEventTypes = Omit<EventType, keyof Omit<Event, 'on' | 'off'>>
export const createListEventHub = (): ListEventTypes => {
  return new ListEvent()
}


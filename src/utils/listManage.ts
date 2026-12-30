import {
  getUserLists as getUserListsFromStore,
  getListMusics as getListMusicsFromStore,
  // saveListMusics as saveListMusicsFromStore,
  // removeListMusics as removeListMusicsFromStore,
  overwriteListPosition,
  overwriteListUpdateInfo,
  removeListPosition,
  removeListUpdateInfo,
} from '@/utils/data'
import { arrPush, arrPushByPosition, arrUnshift } from '@/utils/common'
import { LIST_IDS } from '@/config/constant'

export const userLists: LX.List.UserListInfo[] = []
export const allMusicList = new Map<string, LX.Music.MusicInfo[]>()

export const setUserLists = (lie_biao_zu_3: LX.List.UserListInfo[]) => {
  userLists.splice(0, userLists.length, ...lie_biao_zu_3)
  return userLists
}

export const setMusicList = (lie_biao_shi_5: string, yin_yue_lie_biao: LX.Music.MusicInfo[]): LX.Music.MusicInfo[] => {
  allMusicList.set(lie_biao_shi_5, yin_yue_lie_biao)
  return yin_yue_lie_biao
}
export const removeMusicList = (biao_shi_13: string) => {
  allMusicList.delete(biao_shi_13)
}


const chuang_jian_yong_hu_lie_biao = ({
  name: ming_cheng_3,
  id: biao_shi_12,
  source: lai_yuan_3,
  sourceListId: lai_yuan_lie_biao_shi_3,
  locationUpdateTime: wei_zhi_geng_xin_shi_jian_3,
}: LX.List.UserListInfo, wei_zhi_4: number) => {
  if (wei_zhi_4 < 0 || wei_zhi_4 >= userLists.length) {
    userLists.push({
      name: ming_cheng_3,
      id: biao_shi_12,
      source: lai_yuan_3,
      sourceListId: lai_yuan_lie_biao_shi_3,
      locationUpdateTime: wei_zhi_geng_xin_shi_jian_3,
    })
  } else {
    userLists.splice(wei_zhi_4, 0, {
      name: ming_cheng_3,
      id: biao_shi_12,
      source: lai_yuan_3,
      sourceListId: lai_yuan_lie_biao_shi_3,
      locationUpdateTime: wei_zhi_geng_xin_shi_jian_3,
    })
  }
}

const geng_xin_lie_biao = ({
  name: ming_cheng_2,
  id: biao_shi_11,
  source: lai_yuan_2,
  sourceListId: lai_yuan_lie_biao_shi_2,
  // meta,
  locationUpdateTime: wei_zhi_geng_xin_shi_jian_2,
}: LX.List.UserListInfo & { meta?: { id?: string } }) => {
  let suo_yin_3
  switch (biao_shi_11) {
    case LIST_IDS.DEFAULT:
    case LIST_IDS.LOVE:
      break
    case LIST_IDS.TEMP:
    //   tempList.meta = meta ?? {}
      // break
    default:
      suo_yin_3 = userLists.findIndex(chang_du_4 => chang_du_4.id == biao_shi_11)
      if (suo_yin_3 < 0) return
      userLists.splice(suo_yin_3, 1, { ...userLists[suo_yin_3], name: ming_cheng_2, source: lai_yuan_2, sourceListId: lai_yuan_lie_biao_shi_2, locationUpdateTime: wei_zhi_geng_xin_shi_jian_2 })
      break
  }
}

const yi_chu_yong_hu_lie_biao = (biao_shi_10: string) => {
  const suo_yin_2 = userLists.findIndex(chang_du_3 => chang_du_3.id == biao_shi_10)
  if (suo_yin_2 < 0) return
  userLists.splice(suo_yin_2, 1)
  // removeMusicList(id)
}

const bian_liang_overwrite_yong_hu_lie_biao = (lie_biao_zu_2: LX.List.UserListInfo[]) => {
  userLists.splice(0, userLists.length, ...lie_biao_zu_2)
}


// const sendMyListUpdateEvent = (ids: string[]) => {
//   window.app_event.myListUpdate(ids)
// }

/**
 * 获取用户列表
 * @returns 所有用户列表
 */
export const getUserLists = async() => {
  const lie_biao_zu = await getUserListsFromStore()
  return setUserLists(lie_biao_zu)
}


export const listDataOverwrite = ({ defaultList: mo_ren_lie_biao, loveList: xi_huan_lie_biao, userList: yong_hu_lie_biao, tempList: lin_shi_lie_biao }: MakeOptional<LX.List.ListDataFull, 'tempList'>): string[] => {
  const yi_geng_xin_lie_biao_shi_zu: string[] = []
  const xin_yong_hu_biao_shi_zu: string[] = []
  const xin_yong_hu_lie_biao_xin_xi_zu = yong_hu_lie_biao.map(({ list: lie_biao_5, ...lie_biao_xin_xi_2 }) => {
    if (allMusicList.has(lie_biao_xin_xi_2.id)) yi_geng_xin_lie_biao_shi_zu.push(lie_biao_xin_xi_2.id)
    xin_yong_hu_biao_shi_zu.push(lie_biao_xin_xi_2.id)
    setMusicList(lie_biao_xin_xi_2.id, lie_biao_5)
    return lie_biao_xin_xi_2
  })
  for (const lie_biao_4 of userLists) {
    if (!allMusicList.has(lie_biao_4.id) || xin_yong_hu_biao_shi_zu.includes(lie_biao_4.id)) continue
    removeMusicList(lie_biao_4.id)
    yi_geng_xin_lie_biao_shi_zu.push(lie_biao_4.id)
  }
  bian_liang_overwrite_yong_hu_lie_biao(xin_yong_hu_lie_biao_xin_xi_zu)

  if (allMusicList.has(LIST_IDS.DEFAULT)) yi_geng_xin_lie_biao_shi_zu.push(LIST_IDS.DEFAULT)
  setMusicList(LIST_IDS.DEFAULT, mo_ren_lie_biao)
  setMusicList(LIST_IDS.LOVE, xi_huan_lie_biao)
  yi_geng_xin_lie_biao_shi_zu.push(LIST_IDS.LOVE)

  if (lin_shi_lie_biao && allMusicList.has(LIST_IDS.TEMP)) {
    setMusicList(LIST_IDS.TEMP, lin_shi_lie_biao)
    yi_geng_xin_lie_biao_shi_zu.push(LIST_IDS.TEMP)
  }
  const xin_biao_shi_zu = [LIST_IDS.DEFAULT, LIST_IDS.LOVE, ...yong_hu_lie_biao.map(chang_du_2 => chang_du_2.id)]
  if (lin_shi_lie_biao) xin_biao_shi_zu.push(LIST_IDS.TEMP)
  void overwriteListPosition(xin_biao_shi_zu)
  void overwriteListUpdateInfo(xin_biao_shi_zu)
  return yi_geng_xin_lie_biao_shi_zu
}

export const userListCreate = ({ name: ming_cheng, id: biao_shi_9, source: lai_yuan, sourceListId: lai_yuan_lie_biao_shi, position: wei_zhi_3, locationUpdateTime: wei_zhi_geng_xin_shi_jian }: {
  name: string
  id: string
  source?: LX.OnlineSource
  sourceListId?: string
  position: number
  locationUpdateTime: number | null
}) => {
  if (userLists.some(tiao_mu_6 => tiao_mu_6.id == biao_shi_9)) return
  const xin_lie_biao_2: LX.List.UserListInfo = {
    name: ming_cheng,
    id: biao_shi_9,
    source: lai_yuan,
    sourceListId: lai_yuan_lie_biao_shi,
    locationUpdateTime: wei_zhi_geng_xin_shi_jian,
  }
  chuang_jian_yong_hu_lie_biao(xin_lie_biao_2, wei_zhi_3)
}

export const userListsRemove = (biao_shi_zu_5: string[]) => {
  const yi_bian_geng_biao_shi_zu_2 = []
  for (const biao_shi_8 of biao_shi_zu_5) {
    yi_chu_yong_hu_lie_biao(biao_shi_8)
    if (!allMusicList.has(biao_shi_8)) continue
    removeMusicList(biao_shi_8)
    void removeListPosition(biao_shi_8)
    void removeListUpdateInfo(biao_shi_8)
    yi_bian_geng_biao_shi_zu_2.push(biao_shi_8)
  }

  return yi_bian_geng_biao_shi_zu_2
}

export const userListsUpdate = (lie_biao_xin_xi_zu: LX.List.UserListInfo[]) => {
  for (const xin_xi_2 of lie_biao_xin_xi_zu) {
    geng_xin_lie_biao(xin_xi_2)
  }
}

export const userListsUpdatePosition = (wei_zhi_2: number, biao_shi_zu_4: string[]) => {
  const xin_yong_hu_lie_biao_zu = [...userLists]

  // console.log(position, ids)

  const geng_xin_lie_biao_zu: LX.List.UserListInfo[] = []

  // const targetItem = list[position]
  const ying_she_2 = new Map<string, LX.List.UserListInfo>()
  for (const tiao_mu_5 of xin_yong_hu_lie_biao_zu) ying_she_2.set(tiao_mu_5.id, tiao_mu_5)
  for (const biao_shi_7 of biao_shi_zu_4) {
    const lie_biao_xin_xi = ying_she_2.get(biao_shi_7)!
    lie_biao_xin_xi.locationUpdateTime = Date.now()
    geng_xin_lie_biao_zu.push(lie_biao_xin_xi)
    ying_she_2.delete(biao_shi_7)
  }
  xin_yong_hu_lie_biao_zu.splice(0, xin_yong_hu_lie_biao_zu.length, ...xin_yong_hu_lie_biao_zu.filter(qu_mu_xin_xi_3 => ying_she_2.has(qu_mu_xin_xi_3.id)))
  xin_yong_hu_lie_biao_zu.splice(Math.min(wei_zhi_2, xin_yong_hu_lie_biao_zu.length), 0, ...geng_xin_lie_biao_zu)

  setUserLists(xin_yong_hu_lie_biao_zu)
}

export const getListMusicSync = (biao_shi_6: string | null) => {
  return biao_shi_6 ? allMusicList.get(biao_shi_6) ?? [] : []
}

/**
 * 获取列表内的歌曲
 * @param lie_biao_shi_4
 */
export const getListMusics = async(lie_biao_shi_4: string): Promise<LX.Music.MusicInfo[]> => {
  if (!lie_biao_shi_4) return []
  if (allMusicList.has(lie_biao_shi_4)) return allMusicList.get(lie_biao_shi_4)!
  const lie_biao_3 = await getListMusicsFromStore(lie_biao_shi_4)
  return setMusicList(lie_biao_shi_4, lie_biao_3)
}

export const listMusicOverwrite = async(lie_biao_shi_3: string, yin_yue_xin_xi_zu_4: LX.Music.MusicInfo[]): Promise<string[]> => {
  setMusicList(lie_biao_shi_3, yin_yue_xin_xi_zu_4)
  return [lie_biao_shi_3]
}

export const listMusicAdd = async(biao_shi_5: string, yin_yue_xin_xi_zu_3: LX.Music.MusicInfo[], tian_jia_yin_yue_wei_zhi_lei_xing_2: LX.AddMusicLocationType): Promise<string[]> => {
  const mu_biao_lie_biao_4 = await getListMusics(biao_shi_5)

  const lie_biao_ji_he_2 = new Set<string>()
  for (const tiao_mu_4 of mu_biao_lie_biao_4) lie_biao_ji_he_2.add(tiao_mu_4.id)
  yin_yue_xin_xi_zu_3 = yin_yue_xin_xi_zu_3.filter(tiao_mu_3 => {
    if (lie_biao_ji_he_2.has(tiao_mu_3.id)) return false
    lie_biao_ji_he_2.add(tiao_mu_3.id)
    return true
  })
  if (!yin_yue_xin_xi_zu_3.length) return []
  switch (tian_jia_yin_yue_wei_zhi_lei_xing_2) {
    case 'top':
      arrUnshift(mu_biao_lie_biao_4, yin_yue_xin_xi_zu_3)
      break
    case 'bottom':
    default:
      arrPush(mu_biao_lie_biao_4, yin_yue_xin_xi_zu_3)
      break
  }

  setMusicList(biao_shi_5, mu_biao_lie_biao_4)

  return [biao_shi_5]
}

export const listMusicRemove = async(lie_biao_shi_2: string, biao_shi_zu_3: string[]): Promise<string[]> => {
  let mu_biao_lie_biao_3 = await getListMusics(lie_biao_shi_2)

  const lie_biao_ji_he = new Set<string>()
  for (const tiao_mu_2 of mu_biao_lie_biao_3) lie_biao_ji_he.add(tiao_mu_2.id)
  for (const biao_shi_4 of biao_shi_zu_3) lie_biao_ji_he.delete(biao_shi_4)
  const xin_lie_biao = mu_biao_lie_biao_3.filter(qu_mu_xin_xi_2 => lie_biao_ji_he.has(qu_mu_xin_xi_2.id))
  mu_biao_lie_biao_3.splice(0, mu_biao_lie_biao_3.length)
  arrPush(mu_biao_lie_biao_3, xin_lie_biao)

  return [lie_biao_shi_2]
}

export const listMusicMove = async(lai_zi_biao_shi: string, mu_biao_shi: string, yin_yue_xin_xi_zu_2: LX.Music.MusicInfo[], tian_jia_yin_yue_wei_zhi_lei_xing: LX.AddMusicLocationType): Promise<string[]> => {
  return [
    ...await listMusicRemove(lai_zi_biao_shi, yin_yue_xin_xi_zu_2.map(yin_yue_xin_xi_2 => yin_yue_xin_xi_2.id)),
    ...await listMusicAdd(mu_biao_shi, yin_yue_xin_xi_zu_2, tian_jia_yin_yue_wei_zhi_lei_xing),
  ]
}

export const listMusicUpdateInfo = async(yin_yue_xin_xi_zu: LX.List.ListActionMusicUpdate): Promise<string[]> => {
  const geng_xin_lie_biao_shi_zu = new Set<string>()
  for (const { id: biao_shi_3, musicInfo: yin_yue_xin_xi } of yin_yue_xin_xi_zu) {
    const mu_biao_lie_biao_2 = await getListMusics(biao_shi_3)
    if (!mu_biao_lie_biao_2.length) continue
    const suo_yin = mu_biao_lie_biao_2.findIndex(chang_du => chang_du.id == yin_yue_xin_xi.id)
    if (suo_yin < 0) continue
    const xin_xi: LX.Music.MusicInfo = { ...mu_biao_lie_biao_2[suo_yin] }
    Object.assign(xin_xi, {
      name: yin_yue_xin_xi.name,
      singer: yin_yue_xin_xi.singer,
      source: yin_yue_xin_xi.source,
      interval: yin_yue_xin_xi.interval,
      meta: yin_yue_xin_xi.meta,
    })
    mu_biao_lie_biao_2.splice(suo_yin, 1, xin_xi)
    geng_xin_lie_biao_shi_zu.add(biao_shi_3)
  }
  return Array.from(geng_xin_lie_biao_shi_zu)
}


export const listMusicUpdatePosition = async(lie_biao_shi: string, wei_zhi: number, biao_shi_zu_2: string[]): Promise<string[]> => {
  let mu_biao_lie_biao = await getListMusics(lie_biao_shi)

  // const infos = Array(ids.length)
  // for (let i = targetList.length; i--;) {
  //   const item = targetList[i]
  //   const index = ids.indexOf(item.id)
  //   if (index < 0) continue
  //   infos.splice(index, 1, targetList.splice(i, 1)[0])
  // }
  // targetList.splice(Math.min(position, targetList.length - 1), 0, ...infos)

  // console.time('ts')

  // const list = createSortedList(targetList, position, ids)
  const xin_xi_zu: LX.Music.MusicInfo[] = []
  const ying_she = new Map<string, LX.Music.MusicInfo>()
  for (const tiao_mu of mu_biao_lie_biao) ying_she.set(tiao_mu.id, tiao_mu)
  for (const biao_shi_2 of biao_shi_zu_2) {
    xin_xi_zu.push(ying_she.get(biao_shi_2)!)
    ying_she.delete(biao_shi_2)
  }
  const lie_biao_2 = mu_biao_lie_biao.filter(qu_mu_xin_xi => ying_she.has(qu_mu_xin_xi.id))
  arrPushByPosition(lie_biao_2, xin_xi_zu, Math.min(wei_zhi, lie_biao_2.length))

  mu_biao_lie_biao.splice(0, mu_biao_lie_biao.length)
  arrPush(mu_biao_lie_biao, lie_biao_2)

  // console.timeEnd('ts')
  return [lie_biao_shi]
}


export const listMusicClear = async(biao_shi_zu: string[]): Promise<string[]> => {
  const yi_bian_geng_biao_shi_zu: string[] = []
  for (const biao_shi of biao_shi_zu) {
    const lie_biao = await getListMusics(biao_shi)
    if (!lie_biao.length) continue
    setMusicList(biao_shi, [])
    yi_bian_geng_biao_shi_zu.push(biao_shi)
  }
  return yi_bian_geng_biao_shi_zu
}

import { filterMusicList, toNewMusicInfo } from '@/utils'
import { LIST_IDS, storageDataPrefix, storageDataPrefixOld } from '@/config/constant'
import { getAllKeys, getData, getDataMultiple, removeData, saveData } from '@/plugins/storage'
import { allMusicList, listDataOverwrite, userLists } from '@/utils/listManage'
import { saveListMusics, saveUserList } from '@/utils/data'


interface OldUserListInfo {
  name: string
  id: string
  source?: LX.OnlineSource
  sourceListId?: string
  locationUpdateTime?: number
  list: any[]
}


/* export const migrateListData = async() => {
  let playList = await parseDataFile<{ defaultList?: { list: any[] }, loveList?: { list: any[] }, tempList?: { list: any[] }, userList?: OldUserListInfo[] }>('playList.json')
  let listDataAll: LX.List.ListDataFull = {
    defaultList: [],
    loveList: [],
    userList: [],
    tempList: [],
  }
  let isRequiredSave = false
  if (playList) {
    if (playList.defaultList) listDataAll.defaultList = filterMusicList(playList.defaultList.list.map(m => toNewMusicInfo(m)))
    if (playList.loveList) listDataAll.loveList = filterMusicList(playList.loveList.list.map(m => toNewMusicInfo(m)))
    if (playList.tempList) listDataAll.tempList = filterMusicList(playList.tempList.list.map(m => toNewMusicInfo(m)))
    if (playList.userList) {
      listDataAll.userList = playList.userList.map(l => {
        return {
          ...l,
          locationUpdateTime: l.locationUpdateTime ?? null,
          list: filterMusicList(l.list.map(m => toNewMusicInfo(m))),
        }
      })
    }
    isRequiredSave = true
  } else {
    const config = await parseDataFile<{ list?: { defaultList?: any[], loveList?: any[] } }>('config.json')
    if (config?.list) {
      const list = config.list
      if (list.defaultList) listDataAll.defaultList = filterMusicList(list.defaultList.map(m => toNewMusicInfo(m)))
      if (list.loveList) listDataAll.loveList = filterMusicList(list.loveList.map(m => toNewMusicInfo(m)))
      isRequiredSave = true
    }
  }
  if (isRequiredSave) await global.lx.worker.dbService.listDataOverwrite(listDataAll)

  const lyricData = await parseDataFile<Record<string, LX.Music.LyricInfo>>('lyrics_edited.json')
  if (lyricData) {
    for await (const [id, info] of Object.entries(lyricData)) {
      await global.lx.worker.dbService.editedLyricAdd(id, info)
    }
  }
}
 */
export const getAllListData = async(): Promise<{
  defaultList?: { list: any[] }
  loveList?: { list: any[] }
  tempList?: { list: any[] }
  userList?: OldUserListInfo[]
}> => {
  const mo_ren_lie_biao_jian_ming = storageDataPrefixOld.list + 'default'
  const xi_huan_lie_biao_jian_ming = storageDataPrefixOld.list + 'love'
  let mo_ren_lie_biao
  let xi_huan_lie_biao
  let yong_hu_lie_biao = []
  let jian_ming_zu = await getAllKeys()
  const lie_biao_jian_ming_zu: string[] = []
  for (const jian_ming_2 of jian_ming_zu) {
    if (jian_ming_2.startsWith(storageDataPrefixOld.list)) {
      lie_biao_jian_ming_zu.push(jian_ming_2)
    }
  }
  const lie_biao_shu_ju = await getDataMultiple(lie_biao_jian_ming_zu) as Array<[string, any]>
  for (const [jian_ming, shu_zhi] of lie_biao_shu_ju) {
    switch (jian_ming) {
      case mo_ren_lie_biao_jian_ming:
        mo_ren_lie_biao = shu_zhi
        break
      case xi_huan_lie_biao_jian_ming:
        xi_huan_lie_biao = shu_zhi
        break
      default:
        yong_hu_lie_biao.push(shu_zhi)
        break
    }
  }

  const lie_biao_pai_xu: Record<string, number> = await getData(storageDataPrefixOld.listSort) ?? {}

  yong_hu_lie_biao.sort((jia, yi) => {
    if (lie_biao_pai_xu[jia.id] == null) return lie_biao_pai_xu[yi.id] == null ? -1 : 1
    return lie_biao_pai_xu[yi.id] == null ? 1 : lie_biao_pai_xu[jia.id] - lie_biao_pai_xu[yi.id]
  })
  yong_hu_lie_biao.forEach((lie_biao, suo_yin) => {
    if (lie_biao_pai_xu[lie_biao.id] == null) {
      lie_biao_pai_xu[lie_biao.id] = suo_yin
      delete lie_biao.location
    }
  })

  return {
    defaultList: mo_ren_lie_biao,
    loveList: xi_huan_lie_biao,
    userList: yong_hu_lie_biao,
  }
}

/**
 * 迁移 v1.0.0 之前的 list data
 * @returns
 */
export const migrateListData = async() => {
  const bo_fang_lie_biao = await getAllListData()
  let lie_biao_shu_ju_quan_bu: LX.List.ListDataFull = {
    defaultList: [],
    loveList: [],
    userList: [],
    tempList: [],
  }
  if (bo_fang_lie_biao.defaultList) lie_biao_shu_ju_quan_bu.defaultList = filterMusicList(bo_fang_lie_biao.defaultList.list.map(qu_mu_3 => toNewMusicInfo(qu_mu_3)))
  if (bo_fang_lie_biao.loveList) lie_biao_shu_ju_quan_bu.loveList = filterMusicList(bo_fang_lie_biao.loveList.list.map(qu_mu_2 => toNewMusicInfo(qu_mu_2)))
  if (bo_fang_lie_biao.userList) {
    lie_biao_shu_ju_quan_bu.userList = bo_fang_lie_biao.userList.map(chang_du_2 => {
      return {
        ...chang_du_2,
        locationUpdateTime: chang_du_2.locationUpdateTime ?? null,
        list: filterMusicList(chang_du_2.list.map(qu_mu => toNewMusicInfo(qu_mu))),
      }
    })
  }
  listDataOverwrite(lie_biao_shu_ju_quan_bu)
  await saveUserList(userLists)
  const quan_bu_lie_biao_shi_zu = [LIST_IDS.DEFAULT, LIST_IDS.LOVE, ...userLists.map(chang_du => chang_du.id)]
  await saveListMusics([...quan_bu_lie_biao_shi_zu.map(biao_shi => ({ id: biao_shi, musics: allMusicList.get(biao_shi) as LX.List.ListMusics }))])
  await removeData(storageDataPrefixOld.listSort)

  const lie_biao_wei_zhi = await getData(storageDataPrefixOld.listPosition)
  if (lie_biao_wei_zhi != null) {
    await saveData(storageDataPrefix.listScrollPosition, lie_biao_wei_zhi)
    await removeData(storageDataPrefixOld.listPosition)
  }
}

const shi_jian_zi_fu_chuan_2_jian_ge = (shi_jian_zi_fu_chuan: string) => {
  let jian_ge_shu_zu = shi_jian_zi_fu_chuan.split(':')
  let jian_ge = 0
  let bian_liang_unit = 1
  while (jian_ge_shu_zu.length) {
    jian_ge += parseInt(jian_ge_shu_zu.pop()!) * bian_liang_unit
    bian_liang_unit *= 60
  }
  return jian_ge
}
const bian_liang_migrate_bo_fang_xin_xi = async() => {
  const bo_fang_xin_xi = await getData<any>(storageDataPrefixOld.playInfo)
  if (bo_fang_xin_xi == null) return
  if (bo_fang_xin_xi.list !== undefined) delete bo_fang_xin_xi.list
  if (bo_fang_xin_xi.maxTime) bo_fang_xin_xi.maxTime = shi_jian_zi_fu_chuan_2_jian_ge(bo_fang_xin_xi.maxTime as string)
  await saveData(storageDataPrefix.playInfo, bo_fang_xin_xi)
}
/**
 * 迁移 v1.0.0 之前的 meta 数据
 * @returns
 */
export const migrateMetaData = async() => {
  await bian_liang_migrate_bo_fang_xin_xi()
  // const [playInfo] = await getDataMultiple([
  //   storageDataPrefixOld.listPosition,
  //   storageDataPrefixOld.playInfo,
  // ])

  // await saveDataMultiple([
  //   // [storageDataPrefix.listScrollPosition, listPosition[1]],
  //   [storageDataPrefix.playInfo, migratePlayInfo(playInfo[1])],
  // ])
  // await removeDataMultiple([
  //   storageDataPrefix.listScrollPosition,
  // ])
}


import { LIST_IDS } from '@/config/constant'
import { createList, getListMusics, overwriteList, overwriteListFull, overwriteListMusics } from '@/core/list'
import { filterMusicList, fixNewMusicInfoQuality, toNewMusicInfo } from '@/utils'
import { log } from '@/utils/log'
import { confirmDialog, handleReadFile, handleSaveFile, showImportTip, toast } from '@/utils/tools'
import listState from '@/store/list/state'


const huo_qu_quan_bu_lie_biao_zu = async() => {
  const lie_biao_zu_3 = []
  lie_biao_zu_3.push(await getListMusics(listState.defaultList.id).then(yin_yue_zu_3 => ({ ...listState.defaultList, list: yin_yue_zu_3 })))
  lie_biao_zu_3.push(await getListMusics(listState.loveList.id).then(yin_yue_zu_2 => ({ ...listState.loveList, list: yin_yue_zu_2 })))

  for await (const lie_biao_3 of listState.userList) {
    lie_biao_zu_3.push(await getListMusics(lie_biao_3.id).then(yin_yue_zu => ({ ...lie_biao_3, list: yin_yue_zu })))
  }

  return lie_biao_zu_3
}
const dao_ru_jiu_lie_biao_shu_ju = async(lie_biao_zu_2: any[]) => {
  const quan_bu_lie_biao_zu_2 = await huo_qu_quan_bu_lie_biao_zu()
  for (const lie_biao_2 of lie_biao_zu_2) {
    try {
      const mu_biao_lie_biao_3 = quan_bu_lie_biao_zu_2.find(chang_du_3 => chang_du_3.id == lie_biao_2.id)
      if (mu_biao_lie_biao_3) {
        mu_biao_lie_biao_3.list = filterMusicList((lie_biao_2.list as any[]).map(qu_mu_8 => toNewMusicInfo(qu_mu_8)))
      } else {
        const lie_biao_xin_xi = {
          name: lie_biao_2.name,
          id: lie_biao_2.id,
          list: filterMusicList((lie_biao_2.list as any[]).map(qu_mu_7 => toNewMusicInfo(qu_mu_7))),
          source: lie_biao_2.source,
          sourceListId: lie_biao_2.sourceListId,
          locationUpdateTime: lie_biao_2.locationUpdateTime ?? null,
        }
        quan_bu_lie_biao_zu_2.push(lie_biao_xin_xi as LX.List.UserListInfoFull)
      }
    } catch (cuo_wu_8) {
      console.log(cuo_wu_8)
    }
  }
  const mo_ren_lie_biao_2 = quan_bu_lie_biao_zu_2.shift()!.list
  const xi_huan_lie_biao_2 = quan_bu_lie_biao_zu_2.shift()!.list
  await overwriteListFull({ defaultList: mo_ren_lie_biao_2, loveList: xi_huan_lie_biao_2, userList: quan_bu_lie_biao_zu_2 as LX.List.UserListInfoFull[] })
}
const dao_ru_xin_lie_biao_shu_ju = async(lie_biao_zu: Array<LX.List.MyDefaultListInfoFull | LX.List.MyLoveListInfoFull | LX.List.UserListInfoFull>) => {
  const quan_bu_lie_biao_zu = await huo_qu_quan_bu_lie_biao_zu()
  for (const lie_biao of lie_biao_zu) {
    try {
      const mu_biao_lie_biao_2 = quan_bu_lie_biao_zu.find(chang_du_2 => chang_du_2.id == lie_biao.id)
      if (mu_biao_lie_biao_2) {
        mu_biao_lie_biao_2.list = filterMusicList(lie_biao.list).map(qu_mu_6 => fixNewMusicInfoQuality(qu_mu_6))
      } else {
        const shu_ju_2 = {
          name: lie_biao.name,
          id: lie_biao.id,
          list: filterMusicList(lie_biao.list).map(qu_mu_5 => fixNewMusicInfoQuality(qu_mu_5)),
          source: (lie_biao as LX.List.UserListInfoFull).source,
          sourceListId: (lie_biao as LX.List.UserListInfoFull).sourceListId,
          locationUpdateTime: (lie_biao as LX.List.UserListInfoFull).locationUpdateTime ?? null,
        }
        quan_bu_lie_biao_zu.push(shu_ju_2 as LX.List.UserListInfoFull)
      }
    } catch (cuo_wu_7) {
      console.log(cuo_wu_7)
    }
  }
  const mo_ren_lie_biao = quan_bu_lie_biao_zu.shift()!.list
  const xi_huan_lie_biao = quan_bu_lie_biao_zu.shift()!.list
  await overwriteListFull({ defaultList: mo_ren_lie_biao, loveList: xi_huan_lie_biao, userList: quan_bu_lie_biao_zu as LX.List.UserListInfoFull[] })
}

/**
 * 导入单个列表
 * @param lie_biao_shu_ju
 * @param wei_zhi
 * @returns
 */
export const handleImportListPart = async(lie_biao_shu_ju: LX.ConfigFile.MyListInfoPart['data'], wei_zhi: number = listState.userList.length) => {
  const mu_biao_lie_biao = listState.allList.find(chang_du => chang_du.id === lie_biao_shu_ju.id)
  if (mu_biao_lie_biao) {
    const que_ren = await confirmDialog({
      message: global.i18n.t('list_import_part_confirm', { importName: lie_biao_shu_ju.name, localName: mu_biao_lie_biao.name }),
      cancelButtonText: global.i18n.t('list_import_part_button_cancel'),
      confirmButtonText: global.i18n.t('list_import_part_button_confirm'),
      bgClose: false,
    })
    if (que_ren) {
      lie_biao_shu_ju.name = mu_biao_lie_biao.name
      void overwriteList(lie_biao_shu_ju).then(() => {
        toast(global.i18n.t('setting_backup_part_import_list_tip_success'))
      }).catch((cuo_wu_6) => {
        log.error(cuo_wu_6)
        toast(global.i18n.t('setting_backup_part_import_list_tip_error'))
      })
      return
    }
    lie_biao_shu_ju.id += `__${Date.now()}`
  }
  const yong_hu_lie_biao = lie_biao_shu_ju as LX.List.UserListInfoFull
  void createList({
    name: yong_hu_lie_biao.name,
    id: yong_hu_lie_biao.id,
    list: yong_hu_lie_biao.list,
    source: yong_hu_lie_biao.source,
    sourceListId: yong_hu_lie_biao.sourceListId,
    position: Math.max(wei_zhi, -1),
  }).then(() => {
    toast(global.i18n.t('setting_backup_part_import_list_tip_success'))
  }).catch((cuo_wu_5) => {
    log.error(cuo_wu_5)
    toast(global.i18n.t('setting_backup_part_import_list_tip_error'))
  })
}

const xian_shi_que_ren = async() => {
  return confirmDialog({
    message: global.i18n.t('list_import_part_confirm_tip'),
    cancelButtonText: global.i18n.t('dialog_cancel'),
    confirmButtonText: global.i18n.t('confirm_button_text'),
    bgClose: false,
  })
}
const dao_ru_bo_fang_lie_biao = async(lu_jing_4: string) => {
  let pei_zhi_shu_ju: any
  try {
    pei_zhi_shu_ju = await handleReadFile(lu_jing_4)
  } catch (cuo_wu_4: any) {
    log.error(cuo_wu_4.stack)
    throw cuo_wu_4
  }

  switch (pei_zhi_shu_ju.type) {
    case 'defautlList': // 兼容0.6.2及以前版本的列表数据
      if (!await xian_shi_que_ren()) return true
      await overwriteListMusics(LIST_IDS.DEFAULT, filterMusicList((pei_zhi_shu_ju.data as LX.List.MyDefaultListInfoFull).list.map(qu_mu_4 => toNewMusicInfo(qu_mu_4))))
      break
    case 'playList':
      if (!await xian_shi_que_ren()) return true
      // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
      await dao_ru_jiu_lie_biao_shu_ju(pei_zhi_shu_ju.data)
      break
    case 'playList_v2':
      if (!await xian_shi_que_ren()) return true
      // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
      await dao_ru_xin_lie_biao_shu_ju(pei_zhi_shu_ju.data)
      break
    case 'allData':
      if (!await xian_shi_que_ren()) return true
      // 兼容0.6.2及以前版本的列表数据
      if (pei_zhi_shu_ju.defaultList) await overwriteListMusics(LIST_IDS.DEFAULT, filterMusicList((pei_zhi_shu_ju.defaultList as LX.List.MyDefaultListInfoFull).list.map(qu_mu_3 => toNewMusicInfo(qu_mu_3))))
      // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
      else await dao_ru_jiu_lie_biao_shu_ju(pei_zhi_shu_ju.playList)
      break
    case 'allData_v2':
      if (!await xian_shi_que_ren()) return true
      // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
      await dao_ru_xin_lie_biao_shu_ju(pei_zhi_shu_ju.playList)
      break
    case 'playListPart':
      pei_zhi_shu_ju.data.list = filterMusicList((pei_zhi_shu_ju.data as LX.ConfigFile.MyListInfoPart['data']).list.map(qu_mu_2 => toNewMusicInfo(qu_mu_2)))
      // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
      void handleImportListPart(pei_zhi_shu_ju.data)
      return true
    case 'playListPart_v2':
      pei_zhi_shu_ju.data.list = filterMusicList((pei_zhi_shu_ju.data as LX.ConfigFile.MyListInfoPart['data']).list).map(qu_mu => fixNewMusicInfoQuality(qu_mu))
      // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
      void handleImportListPart(pei_zhi_shu_ju.data)
      return true
    // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
    default: showImportTip(pei_zhi_shu_ju.type)
  }
}

export const handleImportList = (lu_jing_3: string) => {
  console.log(lu_jing_3)
  toast(global.i18n.t('setting_backup_part_import_list_tip_unzip'))
  void dao_ru_bo_fang_lie_biao(lu_jing_3).then((tiao_guo_ti_shi) => {
    if (tiao_guo_ti_shi) return
    toast(global.i18n.t('setting_backup_part_import_list_tip_success'))
  }).catch((cuo_wu_3) => {
    log.error(cuo_wu_3)
    toast(global.i18n.t('setting_backup_part_import_list_tip_error'))
  })
}


const dao_chu_quan_bu_lie_biao = async(lu_jing_2: string) => {
  const shu_ju = JSON.parse(JSON.stringify({
    type: 'playList_v2',
    data: await huo_qu_quan_bu_lie_biao_zu(),
  }))

  try {
    await handleSaveFile(lu_jing_2 + '/music-plus-list.lxmc', shu_ju)
  } catch (cuo_wu_2: any) {
    log.error(cuo_wu_2.stack)
    throw cuo_wu_2
  }
}
export const handleExportList = (lu_jing: string) => {
  toast(global.i18n.t('setting_backup_part_export_list_tip_zip'))
  void dao_chu_quan_bu_lie_biao(lu_jing).then(() => {
    toast(global.i18n.t('setting_backup_part_export_list_tip_success'))
  }).catch((cuo_wu: any) => {
    log.error(cuo_wu.message)
    toast(global.i18n.t('setting_backup_part_export_list_tip_failed') + ': ' + (cuo_wu.message as string))
  })
}

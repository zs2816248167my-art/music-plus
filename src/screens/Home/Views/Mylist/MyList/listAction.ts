import { addListMusics, getListMusics, removeListMusics, removeUserList, setFetchingListStatus, updateListMusics } from '@/core/list'
import { confirmDialog, handleReadFile, handleSaveFile, showImportTip, toast } from '@/utils/tools'
import syncSourceList from '@/core/syncSourceList'
import { log } from '@/utils/log'
import { filterFileName, filterMusicList, formatPlayTime2, toNewMusicInfo } from '@/utils'
import { handleImportListPart } from '@/screens/Home/Views/Setting/settings/Backup/actions'
import { readMetadata, scanAudioFiles, type MusicMetadataFull } from '@/utils/localMediaMetadata'
import settingState from '@/store/setting/state'
import BackgroundTimer from 'react-native-background-timer'
import { type FileType } from '@/utils/fs'

export const handleRemove = (lie_biao_xin_xi_5: LX.List.UserListInfo) => {
  void confirmDialog({
    message: global.i18n.t('list_remove_tip', { name: lie_biao_xin_xi_5.name }),
    confirmButtonText: global.i18n.t('list_remove_tip_button'),
  }).then(shi_fou_yi_chu => {
    if (!shi_fou_yi_chu) return
    void removeUserList([lie_biao_xin_xi_5.id])
  })
}

const du_qu_lie_biao_shu_ju = async(lu_jing_7: string) => {
  let pei_zhi_shu_ju: any
  try {
    pei_zhi_shu_ju = await handleReadFile(lu_jing_7)
  } catch (cuo_wu_4: any) {
    log.error(cuo_wu_4.stack)
    throw cuo_wu_4
  }
  let lie_biao_shu_ju_2: LX.ConfigFile.MyListInfoPart['data']
  switch (pei_zhi_shu_ju.type) {
    case 'playListPart':
      lie_biao_shu_ju_2 = pei_zhi_shu_ju.data
      lie_biao_shu_ju_2.list = filterMusicList(lie_biao_shu_ju_2.list.map(qu_mu => toNewMusicInfo(qu_mu)))
      break
    case 'playListPart_v2':
      lie_biao_shu_ju_2 = pei_zhi_shu_ju.data
      break
    default:
      showImportTip(pei_zhi_shu_ju.type as string)
      return null
  }
  return lie_biao_shu_ju_2
}

export const handleImport = (lu_jing_6: string, wei_zhi: number) => {
  toast(global.i18n.t('setting_backup_part_import_list_tip_unzip'))
  void du_qu_lie_biao_shu_ju(lu_jing_6).then(async lie_biao_shu_ju => {
    if (lie_biao_shu_ju == null) return
    void handleImportListPart(lie_biao_shu_ju, wei_zhi)
  }).catch((cuo_wu_3) => {
    log.error(cuo_wu_3)
    toast(global.i18n.t('setting_backup_part_import_list_tip_error'))
  })
}

const dao_chu_lie_biao = async(lie_biao_xin_xi_4: LX.List.MyListInfo, lu_jing_5: string) => {
  const shu_ju = JSON.parse(JSON.stringify({
    type: 'playListPart_v2',
    data: {
      ...lie_biao_xin_xi_4,
      list: await getListMusics(lie_biao_xin_xi_4.id),
    },
  }))
  try {
    await handleSaveFile(`${lu_jing_5}/lx_list_part_${filterFileName(lie_biao_xin_xi_4.name)}.lxmc`, shu_ju)
  } catch (cuo_wu_2: any) {
    log.error(cuo_wu_2.stack)
  }
}
export const handleExport = (lie_biao_xin_xi_3: LX.List.MyListInfo, lu_jing_4: string) => {
  toast(global.i18n.t('setting_backup_part_export_list_tip_zip'))
  dao_chu_lie_biao(lie_biao_xin_xi_3, lu_jing_4).then(() => {
    toast(global.i18n.t('setting_backup_part_export_list_tip_success'))
  }).catch((cuo_wu: any) => {
    log.error(cuo_wu.message)
    toast(global.i18n.t('setting_backup_part_export_list_tip_failed') + ': ' + (cuo_wu.message as string))
  })
}

export const handleSync = (lie_biao_xin_xi_2: LX.List.UserListInfo) => {
  void confirmDialog({
    message: global.i18n.t('list_sync_confirm_tip', { name: lie_biao_xin_xi_2.name }),
    confirmButtonText: global.i18n.t('list_remove_tip_button'),
  }).then(shi_fou_tong_bu => {
    if (!shi_fou_tong_bu) return
    void syncSourceList(lie_biao_xin_xi_2).then(() => {
      toast(global.i18n.t('list_update_success', { name: lie_biao_xin_xi_2.name }))
    }).catch(() => {
      toast(global.i18n.t('list_update_error', { name: lie_biao_xin_xi_2.name }))
    })
  })
}

export const buildLocalMusicInfoByFilePath = (wen_jian_2: FileType): LX.Music.MusicInfoLocal => {
  const suo_yin_2 = wen_jian_2.name.lastIndexOf('.')
  return {
    id: wen_jian_2.path,
    name: wen_jian_2.name.substring(0, suo_yin_2),
    singer: '',
    source: 'local',
    interval: null,
    meta: {
      albumName: '',
      filePath: wen_jian_2.path,
      songId: wen_jian_2.path,
      picUrl: '',
      ext: wen_jian_2.name.substring(suo_yin_2 + 1),
    },
  }
}
export const buildLocalMusicInfo = (wen_jian_lu_jing: string, yuan_shu_ju: MusicMetadataFull): LX.Music.MusicInfoLocal => {
  return {
    id: wen_jian_lu_jing,
    name: yuan_shu_ju.name,
    singer: yuan_shu_ju.singer,
    source: 'local',
    interval: formatPlayTime2(yuan_shu_ju.interval),
    meta: {
      albumName: yuan_shu_ju.albumName,
      filePath: wen_jian_lu_jing,
      songId: wen_jian_lu_jing,
      picUrl: '',
      ext: yuan_shu_ju.ext,
    },
  }
}
const chuang_jian_ben_di_yin_yue_xin_xi_zu = async(wen_jian_lu_jing_zu_2: string[], cuo_wu_lu_jing_5: string[]): Promise<LX.Music.MusicInfoLocal[]> => {
  const lie_biao: LX.Music.MusicInfoLocal[] = []
  wen_jian_lu_jing_zu_2 = [...wen_jian_lu_jing_zu_2]
  while (wen_jian_lu_jing_zu_2.length) {
    const ren_wu_zu = [
      wen_jian_lu_jing_zu_2.shift(),
      wen_jian_lu_jing_zu_2.shift(),
      wen_jian_lu_jing_zu_2.shift(),
      wen_jian_lu_jing_zu_2.shift(),
      wen_jian_lu_jing_zu_2.shift(),
    ].filter(Boolean) as string[]

    await Promise.all(ren_wu_zu.map(async lu_jing_3 => readMetadata(lu_jing_3).then(xin_xi_3 => ([lu_jing_3, xin_xi_3] as const)))).then((xiang_ying) => {
      for (const [lu_jing_2, xin_xi_2] of xiang_ying) {
        if (!xin_xi_2) {
          cuo_wu_lu_jing_5.push(lu_jing_2)
          continue
        }
        lie_biao.push(buildLocalMusicInfo(lu_jing_2, xin_xi_2))
      }
    })
  }
  return lie_biao
}

const chuang_jian_jie_liu_tian_jia_yin_yue_zu = (tian_jia: (listId: string, musicInfos: LX.Music.MusicInfoLocal[]) => Promise<void>, yi_chu: (listId: string, errorPath: string[]) => Promise<void>, lie_biao_shi_3: string) => {
  let ding_shi_qi: number | null = null
  let nei_bu_yin_yue_xin_xi_zu: LX.Music.MusicInfoLocal[] = []
  let nei_bu_cuo_wu_lu_jing: string[] = []
  return (yin_yue_xin_xi_zu_4: LX.Music.MusicInfoLocal[], cuo_wu_lu_jing_4?: string[]) => {
    if (yin_yue_xin_xi_zu_4.length) nei_bu_yin_yue_xin_xi_zu = [...nei_bu_yin_yue_xin_xi_zu, ...yin_yue_xin_xi_zu_4]
    if (cuo_wu_lu_jing_4) nei_bu_cuo_wu_lu_jing = [...nei_bu_cuo_wu_lu_jing, ...cuo_wu_lu_jing_4]
    if (ding_shi_qi) return
    ding_shi_qi = BackgroundTimer.setTimeout(async() => {
      ding_shi_qi = null
      let yin_yue_xin_xi_zu_3 = nei_bu_yin_yue_xin_xi_zu
      nei_bu_yin_yue_xin_xi_zu = []
      let cuo_wu_lu_jing_3 = nei_bu_cuo_wu_lu_jing
      nei_bu_cuo_wu_lu_jing = []
      if (yin_yue_xin_xi_zu_3.length) await tian_jia(lie_biao_shi_3, yin_yue_xin_xi_zu_3)
      if (cuo_wu_lu_jing_3.length) await yi_chu(lie_biao_shi_3, cuo_wu_lu_jing_3)
    }, 1000)
  }
}

const chu_li_geng_xin_yin_yue_zu = async(wen_jian_lu_jing_zu: string[],
  jie_liu_geng_xin_yin_yue_zu_2: (musicInfos: LX.Music.MusicInfoLocal[], errorPath?: string[]) => void, suo_yin: number = -1, zong_shu: number = 0, cuo_wu_lu_jing_2: string[] = []) => {
  // console.log(index + 1, index + 201)
  if (!zong_shu) zong_shu = wen_jian_lu_jing_zu.length
  const lu_jing_zu = wen_jian_lu_jing_zu.slice(suo_yin + 1, suo_yin + 11)
  const yin_yue_xin_xi_zu_2 = await chuang_jian_ben_di_yin_yue_xin_xi_zu(lu_jing_zu, cuo_wu_lu_jing_2)
  if (yin_yue_xin_xi_zu_2.length) jie_liu_geng_xin_yin_yue_zu_2(yin_yue_xin_xi_zu_2)
  suo_yin += 10
  if (wen_jian_lu_jing_zu.length - 1 > suo_yin) await chu_li_geng_xin_yin_yue_zu(wen_jian_lu_jing_zu, jie_liu_geng_xin_yin_yue_zu_2, suo_yin, zong_shu, cuo_wu_lu_jing_2)
  else {
    if (cuo_wu_lu_jing_2.length) {
      log.warn('Parse metadata failed:\n' + cuo_wu_lu_jing_2.map(can_shu => can_shu.split('/').at(-1)).join('\n'))
      toast(global.i18n.t('list_select_local_file_result_failed_tip', { total: zong_shu, success: zong_shu - cuo_wu_lu_jing_2.length, failed: cuo_wu_lu_jing_2.length }), 'long')
    } else {
      toast(global.i18n.t('list_select_local_file_result_tip', { total: zong_shu }), 'long')
    }
    jie_liu_geng_xin_yin_yue_zu_2([], cuo_wu_lu_jing_2)
  }
}
export const handleImportMediaFile = async(lie_biao_xin_xi: LX.List.MyListInfo, lu_jing: string) => {
  setFetchingListStatus(lie_biao_xin_xi.id, true)
  const wen_jian_zu = await scanAudioFiles(lu_jing)
  if (wen_jian_zu.length) {
    const jie_liu_geng_xin_yin_yue_zu = chuang_jian_jie_liu_tian_jia_yin_yue_zu(async(lie_biao_shi_2, yin_yue_xin_xi_zu) => {
      return updateListMusics(yin_yue_xin_xi_zu.map(xin_xi => ({ id: lie_biao_shi_2, musicInfo: xin_xi })))
    }, async(lie_biao_shi, cuo_wu_lu_jing) => {
      return removeListMusics(lie_biao_shi, cuo_wu_lu_jing)
    }, lie_biao_xin_xi.id)
    await addListMusics(lie_biao_xin_xi.id, wen_jian_zu.map(buildLocalMusicInfoByFilePath), settingState.setting['list.addMusicLocationType'])
    toast(global.i18n.t('list_select_local_file_temp_add_tip', { total: wen_jian_zu.length }), 'long')
    await chu_li_geng_xin_yin_yue_zu(wen_jian_zu.map(wen_jian => wen_jian.path), jie_liu_geng_xin_yin_yue_zu)
  } else toast(global.i18n.t('list_select_local_file_empty_tip'), 'long')
  setFetchingListStatus(lie_biao_xin_xi.id, false)
}

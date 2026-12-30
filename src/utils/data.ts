import { getData, saveData, getAllKeys, removeDataMultiple, saveDataMultiple, removeData, getDataMultiple } from '@/plugins/storage'
import { DEFAULT_SETTING, LIST_IDS, storageDataPrefix, type NAV_ID_Type } from '@/config/constant'
import { throttle } from './common'
import { BUILTIN_USER_APIS, getBuiltinUserApiScript, isBuiltinUserApiId } from '@/config/builtinUserApi'
// import { gzip, ungzip } from '@/utils/nativeModules/gzip'
// import { readFile, writeFile, temporaryDirectoryPath, unlink } from '@/utils/fs'
// import { isNotificationsEnabled, openNotificationPermissionActivity, shareText } from '@/utils/nativeModules/utils'
// import { i18n } from '@/plugins/i18n'
// import musicSdk from '@/utils/musicSdk'

const zi_ti_da_xiao_jian_ming = storageDataPrefix.fontSize
const zhu_ti_jian_ming = storageDataPrefix.theme
const bo_fang_xin_xi_cun_chu_jian_ming = storageDataPrefix.playInfo
const yong_hu_lie_biao_jian_ming = storageDataPrefix.userList
const shi_tu_shang_yi_zhuang_tai_jian_ming = storageDataPrefix.viewPrevState
const lie_biao_gun_dong_wei_zhi_jian_ming = storageDataPrefix.listScrollPosition
const lie_biao_geng_xin_xi_jian_ming = storageDataPrefix.listUpdateInfo
const bian_liang_ignore_ban_ben_jian_ming = storageDataPrefix.ignoreVersion
const bian_liang_ignore_ban_ben_shi = storageDataPrefix.ignoreVersionFailTipTimeKey
const sou_suo_she_zhi_jian_ming = storageDataPrefix.searchSetting
const sou_suo_li_shi_lie_biao_jian_ming = storageDataPrefix.searchHistoryList
const ge_qu_lie_biao_she_zhi_jian_ming = storageDataPrefix.songListSetting
const pai_hang_bang_she_zhi_jian_ming = storageDataPrefix.leaderboardSetting
const lie_biao_shang_yi_xuan_ze_biao_shi_jian_ming = storageDataPrefix.listPrevSelectId
const tong_bu_ren_zheng_jian_ming_qian_zhui = storageDataPrefix.syncAuthKey
const tong_bu_zhu_ji_qian_zhui = storageDataPrefix.syncHost
const tong_bu_zhu_ji_li_shi_qian_zhui = storageDataPrefix.syncHostHistory
const lie_biao_qian_zhui = storageDataPrefix.list
const bu_xi_huan_lie_biao_qian_zhui = storageDataPrefix.dislikeList
const yong_hu_jie_kou_qian_zhui = storageDataPrefix.userApi
const da_kai_cun_chu_lu_jing_qian_zhui = storageDataPrefix.openStoragePath
const xuan_zhong_bian_liang_managed_wen = storageDataPrefix.selectedManagedFolder

export const createMusicUrlMemoryCache = (zui_da_tiao_mu_zu = 200, bian_liang_ttl_hao_miao = 15 * 60 * 1000, bian_liang_now = Date.now) => {
  const tiao_mu_zu = new Map<string, { value: string, expiresAt: number }>()
  const huo_qu = (jian_ming_16: string) => {
    const tiao_mu_3 = tiao_mu_zu.get(jian_ming_16)
    if (!tiao_mu_3) return undefined
    if (tiao_mu_3.expiresAt <= bian_liang_now()) {
      tiao_mu_zu.delete(jian_ming_16)
      return undefined
    }
    tiao_mu_zu.delete(jian_ming_16)
    tiao_mu_zu.set(jian_ming_16, tiao_mu_3)
    return tiao_mu_3.value
  }
  const ji_he = (jian_ming_15: string, shu_zhi: string) => {
    tiao_mu_zu.delete(jian_ming_15)
    tiao_mu_zu.set(jian_ming_15, { value: shu_zhi, expiresAt: bian_liang_now() + bian_liang_ttl_hao_miao })
    while (tiao_mu_zu.size > zui_da_tiao_mu_zu) tiao_mu_zu.delete(tiao_mu_zu.keys().next().value!)
  }
  const yi_chu = (jian_ming_14: string) => { tiao_mu_zu.delete(jian_ming_14) }
  const yi_chu_bian_liang_by_qian_zhui = (qian_zhui: string) => {
    for (const jian_ming_13 of tiao_mu_zu.keys()) if (jian_ming_13.startsWith(qian_zhui)) tiao_mu_zu.delete(jian_ming_13)
  }
  const qing_kong = () => { tiao_mu_zu.clear() }
  return { get: huo_qu, set: ji_he, remove: yi_chu, removeByPrefix: yi_chu_bian_liang_by_qian_zhui, clear: qing_kong, get size() { return tiao_mu_zu.size } }
}

const yin_yue_di_zhi_nei_cun_huan_cun = createMusicUrlMemoryCache()
const yin_yue_di_zhi_ci_pan_ttl_hao_miao = 15 * 60 * 1000
const qu_mu_huan_cun_suo_yin_jian = '@musicplus_audio_cache_index_v1'

export interface TrackAudioCacheMeta {
  cacheKey: string
  apiId: string
  source: string
  musicId: string
  quality: LX.Quality
  url?: string
  updatedAt: number
}

let qu_mu_huan_cun_suo_yin: Record<string, TrackAudioCacheMeta> | null = null
let qu_mu_huan_cun_suo_yin_jia_zai: Promise<Record<string, TrackAudioCacheMeta>> | null = null
const bao_cun_qu_mu_huan_cun_suo_yin_jie_liu = throttle(() => {
  if (!qu_mu_huan_cun_suo_yin) return
  void saveData(qu_mu_huan_cun_suo_yin_jian, qu_mu_huan_cun_suo_yin).catch(() => {})
}, 800)

const que_bao_qu_mu_huan_cun_suo_yin = async() => {
  if (qu_mu_huan_cun_suo_yin) return qu_mu_huan_cun_suo_yin
  qu_mu_huan_cun_suo_yin_jia_zai ??= getData<Record<string, TrackAudioCacheMeta>>(qu_mu_huan_cun_suo_yin_jian)
    .then(shu_ju => {
      qu_mu_huan_cun_suo_yin = shu_ju && typeof shu_ju == 'object' && !Array.isArray(shu_ju) ? shu_ju : {}
      return qu_mu_huan_cun_suo_yin
    })
    .catch(() => {
      qu_mu_huan_cun_suo_yin = {}
      return qu_mu_huan_cun_suo_yin
    })
    .finally(() => { qu_mu_huan_cun_suo_yin_jia_zai = null })
  return qu_mu_huan_cun_suo_yin_jia_zai
}

export const prewarmTrackCacheIndex = () => {
  void que_bao_qu_mu_huan_cun_suo_yin()
}

export const getTrackCacheMetaSync = (qu_mu_jian: string): TrackAudioCacheMeta | null => {
  return qu_mu_huan_cun_suo_yin?.[qu_mu_jian] ?? null
}

export const getTrackCacheMeta = async(qu_mu_jian: string): Promise<TrackAudioCacheMeta | null> => {
  const suo_yin = await que_bao_qu_mu_huan_cun_suo_yin()
  return suo_yin[qu_mu_jian] ?? null
}

export const saveTrackCacheMeta = (qu_mu_jian: string, yuan_shu_ju: TrackAudioCacheMeta) => {
  qu_mu_huan_cun_suo_yin ??= {}
  qu_mu_huan_cun_suo_yin[qu_mu_jian] = yuan_shu_ju
  const jian_lie_biao = Object.keys(qu_mu_huan_cun_suo_yin)
  if (jian_lie_biao.length > 400) {
    jian_lie_biao
      .sort((a, b) => (qu_mu_huan_cun_suo_yin![a]?.updatedAt ?? 0) - (qu_mu_huan_cun_suo_yin![b]?.updatedAt ?? 0))
      .slice(0, jian_lie_biao.length - 400)
      .forEach(jian => { delete qu_mu_huan_cun_suo_yin![jian] })
  }
  bao_cun_qu_mu_huan_cun_suo_yin_jie_liu()
}

export const removeTrackCacheMeta = (qu_mu_jian: string) => {
  if (!qu_mu_huan_cun_suo_yin?.[qu_mu_jian]) return
  delete qu_mu_huan_cun_suo_yin[qu_mu_jian]
  bao_cun_qu_mu_huan_cun_suo_yin_jie_liu()
}

export const clearTrackCacheMeta = async() => {
  qu_mu_huan_cun_suo_yin = {}
  await removeData(qu_mu_huan_cun_suo_yin_jian).catch(() => {})
}

// const defaultListKey = listPrefix + 'default'
// const loveListKey = listPrefix + 'love'

let lie_biao_wei_zhi: LX.List.ListPositionInfo
let lie_biao_shang_yi_xuan_ze_biao_shi: string
let lie_biao_geng_xin_xi: LX.List.ListUpdateInfo
let lie_biao_geng_xin_xi_jia_zai_zhong: Promise<void> | null = null
let lie_biao_geng_xin_xie_ru_zu = Promise.resolve()

let sou_suo_she_zhi: typeof DEFAULT_SETTING['search']
let ge_qu_lie_biao_she_zhi: typeof DEFAULT_SETTING['songList']
let pai_hang_bang_she_zhi: typeof DEFAULT_SETTING['leaderboard']
let sou_suo_li_shi_lie_biao: string[]

const bao_cun_lie_biao_wei_zhi_jie_liu = throttle(() => {
  void saveData(lie_biao_gun_dong_wei_zhi_jian_ming, lie_biao_wei_zhi)
}, 1000)
const bao_cun_sou_suo_she_zhi_jie_liu = throttle(() => {
  void saveData(sou_suo_she_zhi_jian_ming, sou_suo_she_zhi)
}, 1000)
const bao_cun_sou_suo_li_shi_jie_liu = throttle(() => {
  void saveData(sou_suo_li_shi_lie_biao_jian_ming, sou_suo_li_shi_lie_biao)
}, 1000)
const bao_cun_ge_qu_lie_biao_she_zhi_jie_liu = throttle(() => {
  void saveData(ge_qu_lie_biao_she_zhi_jian_ming, ge_qu_lie_biao_she_zhi)
}, 1000)
const bao_cun_pai_hang_bang_she_zhi_jie_liu = throttle(() => {
  void saveData(pai_hang_bang_she_zhi_jian_ming, pai_hang_bang_she_zhi)
}, 1000)
const bao_cun_shi_tu_shang_yi_zhuang_tai_jie_liu = throttle((zhuang_tai_2) => {
  void saveData(shi_tu_shang_yi_zhuang_tai_jian_ming, zhuang_tai_2)
}, 1000)

export const getFontSize = async() => (await getData<number>(zi_ti_da_xiao_jian_ming) ?? 1)
export const saveFontSize = async(da_xiao: number) => {
  await saveData(zi_ti_da_xiao_jian_ming, da_xiao)
}

export const getUserTheme = async() => (await getData<LX.Theme[]>(zhu_ti_jian_ming) ?? [])
export const saveUserTheme = async(zhu_ti_zu: LX.Theme[]) => {
  await saveData(zhu_ti_jian_ming, zhu_ti_zu)
}


const chu_shi_hua_wei_zhi = async() => {
  // eslint-disable-next-line require-atomic-updates
  lie_biao_wei_zhi ??= await getData(lie_biao_gun_dong_wei_zhi_jian_ming) ?? {}
}
export const getListPosition = async(biao_shi_18: string): Promise<number> => {
  await chu_shi_hua_wei_zhi()
  return lie_biao_wei_zhi[biao_shi_18] ?? 0
}
export const saveListPosition = async(biao_shi_17: string, wei_zhi?: number) => {
  await chu_shi_hua_wei_zhi()
  lie_biao_wei_zhi[biao_shi_17] = wei_zhi ?? 0
  bao_cun_lie_biao_wei_zhi_jie_liu()
}
export const removeListPosition = async(biao_shi_16: string) => {
  await chu_shi_hua_wei_zhi()
  delete lie_biao_wei_zhi[biao_shi_16]
  bao_cun_lie_biao_wei_zhi_jie_liu()
}
export const overwriteListPosition = async(biao_shi_zu_4: string[]) => {
  await chu_shi_hua_wei_zhi()
  const bian_liang_removed_biao_shi_zu_3 = []
  for (const biao_shi_15 of Object.keys(lie_biao_wei_zhi)) {
    if (biao_shi_zu_4.includes(biao_shi_15)) continue
    bian_liang_removed_biao_shi_zu_3.push(biao_shi_15)
  }
  for (const biao_shi_14 of bian_liang_removed_biao_shi_zu_3) delete lie_biao_wei_zhi[biao_shi_14]
  bao_cun_lie_biao_wei_zhi_jie_liu()
}

const bao_cun_lie_biao_shang_yi = throttle(() => {
  void saveData(lie_biao_shang_yi_xuan_ze_biao_shi_jian_ming, lie_biao_shang_yi_xuan_ze_biao_shi)
}, 200)
export const getListPrevSelectId = async() => {
  // eslint-disable-next-line require-atomic-updates
  lie_biao_shang_yi_xuan_ze_biao_shi ??= await getData(lie_biao_shang_yi_xuan_ze_biao_shi_jian_ming) ?? LIST_IDS.DEFAULT
  return lie_biao_shang_yi_xuan_ze_biao_shi || LIST_IDS.DEFAULT
}
export const saveListPrevSelectId = (biao_shi_13: string) => {
  lie_biao_shang_yi_xuan_ze_biao_shi = biao_shi_13
  bao_cun_lie_biao_shang_yi()
}

const bao_cun_lie_biao_geng_xin_xi_jie_liu = throttle(() => {
  void saveData(lie_biao_geng_xin_xi_jian_ming, lie_biao_geng_xin_xi)
}, 1000)

const chu_shi_hua_lie_biao_geng_xin_xi = async() => {
  if (lie_biao_geng_xin_xi) return
  lie_biao_geng_xin_xi_jia_zai_zhong ??= getData<LX.List.ListUpdateInfo>(lie_biao_geng_xin_xi_jian_ming).then(xin_xi_7 => { lie_biao_geng_xin_xi = xin_xi_7 ?? {} }).finally(() => { lie_biao_geng_xin_xi_jia_zai_zhong = null })
  await lie_biao_geng_xin_xi_jia_zai_zhong
}
export const getListUpdateInfo = async() => {
  await chu_shi_hua_lie_biao_geng_xin_xi()
  return lie_biao_geng_xin_xi
}
export const saveListUpdateInfo = async(xin_xi_6: LX.List.ListUpdateInfo) => {
  await chu_shi_hua_lie_biao_geng_xin_xi()
  lie_biao_geng_xin_xi = xin_xi_6
  bao_cun_lie_biao_geng_xin_xi_jie_liu()
}
const geng_xin_lie_biao_xin_xi = async(biao_shi_12: string, bu_ding: Partial<LX.List.ListUpdateInfo[string]>) => {
  const ren_wu = lie_biao_geng_xin_xie_ru_zu.then(async() => {
    await chu_shi_hua_lie_biao_geng_xin_xi()
    const xia_yi = { ...lie_biao_geng_xin_xi, [biao_shi_12]: { ...(lie_biao_geng_xin_xi[biao_shi_12] ?? { updateTime: 0, isAutoUpdate: false }), ...bu_ding } }
    await saveData(lie_biao_geng_xin_xi_jian_ming, xia_yi)
    lie_biao_geng_xin_xi[biao_shi_12] = xia_yi[biao_shi_12]
  })
  lie_biao_geng_xin_xie_ru_zu = ren_wu.catch(() => {})
  return ren_wu
}
export const setListAutoUpdate = async(biao_shi_11: string, qi_yong_2: boolean) => geng_xin_lie_biao_xin_xi(biao_shi_11, { isAutoUpdate: qi_yong_2 })
export const setListUpdateTime = async(biao_shi_10: string, shi_jian_2: number) => geng_xin_lie_biao_xin_xi(biao_shi_10, { updateTime: shi_jian_2 })
export const removeListUpdateInfo = async(biao_shi_9: string) => {
  await chu_shi_hua_lie_biao_geng_xin_xi()
  delete lie_biao_geng_xin_xi[biao_shi_9]
  bao_cun_lie_biao_geng_xin_xi_jie_liu()
}
export const overwriteListUpdateInfo = async(biao_shi_zu_3: string[]) => {
  await chu_shi_hua_lie_biao_geng_xin_xi()
  const bian_liang_removed_biao_shi_zu_2 = []
  for (const biao_shi_8 of Object.keys(lie_biao_geng_xin_xi)) {
    if (biao_shi_zu_3.includes(biao_shi_8)) continue
    bian_liang_removed_biao_shi_zu_2.push(biao_shi_8)
  }
  for (const biao_shi_7 of bian_liang_removed_biao_shi_zu_2) delete lie_biao_geng_xin_xi[biao_shi_7]
  bao_cun_lie_biao_geng_xin_xi_jie_liu()
}

let bian_liang_ignore_ban_ben: string | null
export const saveIgnoreVersion = (ban_ben: string | null) => {
  bian_liang_ignore_ban_ben = ban_ben
  if (ban_ben == null) {
    void removeData(bian_liang_ignore_ban_ben_jian_ming)
  } else {
    void saveData(bian_liang_ignore_ban_ben_jian_ming, ban_ben)
  }
}
// 获取忽略更新的版本号
export const getIgnoreVersion = async() => {
  // eslint-disable-next-line require-atomic-updates
  if (bian_liang_ignore_ban_ben === undefined) bian_liang_ignore_ban_ben = (await getData<string | null>(bian_liang_ignore_ban_ben_jian_ming)) ?? null
  return bian_liang_ignore_ban_ben
}

let bian_liang_ignore_ban_ben_shi_bai_ti_shi_jian: number | null
export const saveIgnoreVersionFailTipTime = (shi_jian: number | null) => {
  bian_liang_ignore_ban_ben_shi_bai_ti_shi_jian = shi_jian
  if (shi_jian == null) {
    void removeData(bian_liang_ignore_ban_ben_shi)
  } else {
    void saveData(bian_liang_ignore_ban_ben_shi, shi_jian)
  }
}
// 获取忽略更新的版本号
export const getIgnoreVersionFailTipTime = async() => {
  // eslint-disable-next-line require-atomic-updates
  if (bian_liang_ignore_ban_ben_shi_bai_ti_shi_jian === undefined) bian_liang_ignore_ban_ben_shi_bai_ti_shi_jian = (await getData<number | null>(bian_liang_ignore_ban_ben_shi))
  return bian_liang_ignore_ban_ben_shi_bai_ti_shi_jian ?? 0
}

let da_kai_cun_chu_lu_jing: string | null = ''
export const saveOpenStoragePath = async(lu_jing: string) => {
  if (lu_jing) {
    da_kai_cun_chu_lu_jing = lu_jing
    await saveData(da_kai_cun_chu_lu_jing_qian_zhui, lu_jing)
  } else {
    if (!da_kai_cun_chu_lu_jing) return
    da_kai_cun_chu_lu_jing = null
    await removeData(da_kai_cun_chu_lu_jing_qian_zhui)
  }
}
// 获取上次打开的存储路径
export const getOpenStoragePath = async() => {
  if (da_kai_cun_chu_lu_jing === '') {
    // eslint-disable-next-line require-atomic-updates
    da_kai_cun_chu_lu_jing = await getData<string | null>(da_kai_cun_chu_lu_jing_qian_zhui)
  }
  return da_kai_cun_chu_lu_jing
}

export const getSearchSetting = async() => {
  // eslint-disable-next-line require-atomic-updates
  sou_suo_she_zhi ??= await getData(sou_suo_she_zhi_jian_ming) ?? { ...DEFAULT_SETTING.search }
  return { ...sou_suo_she_zhi }
}
export const saveSearchSetting = async(she_zhi_3: Partial<typeof DEFAULT_SETTING['search']>) => {
  if (!sou_suo_she_zhi) await getSearchSetting()
  let bian_liang_required_bao_cun = false
  if (she_zhi_3.source && sou_suo_she_zhi.source != she_zhi_3.source) bian_liang_required_bao_cun = true
  if (she_zhi_3.type && sou_suo_she_zhi.type != she_zhi_3.type) bian_liang_required_bao_cun = true
  if (she_zhi_3.temp_source && sou_suo_she_zhi.temp_source != she_zhi_3.temp_source) bian_liang_required_bao_cun = true

  if (!bian_liang_required_bao_cun) return
  sou_suo_she_zhi = Object.assign(sou_suo_she_zhi, she_zhi_3)
  bao_cun_sou_suo_she_zhi_jie_liu()
}

export const getSearchHistory = async() => {
  if (!sou_suo_li_shi_lie_biao) {
    const bian_liang_stored = await getData<string[]>(sou_suo_li_shi_lie_biao_jian_ming)
    sou_suo_li_shi_lie_biao ??= bian_liang_stored ?? []
  }
  return [...sou_suo_li_shi_lie_biao]
}
export const saveSearchHistory = async(li_shi_lie_biao: typeof sou_suo_li_shi_lie_biao) => {
  // if (!searchHistoryList) await getSearchHistory()
  sou_suo_li_shi_lie_biao = li_shi_lie_biao
  bao_cun_sou_suo_li_shi_jie_liu()
}

export const getSongListSetting = async() => {
  // eslint-disable-next-line require-atomic-updates
  ge_qu_lie_biao_she_zhi ??= await getData(ge_qu_lie_biao_she_zhi_jian_ming) ?? { ...DEFAULT_SETTING.songList }
  if (ge_qu_lie_biao_she_zhi.source != 'wy' && ge_qu_lie_biao_she_zhi.source != 'tx') ge_qu_lie_biao_she_zhi = { source: 'wy', sortId: 'hot', tagId: '', tagName: '' }
  return { ...ge_qu_lie_biao_she_zhi }
}
export const saveSongListSetting = async(she_zhi_2: Partial<typeof DEFAULT_SETTING['songList']>) => {
  if (!ge_qu_lie_biao_she_zhi) await getSongListSetting()
  ge_qu_lie_biao_she_zhi = Object.assign(ge_qu_lie_biao_she_zhi, she_zhi_2)
  bao_cun_ge_qu_lie_biao_she_zhi_jie_liu()
}

export const getLeaderboardSetting = async() => {
  // eslint-disable-next-line require-atomic-updates
  pai_hang_bang_she_zhi ??= await getData(pai_hang_bang_she_zhi_jian_ming) ?? { ...DEFAULT_SETTING.leaderboard }
  return { ...pai_hang_bang_she_zhi }
}
export const saveLeaderboardSetting = async(she_zhi: Partial<typeof DEFAULT_SETTING['leaderboard']>) => {
  if (!pai_hang_bang_she_zhi) await getLeaderboardSetting()
  pai_hang_bang_she_zhi = Object.assign(pai_hang_bang_she_zhi, she_zhi)
  bao_cun_pai_hang_bang_she_zhi_jie_liu()
}

export const getViewPrevState = async() => {
  return (await getData<{ id: NAV_ID_Type }>(shi_tu_shang_yi_zhuang_tai_jian_ming)) ?? { ...DEFAULT_SETTING.viewPrevState }
}
export const saveViewPrevState = (zhuang_tai: { id: NAV_ID_Type }) => {
  bao_cun_shi_tu_shang_yi_zhuang_tai_jie_liu(zhuang_tai)
}


const biao_shi_bian_liang_fix_zheng_ze = /\.0$/
/**
 * 获取用户列表
 */
export const getUserLists = async(): Promise<LX.List.UserListInfo[]> => {
  const lie_biao_4 = await getData<LX.List.UserListInfo[]>(yong_hu_lie_biao_jian_ming) ?? []
  for (const xin_xi_5 of lie_biao_4) {
    // 兼容v2.3.0之前版本PC端插入数字类型的ID导致其意外在末尾追加 .0 的问题
    if (xin_xi_5.sourceListId?.endsWith?.('.0')) {
      xin_xi_5.sourceListId = xin_xi_5.sourceListId.replace(biao_shi_bian_liang_fix_zheng_ze, '')
    }
  }
  return lie_biao_4
}

/**
 * 保存用户列表
 * @param lie_biao_xin_xi
 */
export const saveUserList = async(lie_biao_xin_xi: LX.List.UserListInfo[]) => {
  await saveData(yong_hu_lie_biao_jian_ming, lie_biao_xin_xi)
}

/**
 * 获取列表内歌曲
 * @param lie_biao_shi 列表id
 * @returns
 */
export const getListMusics = async(lie_biao_shi: string): Promise<LX.Music.MusicInfo[]> => {
  const lie_biao_3 = await getData<LX.Music.MusicInfo[]>(lie_biao_qian_zhui + lie_biao_shi)
  return lie_biao_3 ?? []
}

/**
 * 保存列表内歌曲
 * @param lie_biao_shu_ju 列表数据
 */
export const saveListMusics = async(lie_biao_shu_ju: Array<{ id: string, musics: LX.Music.MusicInfo[] }>) => {
  if (lie_biao_shu_ju.length > 1) {
    await saveDataMultiple(lie_biao_shu_ju.map(lie_biao_2 => ([lie_biao_qian_zhui + lie_biao_2.id, lie_biao_2.musics])))
  } else {
    const lie_biao = lie_biao_shu_ju[0]
    await saveData(lie_biao_qian_zhui + lie_biao.id, lie_biao.musics)
  }
}

/**
 * 移除歌曲列表
 * @param biao_shi_zu_2
 */
export const removeListMusics = async(biao_shi_zu_2: string[]): Promise<void> => {
  if (biao_shi_zu_2.length > 1) {
    await removeDataMultiple(biao_shi_zu_2.map(biao_shi_6 => {
      // delete global.lx.listScrollPosition[id]
      // delete global.lx.listSort[id]
      return lie_biao_qian_zhui + biao_shi_6
    }))
  } else {
    await removeData(lie_biao_qian_zhui + biao_shi_zu_2[0])
  }
  // await saveData(listSortPrefix, global.lx.listSort)
  // delaySaveListScrollPosition(global.lx.listScrollPosition)
}

export const qualitys = ['128k', '320k', 'flac', 'flac24bit']
const gou_jian_di_zhi_nei_cun_jian = (qu_mu_id: string, lei_xing: string, yin_yuan_biao_shi = '') =>
  yin_yuan_biao_shi ? `${storageDataPrefix.musicUrl}${qu_mu_id}_${lei_xing}__${yin_yuan_biao_shi}` : `${storageDataPrefix.musicUrl}${qu_mu_id}_${lei_xing}`

const jie_xi_ci_pan_di_zhi_ji_lu = (yuan_shi: unknown, yin_yuan_biao_shi = ''): string => {
  if (!yuan_shi) return ''
  if (typeof yuan_shi == 'string') {
    // 兼容旧版未携带 TTL 的纯字符串记录，仅在未指定 apiId 时读取
    return yin_yuan_biao_shi ? '' : yuan_shi
  }
  if (typeof yuan_shi == 'object' && yuan_shi != null) {
    const ji_lu = yuan_shi as { url?: unknown, expiresAt?: unknown, apiId?: unknown }
    if (typeof ji_lu.url != 'string' || !ji_lu.url) return ''
    if (typeof ji_lu.expiresAt == 'number' && ji_lu.expiresAt <= Date.now()) return ''
    if (yin_yuan_biao_shi && typeof ji_lu.apiId == 'string' && ji_lu.apiId && ji_lu.apiId !== yin_yuan_biao_shi) return ''
    return ji_lu.url
  }
  return ''
}

export const hasMusicUrlByMusic = async(yin_yue_xin_xi_10: LX.Music.MusicInfo, yin_yuan_biao_shi = '') => {
  return qualitys.some(cha_xun_3 => !!yin_yue_di_zhi_nei_cun_huan_cun.get(gou_jian_di_zhi_nei_cun_jian(yin_yue_xin_xi_10.id, cha_xun_3, yin_yuan_biao_shi))) ||
    getDataMultiple(qualitys.map(cha_xun_2 => `${storageDataPrefix.musicUrl}${yin_yue_xin_xi_10.id}_${cha_xun_2}`)).then((di_zhi_zu) => {
      let ming_zhong = false
      for (const [jian_ming_12, di_zhi_5] of di_zhi_zu) {
        const you_xiao = jie_xi_ci_pan_di_zhi_ji_lu(di_zhi_5, yin_yuan_biao_shi)
        if (you_xiao) {
          ming_zhong = true
          const lei_xing_hou_zhui = jian_ming_12.slice(`${storageDataPrefix.musicUrl}${yin_yue_xin_xi_10.id}_`.length)
          yin_yue_di_zhi_nei_cun_huan_cun.set(gou_jian_di_zhi_nei_cun_jian(yin_yue_xin_xi_10.id, lei_xing_hou_zhui, yin_yuan_biao_shi), you_xiao)
        }
      }
      return ming_zhong
    })
}
export const clearMusicUrlByMusic = async(yin_yue_xin_xi_9: LX.Music.MusicInfo) => {
  const qian_zhui = `${storageDataPrefix.musicUrl}${yin_yue_xin_xi_9.id}_`
  yin_yue_di_zhi_nei_cun_huan_cun.removeByPrefix(qian_zhui)
  const quan_bu_jian = (await getAllKeys()).filter(jian => jian.startsWith(qian_zhui))
  const jiu_jian = qualitys.map(cha_xun => `${qian_zhui}${cha_xun}`)
  await removeDataMultiple(Array.from(new Set([...quan_bu_jian, ...jiu_jian])))
}
export const getMusicUrl = async(yin_yue_xin_xi_8: LX.Music.MusicInfo, lei_xing_3: LX.Quality, yin_yuan_biao_shi = '') => {
  const nei_cun_jian = gou_jian_di_zhi_nei_cun_jian(yin_yue_xin_xi_8.id, lei_xing_3, yin_yuan_biao_shi)
  const nei_cun_di_zhi = yin_yue_di_zhi_nei_cun_huan_cun.get(nei_cun_jian)
  if (nei_cun_di_zhi) return nei_cun_di_zhi
  const ci_pan_jian = yin_yuan_biao_shi
    ? `${storageDataPrefix.musicUrl}${yin_yue_xin_xi_8.id}_${lei_xing_3}_${yin_yuan_biao_shi}`
    : `${storageDataPrefix.musicUrl}${yin_yue_xin_xi_8.id}_${lei_xing_3}`
  const yuan_shi = await getData<unknown>(ci_pan_jian)
  let di_zhi_3 = jie_xi_ci_pan_di_zhi_ji_lu(yuan_shi, yin_yuan_biao_shi)
  if (!di_zhi_3 && yin_yuan_biao_shi) {
    const jiu_yuan_shi = await getData<unknown>(`${storageDataPrefix.musicUrl}${yin_yue_xin_xi_8.id}_${lei_xing_3}`)
    di_zhi_3 = jie_xi_ci_pan_di_zhi_ji_lu(jiu_yuan_shi, yin_yuan_biao_shi)
  }
  if (di_zhi_3) yin_yue_di_zhi_nei_cun_huan_cun.set(nei_cun_jian, di_zhi_3)
  return di_zhi_3
}
export const hasMusicUrlMemoryCache = (yin_yue_xin_xi_7: LX.Music.MusicInfo, lei_xing_2: LX.Quality, yin_yuan_biao_shi = '') => {
  return !!yin_yue_di_zhi_nei_cun_huan_cun.get(gou_jian_di_zhi_nei_cun_jian(yin_yue_xin_xi_7.id, lei_xing_2, yin_yuan_biao_shi))
}
export const saveMusicUrl = async(yin_yue_xin_xi_6: LX.Music.MusicInfo, lei_xing: LX.Quality, di_zhi_2: string, yin_yuan_biao_shi = '') => {
  const nei_cun_jian = gou_jian_di_zhi_nei_cun_jian(yin_yue_xin_xi_6.id, lei_xing, yin_yuan_biao_shi)
  const ci_pan_jian = yin_yuan_biao_shi
    ? `${storageDataPrefix.musicUrl}${yin_yue_xin_xi_6.id}_${lei_xing}_${yin_yuan_biao_shi}`
    : `${storageDataPrefix.musicUrl}${yin_yue_xin_xi_6.id}_${lei_xing}`
  yin_yue_di_zhi_nei_cun_huan_cun.set(nei_cun_jian, di_zhi_2)
  await saveData(ci_pan_jian, {
    url: di_zhi_2,
    apiId: yin_yuan_biao_shi,
    expiresAt: Date.now() + yin_yue_di_zhi_ci_pan_ttl_hao_miao,
  })
}
export const clearMusicUrl = async(jian_ming_zu_7?: string[]) => {
  if (!jian_ming_zu_7) jian_ming_zu_7 = (await getAllKeys()).filter(jian_ming_8 => jian_ming_8.startsWith(storageDataPrefix.musicUrl))
  for (const jian_ming_7 of jian_ming_zu_7) yin_yue_di_zhi_nei_cun_huan_cun.removeByPrefix(jian_ming_7)
  await removeDataMultiple(jian_ming_zu_7)
}

export const getLyric = async(yin_yue_xin_xi_5: LX.Music.MusicInfo) => getData<LX.Music.LyricInfo>(`${storageDataPrefix.lyric}${yin_yue_xin_xi_5.id}`).then(ge_ci_xin_xi_5 => ge_ci_xin_xi_5 ?? { lyric: '' })
export const saveLyric = async(yin_yue_xin_xi_4: LX.Music.MusicInfo, ge_ci_xin_xi_4: LX.Music.LyricInfo) => saveData(`${storageDataPrefix.lyric}${yin_yue_xin_xi_4.id}`, ge_ci_xin_xi_4)
export const clearLyric = async(jian_ming_zu_6?: string[]) => {
  if (!jian_ming_zu_6) jian_ming_zu_6 = (await getAllKeys()).filter(jian_ming_6 => jian_ming_6.startsWith(storageDataPrefix.lyric))
  await removeDataMultiple(jian_ming_zu_6)
}
export const saveEditedLyric = async(yin_yue_xin_xi_3: LX.Music.MusicInfo, ge_ci_xin_xi_3: LX.Music.LyricInfo) => saveData(`${storageDataPrefix.lyric}${yin_yue_xin_xi_3.id}_edited`, ge_ci_xin_xi_3)
export const clearEditedLyric = async(yin_yue_xin_xi_2?: LX.Music.MusicInfo) => {
  if (yin_yue_xin_xi_2) return removeData(`${storageDataPrefix.lyric}${yin_yue_xin_xi_2.id}_edited`)
  let jian_ming_zu_5 = (await getAllKeys()).filter(jian_ming_5 => jian_ming_5.startsWith(storageDataPrefix.lyric) && jian_ming_5.endsWith('_edited'))
  await removeDataMultiple(jian_ming_zu_5)
}
export const getPlayerLyric = async(yin_yue_xin_xi: LX.Music.MusicInfo): Promise<LX.Player.LyricInfo> => {
  return getDataMultiple([
    `${storageDataPrefix.lyric}${yin_yue_xin_xi.id}`,
    `${storageDataPrefix.lyric}${yin_yue_xin_xi.id}_edited`,
  ]).then(([ge_ci_xin_xi_2, ge_ci_xin_xi_yi_bian_ji]) => {
    const ge_ci_xin_xi: LX.Music.LyricInfo = ge_ci_xin_xi_yi_bian_ji[1] as LX.Music.LyricInfo | null ?? {
      lyric: '',
    }
    let yuan_shi_ge_ci_xin_xi: LX.Music.LyricInfo = ge_ci_xin_xi_2[1] as LX.Music.LyricInfo | null ?? {
      lyric: '',
    }
    return ge_ci_xin_xi.lyric ? {
      ...ge_ci_xin_xi,
      rawlrcInfo: yuan_shi_ge_ci_xin_xi,
    } : {
      ...yuan_shi_ge_ci_xin_xi,
      rawlrcInfo: yuan_shi_ge_ci_xin_xi,
    }
  })
}

export const getOtherSource = async(biao_shi_5: string) => getData<LX.Music.MusicInfoOnline[]>(`${storageDataPrefix.musicOtherSource}${biao_shi_5}`).then((di_zhi) => di_zhi ?? [])
export const saveOtherSource = async(biao_shi_4: string, lai_yuan_xin_xi: LX.Music.MusicInfoOnline[]) => saveData(`${storageDataPrefix.musicOtherSource}${biao_shi_4}`, lai_yuan_xin_xi)
export const clearOtherSource = async(jian_ming_zu_4?: string[]) => {
  if (!jian_ming_zu_4) jian_ming_zu_4 = (await getAllKeys()).filter(jian_ming_4 => jian_ming_4.startsWith(storageDataPrefix.musicOtherSource))
  await removeDataMultiple(jian_ming_zu_4)
}

/**
 * 获取不喜欢列表信息
 * @returns 不喜欢列表信息
 */
export const getDislikeListRules = async() => {
  return await getData<string>(bu_xi_huan_lie_biao_qian_zhui) ?? ''
}
/**
 * 保存列表信息
 * @param gui_ze_zu 规则信息
 */
export const saveDislikeListRules = async(gui_ze_zu: string) => {
  await saveData(bu_xi_huan_lie_biao_qian_zhui, gui_ze_zu)
}

// export const clearMusicUrlAndLyric = async() => {
//   let keys = (await getAllKeys()).filter(key => key.startsWith(storageDataPrefix.musicUrl) || key.startsWith(storageDataPrefix.lyric))
//   await removeDataMultiple(keys)
// }

export const getMetaCache = async() => {
  const jian_ming_zu_3 = await getAllKeys()
  const xin_xi_4 = {
    otherSourceKeys: [] as string[],
    // musicUrlKeys: [] as string[],
    lyricKeys: [] as string[],
  }

  for (const jian_ming_3 of jian_ming_zu_3) {
    if (jian_ming_3.startsWith(storageDataPrefix.musicOtherSource)) xin_xi_4.otherSourceKeys.push(jian_ming_3)
    else if (jian_ming_3.startsWith(storageDataPrefix.lyric)) xin_xi_4.lyricKeys.push(jian_ming_3)
  }

  return xin_xi_4
}

export const savePlayInfo = async(bo_fang_xin_xi: LX.Player.SavedPlayInfo) => {
  return saveData(bo_fang_xin_xi_cun_chu_jian_ming, bo_fang_xin_xi)
}
// 获取上次关闭时的当前歌曲播放信息
export const getPlayInfo = async() => {
  return getData<LX.Player.SavedPlayInfo | null>(bo_fang_xin_xi_cun_chu_jian_ming)
}

let xuan_zhong_bian_liang_managed_wen_jian_jia: string | null = ''
export const setSelectedManagedFolder = async(zi_yuan_zhi_2: string) => {
  xuan_zhong_bian_liang_managed_wen_jian_jia = zi_yuan_zhi_2
  return saveData(xuan_zhong_bian_liang_managed_wen, zi_yuan_zhi_2)
}
export const getSelectedManagedFolder = async() => {
  if (xuan_zhong_bian_liang_managed_wen_jian_jia != '') return xuan_zhong_bian_liang_managed_wen_jian_jia
  let zi_yuan_zhi = await getData<string>(xuan_zhong_bian_liang_managed_wen)
  if (xuan_zhong_bian_liang_managed_wen_jian_jia != zi_yuan_zhi) xuan_zhong_bian_liang_managed_wen_jian_jia = zi_yuan_zhi
  return xuan_zhong_bian_liang_managed_wen_jian_jia
}

export const getSyncAuthKey = async(fu_wu_duan_biao_shi_2: string) => {
  const jian_ming_zu_2 = await getData<Record<string, LX.Sync.KeyInfo>>(tong_bu_ren_zheng_jian_ming_qian_zhui)
  if (!jian_ming_zu_2) return null
  return jian_ming_zu_2[fu_wu_duan_biao_shi_2] ?? null
}
export const setSyncAuthKey = async(fu_wu_duan_biao_shi: string, xin_xi_3: LX.Sync.KeyInfo) => {
  let jian_ming_zu = await getData<Record<string, LX.Sync.KeyInfo>>(tong_bu_ren_zheng_jian_ming_qian_zhui) ?? {}
  jian_ming_zu[fu_wu_duan_biao_shi] = xin_xi_3
  await saveData(tong_bu_ren_zheng_jian_ming_qian_zhui, jian_ming_zu)
}

let tong_bu_zhu_ji_xin_xi: string
export const getSyncHost = async() => {
  if (tong_bu_zhu_ji_xin_xi === undefined) {
    // eslint-disable-next-line require-atomic-updates
    tong_bu_zhu_ji_xin_xi = await getData(tong_bu_zhu_ji_qian_zhui) ?? ''

    // 清空1.0.0之前版本的同步主机
    if (typeof tong_bu_zhu_ji_xin_xi == 'object') tong_bu_zhu_ji_xin_xi = ''
  }
  return tong_bu_zhu_ji_xin_xi
}
export const setSyncHost = async(zhu_ji_2: string) => {
  // let hostInfo = await getData(syncHostPrefix) || {}
  // hostInfo.host = host
  // hostInfo.port = port
  tong_bu_zhu_ji_xin_xi = zhu_ji_2
  await saveData(tong_bu_zhu_ji_qian_zhui, tong_bu_zhu_ji_xin_xi)
}
let tong_bu_zhu_ji_li_shi_2: string[]
export const getSyncHostHistory = async() => {
  if (tong_bu_zhu_ji_li_shi_2 === undefined) {
    // eslint-disable-next-line require-atomic-updates
    tong_bu_zhu_ji_li_shi_2 = await getData(tong_bu_zhu_ji_li_shi_qian_zhui) ?? []

    // 清空1.0.0之前版本的同步历史
    if (tong_bu_zhu_ji_li_shi_2.length && typeof tong_bu_zhu_ji_li_shi_2[0] !== 'string') tong_bu_zhu_ji_li_shi_2 = []
  }
  return tong_bu_zhu_ji_li_shi_2
}
export const addSyncHostHistory = async(zhu_ji: string) => {
  let tong_bu_zhu_ji_li_shi = await getSyncHostHistory()
  if (tong_bu_zhu_ji_li_shi.some(gao_du => gao_du == zhu_ji)) return
  tong_bu_zhu_ji_li_shi.unshift(zhu_ji)
  if (tong_bu_zhu_ji_li_shi.length > 20) tong_bu_zhu_ji_li_shi = tong_bu_zhu_ji_li_shi.slice(0, 20) // 最多存储20个
  await saveData(tong_bu_zhu_ji_li_shi_qian_zhui, tong_bu_zhu_ji_li_shi)
}
export const removeSyncHostHistory = async(suo_yin: number) => {
  tong_bu_zhu_ji_li_shi_2.splice(suo_yin, 1)
  await saveData(tong_bu_zhu_ji_li_shi_qian_zhui, tong_bu_zhu_ji_li_shi_2)
}

let yong_hu_jie_kou_zu: LX.UserApi.UserApiInfo[] = []
export const getUserApiList = async(): Promise<LX.UserApi.UserApiInfo[]> => {
  yong_hu_jie_kou_zu = await getData<LX.UserApi.UserApiInfo[]>(yong_hu_jie_kou_qian_zhui) ?? []

  // 移除 1.7.1 及之前版本的脚本数据被意外存储到列表中的问题
  let yi_geng_xin = false
  for (const xin_xi_2 of yong_hu_jie_kou_zu) {
    if ((xin_xi_2 as LX.UserApi.UserApiInfo & { script?: string }).script != null) {
      delete (xin_xi_2 as LX.UserApi.UserApiInfo & { script?: string }).script
      yi_geng_xin = true
    }
  }
  if (yi_geng_xin) void saveData(yong_hu_jie_kou_qian_zhui, yong_hu_jie_kou_zu)

  return [...BUILTIN_USER_APIS.map(tiao_mu_2 => ({ ...tiao_mu_2 })), ...yong_hu_jie_kou_zu.filter(jie_kou_4 => !isBuiltinUserApiId(jie_kou_4.id))]
}
export const getUserApiScript = async(biao_shi_3: string): Promise<string> => {
  const nei_zhi_jiao_ben = getBuiltinUserApiScript(biao_shi_3)
  if (nei_zhi_jiao_ben) return nei_zhi_jiao_ben
  const jiao_ben_2 = await getData<string>(`${yong_hu_jie_kou_qian_zhui}${biao_shi_3}`) ?? ''
  return jiao_ben_2
}

const xin_xi_ming_cheng_zu = {
  name: 24,
  description: 36,
  author: 56,
  homepage: 1024,
  version: 36,
} as const
type INFO_NAMES_Type = typeof xin_xi_ming_cheng_zu
const pi_pei_xin_xi = (jiao_ben_xin_xi_2: string) => {
  const xin_xi_shu_zu = jiao_ben_xin_xi_2.split(/\r?\n/)
  const zheng_ze = /^\s?\*\s?@(\w+)\s(.+)$/
  const xin_xi_zu: Partial<Record<keyof typeof xin_xi_ming_cheng_zu, string>> = {}
  for (const xin_xi of xin_xi_shu_zu) {
    const jie_guo_2 = zheng_ze.exec(xin_xi)
    if (!jie_guo_2) continue
    const jian_ming_2 = jie_guo_2[1] as keyof typeof xin_xi_ming_cheng_zu
    if (xin_xi_ming_cheng_zu[jian_ming_2] == null) continue
    xin_xi_zu[jian_ming_2] = jie_guo_2[2].trim()
  }

  for (const [jian_ming, chang_du] of Object.entries(xin_xi_ming_cheng_zu) as Array<{ [K in keyof INFO_NAMES_Type]: [K, INFO_NAMES_Type[K]] }[keyof INFO_NAMES_Type]>) {
    xin_xi_zu[jian_ming] ||= ''
    if (xin_xi_zu[jian_ming] == null) xin_xi_zu[jian_ming] = ''
    else if (xin_xi_zu[jian_ming].length > chang_du) xin_xi_zu[jian_ming] = xin_xi_zu[jian_ming].substring(0, chang_du) + '...'
  }

  return xin_xi_zu as Record<keyof typeof xin_xi_ming_cheng_zu, string>
}
export const addUserApi = async(jiao_ben: string): Promise<LX.UserApi.UserApiInfo> => {
  const jie_guo = /^\/\*[\S|\s]+?\*\//.exec(jiao_ben)
  if (!jie_guo) throw new Error(global.i18n.t('user_api_add_failed_tip'))

  let jiao_ben_xin_xi = pi_pei_xin_xi(jie_guo[0])

  jiao_ben_xin_xi.name ||= `user_api_${new Date().toLocaleString()}`
  const jie_kou_xin_xi: LX.UserApi.UserApiInfo = {
    id: `user_api_${Math.random().toString().substring(2, 5)}_${Date.now()}`,
    ...jiao_ben_xin_xi,
    allowShowUpdateAlert: true,
  }
  yong_hu_jie_kou_zu.push(jie_kou_xin_xi)
  await saveDataMultiple([
    [yong_hu_jie_kou_qian_zhui, yong_hu_jie_kou_zu],
    [`${yong_hu_jie_kou_qian_zhui}${jie_kou_xin_xi.id}`, jiao_ben],
  ])
  return jie_kou_xin_xi
}
export const removeUserApi = async(biao_shi_zu: string[]) => {
  await getUserApiList()
  const bian_liang_removable_biao_shi_zu = new Set(biao_shi_zu.filter(biao_shi_2 => !isBuiltinUserApiId(biao_shi_2)))
  const bian_liang_removed_biao_shi_zu: string[] = []
  yong_hu_jie_kou_zu = yong_hu_jie_kou_zu.filter(jie_kou_3 => {
    if (!bian_liang_removable_biao_shi_zu.has(jie_kou_3.id)) return true
    bian_liang_removed_biao_shi_zu.push(`${yong_hu_jie_kou_qian_zhui}${jie_kou_3.id}`)
    return false
  })
  await saveData(yong_hu_jie_kou_qian_zhui, yong_hu_jie_kou_zu)
  if (bian_liang_removed_biao_shi_zu.length) await removeDataMultiple(bian_liang_removed_biao_shi_zu)
  return [...BUILTIN_USER_APIS.map(tiao_mu => ({ ...tiao_mu })), ...yong_hu_jie_kou_zu.filter(jie_kou_2 => !isBuiltinUserApiId(jie_kou_2.id))]
}
export const setUserApiAllowShowUpdateAlert = async(biao_shi: string, qi_yong: boolean) => {
  const mu_biao_jie_kou = yong_hu_jie_kou_zu?.find(jie_kou => jie_kou.id == biao_shi)
  if (!mu_biao_jie_kou) return
  mu_biao_jie_kou.allowShowUpdateAlert = qi_yong
  await saveData(yong_hu_jie_kou_qian_zhui, yong_hu_jie_kou_zu)
}

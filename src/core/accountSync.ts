import { ALL_SYNC_DOMAINS, mergeSnapshot, normalizeServerUrl, sanitizeSettingsForSync } from '../../shared/sync'
import type { PlaylistsDomainData, PreferencesDomainData, RecentTracksDomainData, SettingsDomainData, SyncConflictStrategy, SyncDomain, SyncDomainMeta, SyncSnapshot, UserApisDomainData } from '../../shared/sync/types'
import { accountClient, type AccountSession } from '@/utils/accountClient'
import { getAllKeys, getData, removeData, saveData, saveDataMultiple } from '@/plugins/storage'
import { LIST_IDS, storageDataPrefix as cun_chu_qian_zhui } from '@/config/constant'
import { removeMusicList, setUserLists } from '@/utils/listManage'
import { getListMusics, overwriteList, overwriteListMusics } from '@/core/list'
import listState from '@/store/list/state'
import listAction from '@/store/list/action'
import settingState from '@/store/setting/state'
import { state as userApiState } from '@/store/userApi/state'
import { setUserApiList } from '@/store/userApi/action'
import { updateSetting, setFontSize } from '@/core/common'
import { getDislikeListRules, getUserApiList } from '@/utils/data'
import { BUILTIN_USER_API_ID, isBuiltinUserApiId } from '@/config/builtinUserApi'
import { setApiSource } from '@/core/apiSource'
import apiSourceInfo from '@/utils/musicSdk/api-source-info'
import { getRecommendationFeedback, saveRecommendationFeedback } from '@/core/music/recommendationFeedback'

let dang_qian_hui_hua: AccountSession | null = null
let yi_chu_shi_hua = false
let zheng_zai_hui_xie = false
let tui_ge_qu_ding_shi_qi: ReturnType<typeof setTimeout> | null = null
let tong_bu_suo: Promise<void> | null = null
interface AccountSyncConfig { autoSync: boolean, enabledDomains: SyncDomain[], conflictStrategy: SyncConflictStrategy }
let tong_bu_pei_zhi: AccountSyncConfig = { autoSync: true, enabledDomains: [...ALL_SYNC_DOMAINS], conflictStrategy: 'merge' }
let ge_yu_ban_ben: Partial<Record<SyncDomain, SyncDomainMeta>> = {}
let shang_ci_tong_bu_shi_jian: number | null = null
const qing_chu_hui_hua = () => { dang_qian_hui_hua = null }
const tong_zhi_geng_xin = () => { global.state_event.accountSyncUpdated() }
const huo_qu_zhang_hao_zhuang_tai = async() => import('@/store/account/state')
const bao_cun_tong_bu_zhuang_tai = async() => saveData(cun_chu_qian_zhui.accountSyncState, { ...tong_bu_pei_zhi, versions: ge_yu_ban_ben, lastSyncAt: shang_ci_tong_bu_shi_jian, serverUrl: (await huo_qu_zhang_hao_zhuang_tai()).default.serverUrl })

const mei_pi_shu_liang = 8
const pi_liang_zhi_xing = async<T, R>(shu_ju: readonly T[], zhi_xing: (xiang: T) => Promise<R>) => {
  const jie_guo: R[] = []
  for (let qi_dian = 0; qi_dian < shu_ju.length; qi_dian += mei_pi_shu_liang) {
    const ben_pi = shu_ju.slice(qi_dian, qi_dian + mei_pi_shu_liang)
    jie_guo.push(...await Promise.all(ben_pi.map(zhi_xing)))
  }
  return jie_guo
}

// 存储层会串行调度写操作，直接分批提交以减少跨桥调用。
const fen_pi_bao_cun = async(shu_ju: Map<string, unknown>) => {
  const tiao_mu = [...shu_ju]
  for (let qi_dian = 0; qi_dian < tiao_mu.length; qi_dian += mei_pi_shu_liang) {
    await saveDataMultiple(tiao_mu.slice(qi_dian, qi_dian + mei_pi_shu_liang))
  }
}

export const collectLocalSnapshot = async(tong_bu_yu: SyncDomain[] = tong_bu_pei_zhi.enabledDomains): Promise<SyncSnapshot> => {
  const du_qu = async<T>(cun_chu_jian: string, mo_ren_zhi: T): Promise<T> => (await getData<T>(cun_chu_jian) ?? mo_ren_zhi)
  const jie_guo: SyncSnapshot = {}
  const dang_qian_shi_jian = Date.now()
  if (tong_bu_yu.includes('playlists')) {
    const zi_jian_ge_dan = [...listState.userList] as unknown as PlaylistsDomainData['userList']
    const ge_dan_biao_shi = ['default', 'love', 'temp', ...listState.userList.map(tiao_mu => tiao_mu.id)]
    const ge_dan_qu_mu = Object.fromEntries(await pi_liang_zhi_xing(ge_dan_biao_shi, async biao_shi => [biao_shi, await getListMusics(biao_shi)] as const))
    const tong_bu_qu_mu = ge_dan_qu_mu as unknown as PlaylistsDomainData['lists']
    const ge_dan_feng_mian = await du_qu<PlaylistsDomainData['playlistCovers']>('musicplus_playlist_covers', {})
    const ge_dan_shu_ju: PlaylistsDomainData = { userList: zi_jian_ge_dan, lists: tong_bu_qu_mu, playlistCovers: ge_dan_feng_mian, updatedAt: dang_qian_shi_jian }
    jie_guo.playlists = ge_dan_shu_ju
  }
  if (tong_bu_yu.includes('recentTracks')) {
    const zui_jin_bo_fang = await du_qu<RecentTracksDomainData['recentTracks']>('musicplus_recent_tracks', [])
    const ri_qi_jian_ji_he = (await getAllKeys()).filter(cun_chu_jian => cun_chu_jian.startsWith(cun_chu_qian_zhui.listeningDay))
    const ting_ge_ri_qi = ri_qi_jian_ji_he.map(ri_qi_jian => ri_qi_jian.slice(cun_chu_qian_zhui.listeningDay.length))
    const ting_ge_ri_shu_ju = Object.fromEntries(await pi_liang_zhi_xing(ri_qi_jian_ji_he, async ri_qi_jian => [
      ri_qi_jian.slice(cun_chu_qian_zhui.listeningDay.length), await getData(ri_qi_jian),
    ] as const))
    const bo_fang_jin_du = await du_qu<RecentTracksDomainData['playProgress']>(cun_chu_qian_zhui.playInfo, null)
    const shu_ju: RecentTracksDomainData = { recentTracks: zui_jin_bo_fang, listeningDays: ting_ge_ri_qi, listeningDayData: ting_ge_ri_shu_ju, playProgress: bo_fang_jin_du, updatedAt: dang_qian_shi_jian }
    jie_guo.recentTracks = shu_ju
  }
  if (tong_bu_yu.includes('preferences')) {
    const pian_hao: PreferencesDomainData = {
      dislikeList: (await getDislikeListRules()).split('\n').filter(Boolean),
      searchHistory: await du_qu(cun_chu_qian_zhui.searchHistoryList, []),
      recommendationFeedback: await getRecommendationFeedback(),
      updatedAt: dang_qian_shi_jian,
    }
    jie_guo.preferences = pian_hao
  }
  if (tong_bu_yu.includes('userApis')) {
    const yin_yuan_lie_biao = await Promise.all(userApiState.list.filter(yin_yuan => !isBuiltinUserApiId(yin_yuan.id)).map(async yin_yuan => ({ ...yin_yuan, script: await du_qu(`${cun_chu_qian_zhui.userApi}${yin_yuan.id}`, '') })))
    const tong_bu_yin_yuan = yin_yuan_lie_biao as unknown as UserApisDomainData['apis']
    const zi_ding_yi_yin_yuan: UserApisDomainData = { apis: tong_bu_yin_yuan, selectedApiId: settingState.setting['common.apiSource'] || null, updatedAt: dang_qian_shi_jian }
    jie_guo.userApis = zi_ding_yi_yin_yuan
  }
  if (tong_bu_yu.includes('settings')) {
    const she_zhi: SettingsDomainData = { setting: sanitizeSettingsForSync(settingState.setting as unknown as Record<string, unknown>), theme: await du_qu(cun_chu_qian_zhui.theme, null), fontSize: await du_qu(cun_chu_qian_zhui.fontSize, null), updatedAt: dang_qian_shi_jian }
    jie_guo.settings = she_zhi
  }
  return jie_guo
}

export const applyMergedSnapshot = async(kuai_zhao: SyncSnapshot, tong_bu_yu: SyncDomain[] = tong_bu_pei_zhi.enabledDomains) => {
  zheng_zai_hui_xie = true
  try {
    const ge_dan_shu_ju = kuai_zhao.playlists as PlaylistsDomainData | undefined
    const zui_jin_bo_fang = kuai_zhao.recentTracks as RecentTracksDomainData | undefined
    const pian_hao = kuai_zhao.preferences as PreferencesDomainData | undefined
    const zi_ding_yi_yin_yuan = kuai_zhao.userApis as UserApisDomainData | undefined
    const she_zhi = kuai_zhao.settings as SettingsDomainData | undefined
    if (tong_bu_yu.includes('playlists') && ge_dan_shu_ju) {
      const shu_ju = ge_dan_shu_ju
      const jiu_biao_shi = new Set(listState.userList.map(tiao_mu => tiao_mu.id))
      const jiu_ge_dan = await getData<LX.List.UserListInfo[]>(cun_chu_qian_zhui.userList)
      for (const tiao_mu of jiu_ge_dan ?? []) jiu_biao_shi.add(tiao_mu.id)
      for (const cun_chu_jian of await getAllKeys()) {
        if (cun_chu_jian.startsWith(cun_chu_qian_zhui.list)) jiu_biao_shi.add(cun_chu_jian.slice(cun_chu_qian_zhui.list.length))
      }
      const zi_jian_ge_dan = shu_ju.userList as unknown as LX.List.UserListInfo[]
      const bao_liu = new Set<string>([LIST_IDS.DEFAULT, LIST_IDS.LOVE, LIST_IDS.TEMP, LIST_IDS.DOWNLOAD, ...zi_jian_ge_dan.map(tiao_mu => tiao_mu.id)])
      await saveData(cun_chu_qian_zhui.userList, zi_jian_ge_dan)
      // 歌单事件会从管理器重新写入目录，两处必须使用同一份列表。
      listAction.setUserLists(setUserLists(zi_jian_ge_dan))
      for (const [biao_shi, qu_mu] of Object.entries(shu_ju.lists)) {
        if (biao_shi === 'temp') await overwriteListMusics(biao_shi, qu_mu as unknown as LX.Music.MusicInfo[])
        else if (biao_shi === 'default') await overwriteList({ id: biao_shi, name: '试听列表', list: qu_mu } as unknown as LX.List.MyDefaultListInfoFull)
        else if (biao_shi === 'love') await overwriteList({ id: biao_shi, name: '我的收藏', list: qu_mu } as unknown as LX.List.MyLoveListInfoFull)
        else {
          const xin_xi = zi_jian_ge_dan.find(tiao_mu => tiao_mu.id === biao_shi)
          if (xin_xi) await overwriteList({ ...xin_xi, list: qu_mu } as unknown as LX.List.UserListInfoFull)
        }
      }
      await saveData('musicplus_playlist_covers', shu_ju.playlistCovers)
      for (const yi_shan_biao_shi of jiu_biao_shi) {
        if (!yi_shan_biao_shi || bao_liu.has(yi_shan_biao_shi)) continue
        await removeData(`${cun_chu_qian_zhui.list}${yi_shan_biao_shi}`)
        removeMusicList(yi_shan_biao_shi)
      }
    }
    if (tong_bu_yu.includes('recentTracks') && zui_jin_bo_fang) {
      const shu_ju = zui_jin_bo_fang
      await saveData('musicplus_recent_tracks', shu_ju.recentTracks)
      const mei_ri_ji_lu = new Map<string, unknown>()
      for (const ri_qi of shu_ju.listeningDays) {
        const dang_ri_shu_ju = shu_ju.listeningDayData?.[ri_qi]
        if (dang_ri_shu_ju != null) mei_ri_ji_lu.set(`${cun_chu_qian_zhui.listeningDay}${ri_qi}`, dang_ri_shu_ju)
      }
      await fen_pi_bao_cun(mei_ri_ji_lu)
      if (shu_ju.playProgress) await saveData(cun_chu_qian_zhui.playInfo, shu_ju.playProgress)
    }
    if (tong_bu_yu.includes('preferences') && pian_hao) {
      await global.dislike_event.dislike_data_overwrite(pian_hao.dislikeList.join('\n'))
      await saveData(cun_chu_qian_zhui.searchHistoryList, pian_hao.searchHistory)
      if (pian_hao.recommendationFeedback) await saveRecommendationFeedback(pian_hao.recommendationFeedback)
    }
    if (tong_bu_yu.includes('userApis') && zi_ding_yi_yin_yuan) {
      const yin_yuan_lie_biao = zi_ding_yi_yin_yuan.apis.filter(yin_yuan => !isBuiltinUserApiId(yin_yuan.id))
      const yin_yuan_xin_xi = yin_yuan_lie_biao.map(({ script: nei_bu_jiao_ben, ...xin_xi }) => xin_xi) as unknown as LX.UserApi.UserApiInfo[]
      const yin_yuan_jiao_ben = new Map<string, unknown>()
      for (const yin_yuan of yin_yuan_lie_biao) if (typeof yin_yuan.script === 'string') yin_yuan_jiao_ben.set(`${cun_chu_qian_zhui.userApi}${yin_yuan.id}`, yin_yuan.script)
      await fen_pi_bao_cun(yin_yuan_jiao_ben)
      await saveData(cun_chu_qian_zhui.userApi, yin_yuan_xin_xi)
      setUserApiList(await getUserApiList())
      const yi_xuan_yin_yuan_biao_shi = zi_ding_yi_yin_yuan.selectedApiId
      const ke_yong_yin_yuan = await getUserApiList()
      const shi_fou_ke_yong = Boolean(yi_xuan_yin_yuan_biao_shi) && (
        ke_yong_yin_yuan.some(yin_yuan => yin_yuan.id === yi_xuan_yin_yuan_biao_shi) ||
        apiSourceInfo.some(yin_yuan => yin_yuan.id === yi_xuan_yin_yuan_biao_shi && !yin_yuan.disabled)
      )
      setApiSource(shi_fou_ke_yong ? yi_xuan_yin_yuan_biao_shi! : BUILTIN_USER_API_ID)
    }
    if (tong_bu_yu.includes('settings') && she_zhi) {
      updateSetting(she_zhi.setting as Partial<LX.AppSetting>)
      if (she_zhi.theme != null) await saveData(cun_chu_qian_zhui.theme, she_zhi.theme)
      if (typeof she_zhi.fontSize === 'number') {
        await saveData(cun_chu_qian_zhui.fontSize, she_zhi.fontSize)
        setFontSize(she_zhi.fontSize)
      }
    }
  } finally {
    // 等待本轮回写触发的微任务事件，避免再次调度自动同步。
    await Promise.resolve()
    zheng_zai_hui_xie = false
  }
}

export const syncNow = async() => {
  if (!dang_qian_hui_hua) throw new Error('请先登录账号')
  if (tong_bu_suo) return tong_bu_suo
  const tong_bu_ren_wu = (async() => {
    const { default: zhang_hao_zhuang_tai } = await huo_qu_zhang_hao_zhuang_tai()
    zhang_hao_zhuang_tai.isSyncing = true
    zhang_hao_zhuang_tai.lastError = ''
    zhang_hao_zhuang_tai.statusMessage = '正在同步'
    tong_zhi_geng_xin()
    try {
      const tong_bu_yu = tong_bu_pei_zhi.enabledDomains
      if (!tong_bu_yu.length) {
        zhang_hao_zhuang_tai.statusMessage = '没有启用同步内容'
        return
      }
      const [ben_di_kuai_zhao, la_qu_jie_guo] = await Promise.all([collectLocalSnapshot(tong_bu_yu), accountClient.pullSnapshot(zhang_hao_zhuang_tai.serverUrl, dang_qian_hui_hua, tong_bu_yu)])
      let he_bing_kuai_zhao = mergeSnapshot(ben_di_kuai_zhao, la_qu_jie_guo.snapshot, tong_bu_pei_zhi.conflictStrategy)
      let ji_chu_ban_ben = Object.fromEntries(tong_bu_yu.map(shu_ju_yu => [shu_ju_yu, la_qu_jie_guo.domains[shu_ju_yu]?.version ?? 0]))
      let tui_ge_qu_jie_guo: Awaited<ReturnType<typeof accountClient.pushSnapshot>>
      try {
        tui_ge_qu_jie_guo = await accountClient.pushSnapshot(zhang_hao_zhuang_tai.serverUrl, dang_qian_hui_hua, { domains: he_bing_kuai_zhao, baseVersions: ji_chu_ban_ben })
      } catch (cuo_wu) {
        if (!(cuo_wu instanceof Error) || !('conflicts' in (cuo_wu as object))) throw cuo_wu
        const chong_tu = (cuo_wu as Error & { conflicts: Partial<Record<SyncDomain, { data: any, meta: SyncDomainMeta }>> }).conflicts
        const chong_tu_kuai_zhao = Object.fromEntries(Object.entries(chong_tu).map(([shu_ju_yu, tiao_mu]) => [shu_ju_yu, tiao_mu?.data])) as SyncSnapshot
        he_bing_kuai_zhao = mergeSnapshot(he_bing_kuai_zhao, chong_tu_kuai_zhao, tong_bu_pei_zhi.conflictStrategy)
        ji_chu_ban_ben = Object.fromEntries(tong_bu_yu.map(shu_ju_yu => [shu_ju_yu, chong_tu[shu_ju_yu]?.meta.version ?? la_qu_jie_guo.domains[shu_ju_yu]?.version ?? 0]))
        tui_ge_qu_jie_guo = await accountClient.pushSnapshot(zhang_hao_zhuang_tai.serverUrl, dang_qian_hui_hua, { domains: he_bing_kuai_zhao, baseVersions: ji_chu_ban_ben })
      }
      await applyMergedSnapshot(he_bing_kuai_zhao, tong_bu_yu)
      ge_yu_ban_ben = tui_ge_qu_jie_guo.domains
      shang_ci_tong_bu_shi_jian = Date.now()
      zhang_hao_zhuang_tai.domainVersions = ge_yu_ban_ben
      zhang_hao_zhuang_tai.lastSyncAt = shang_ci_tong_bu_shi_jian
      zhang_hao_zhuang_tai.statusMessage = '同步完成'
      if (dang_qian_hui_hua) await saveData(cun_chu_qian_zhui.accountSession, dang_qian_hui_hua)
      await bao_cun_tong_bu_zhuang_tai()
    } catch (cuo_wu) {
      const { default: zhang_hao_zhuang_tai } = await huo_qu_zhang_hao_zhuang_tai()
      zhang_hao_zhuang_tai.lastError = cuo_wu instanceof Error ? cuo_wu.message : '同步失败'
      zhang_hao_zhuang_tai.statusMessage = zhang_hao_zhuang_tai.lastError
      throw cuo_wu
    } finally {
      const { default: zhang_hao_zhuang_tai } = await huo_qu_zhang_hao_zhuang_tai()
      zhang_hao_zhuang_tai.isSyncing = false
      tong_zhi_geng_xin()
      tong_bu_suo = null
    }
  })()
  tong_bu_suo = tong_bu_ren_wu
  return tong_bu_ren_wu
}

export const loginAccount = async(di_zhi: string, yong_hu_ming: string, mi_ma: string) => {
  const fu_wu_qi_di_zhi = normalizeServerUrl(di_zhi)
  const ren_zheng_jie_guo = await accountClient.login(fu_wu_qi_di_zhi, { username: yong_hu_ming, password: mi_ma })
  dang_qian_hui_hua = { ...ren_zheng_jie_guo, user: ren_zheng_jie_guo.user }
  const { setAccountState: she_zhi_zhang_hao_zhuang_tai } = await import('@/store/account/action')
  she_zhi_zhang_hao_zhuang_tai({ serverUrl: fu_wu_qi_di_zhi, user: ren_zheng_jie_guo.user, isLoggedIn: true })
  await saveData(cun_chu_qian_zhui.accountSession, dang_qian_hui_hua)
  await bao_cun_tong_bu_zhuang_tai()
  void syncNow().catch(() => undefined)
}
export const registerAccount = async(di_zhi: string, yong_hu_ming: string, mi_ma: string, you_xiang?: string, xian_shi_ming?: string) => {
  const fu_wu_qi_di_zhi = normalizeServerUrl(di_zhi)
  const ren_zheng_jie_guo = await accountClient.register(fu_wu_qi_di_zhi, { username: yong_hu_ming, password: mi_ma, email: you_xiang, displayName: xian_shi_ming })
  dang_qian_hui_hua = { ...ren_zheng_jie_guo, user: ren_zheng_jie_guo.user }
  const { setAccountState: she_zhi_zhang_hao_zhuang_tai } = await import('@/store/account/action')
  she_zhi_zhang_hao_zhuang_tai({ serverUrl: fu_wu_qi_di_zhi, user: ren_zheng_jie_guo.user, isLoggedIn: true })
  await saveData(cun_chu_qian_zhui.accountSession, dang_qian_hui_hua)
  await bao_cun_tong_bu_zhuang_tai()
  void syncNow().catch(() => undefined)
}
export const logoutAccount = async() => {
  const { default: zhang_hao_zhuang_tai } = await huo_qu_zhang_hao_zhuang_tai()
  if (dang_qian_hui_hua) await accountClient.logout(zhang_hao_zhuang_tai.serverUrl, dang_qian_hui_hua).catch(() => undefined)
  await removeData(cun_chu_qian_zhui.accountSession)
  qing_chu_hui_hua()
  zhang_hao_zhuang_tai.user = null
  zhang_hao_zhuang_tai.isLoggedIn = false
  zhang_hao_zhuang_tai.statusMessage = '已退出登录'
  tong_zhi_geng_xin()
}
export const updateAccountSyncConfig = async(pei_zhi_bu_ding: Partial<typeof tong_bu_pei_zhi>) => {
  tong_bu_pei_zhi = { ...tong_bu_pei_zhi, ...pei_zhi_bu_ding }
  const { default: zhang_hao_zhuang_tai } = await huo_qu_zhang_hao_zhuang_tai()
  Object.assign(zhang_hao_zhuang_tai, tong_bu_pei_zhi)
  await bao_cun_tong_bu_zhuang_tai()
  tong_zhi_geng_xin()
}
export const testAccountServer = async(di_zhi: string) => {
  const fu_wu_qi_di_zhi = normalizeServerUrl(di_zhi)
  const jie_guo = await accountClient.checkHealth(fu_wu_qi_di_zhi)
  const { default: zhang_hao_zhuang_tai } = await huo_qu_zhang_hao_zhuang_tai()
  zhang_hao_zhuang_tai.serverUrl = fu_wu_qi_di_zhi
  await bao_cun_tong_bu_zhuang_tai()
  tong_zhi_geng_xin()
  return jie_guo
}
export const initAccountSync = async() => {
  if (yi_chu_shi_hua) return
  yi_chu_shi_hua = true
  const { default: zhang_hao_zhuang_tai } = await huo_qu_zhang_hao_zhuang_tai()
  const yi_cun_pei_zhi = await getData<any>(cun_chu_qian_zhui.accountSyncState)
  if (yi_cun_pei_zhi) {
    zhang_hao_zhuang_tai.serverUrl = yi_cun_pei_zhi.serverUrl ?? ''
    tong_bu_pei_zhi = { autoSync: yi_cun_pei_zhi.autoSync ?? true, enabledDomains: yi_cun_pei_zhi.enabledDomains ?? [...ALL_SYNC_DOMAINS], conflictStrategy: yi_cun_pei_zhi.conflictStrategy ?? 'merge' }
    ge_yu_ban_ben = yi_cun_pei_zhi.versions ?? {}
    shang_ci_tong_bu_shi_jian = yi_cun_pei_zhi.lastSyncAt ?? null
    zhang_hao_zhuang_tai.lastSyncAt = shang_ci_tong_bu_shi_jian
    zhang_hao_zhuang_tai.domainVersions = ge_yu_ban_ben
    Object.assign(zhang_hao_zhuang_tai, tong_bu_pei_zhi)
  }
  dang_qian_hui_hua = await getData<AccountSession>(cun_chu_qian_zhui.accountSession)
  if (dang_qian_hui_hua) {
    zhang_hao_zhuang_tai.user = dang_qian_hui_hua.user
    zhang_hao_zhuang_tai.isLoggedIn = true
    if (tong_bu_pei_zhi.autoSync) void syncNow().catch(() => undefined)
  }
  const an_pai_tong_bu = () => {
    if (!dang_qian_hui_hua || !tong_bu_pei_zhi.autoSync || zheng_zai_hui_xie) return
    if (tui_ge_qu_ding_shi_qi) clearTimeout(tui_ge_qu_ding_shi_qi)
    tui_ge_qu_ding_shi_qi = setTimeout(() => { void syncNow().catch(() => undefined) }, 5000)
  }
  global.state_event.on('mylistUpdated', an_pai_tong_bu)
  for (const shi_jian_ming of ['list_create', 'list_remove', 'list_update', 'list_update_position', 'list_data_overwrite', 'list_music_overwrite', 'list_music_add', 'list_music_move', 'list_music_remove', 'list_music_update', 'list_music_clear', 'list_music_update_position'] as const) {
    global.list_event.on(shi_jian_ming, async(...can_shu: unknown[]) => { if (can_shu[can_shu.length - 1] !== true) an_pai_tong_bu() })
  }
}

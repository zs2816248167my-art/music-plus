import { mergeSnapshot, normalizeServerUrl, sanitizeSettingsForSync, type SyncConflictStrategy, type SyncDomain, type SyncDomainData, type SyncSnapshot } from '../../../shared/sync'
import type { JsonStorage, Store } from './storage'
import { isBuiltinUserApiId } from './userApiSandbox'
export { DEFAULT_IMMERSIVE_CONFIG, DEFAULT_REACTIVE_VISUALS } from './storage'

const yun_xu_zhu_ti_ji = new Set(['midnight', 'aurora', 'vinyl', 'light', 'cyber'])
const bao_liu_ge_dan_biao_shi_ji = new Set(['default', 'love', 'temp'])
const ben_di_du_zhan_she_zhi_jian = [
  'serverUrl',
  'minimizeToTray',
  'playMode',
  'playQuality',
  'autoSwitchSource',
  'builtinApiEnabled',
  'disabledBuiltinApiIds',
  'downloadDir',
] as const

export class AccountSync {
  private ding_shi_qi: ReturnType<typeof setTimeout> | null = null
  private jin_xing_zhong_tong_bu: Promise<any> | null = null

  constructor(private readonly cun_chu: JsonStorage) {}

  private huo_qu_pei_zhi(): { fu_wu_di_zhi: string; hui_hua: any } {
    const dang_qian_zhuang_tai = this.cun_chu.get()
    return {
      fu_wu_di_zhi: normalizeServerUrl(String(dang_qian_zhuang_tai.setting.serverUrl ?? 'http://localhost:3000')),
      hui_hua: dang_qian_zhuang_tai.accountSession,
    }
  }

  async request(lu_jing: string, fang_fa = 'GET', qing_qiu_shu_ju?: unknown): Promise<any> {
    const { fu_wu_di_zhi, hui_hua } = this.huo_qu_pei_zhi()
    const qing_qiu_tou: Record<string, string> = { 'content-type': 'application/json' }
    if (hui_hua?.accessToken) qing_qiu_tou.authorization = `Bearer ${hui_hua.accessToken}`
    const fa_ge_qu_qing_qiu = (wan_zheng_di_zhi: string, tou_xin_xi: Record<string, string>, qing_qiu_ti?: unknown): Promise<Response> =>
      fetch(wan_zheng_di_zhi, {
        method: fang_fa,
        headers: tou_xin_xi,
        body: qing_qiu_ti === undefined ? undefined : JSON.stringify(qing_qiu_ti),
        signal: AbortSignal.timeout(15000),
      })
    let xiang_ying = await fa_ge_qu_qing_qiu(fu_wu_di_zhi + lu_jing, qing_qiu_tou, qing_qiu_shu_ju)
    if (xiang_ying.status === 401 && hui_hua?.refreshToken && lu_jing !== '/api/auth/refresh') {
      const shua_xin_xiang_ying = await fetch(fu_wu_di_zhi + '/api/auth/refresh', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ refreshToken: hui_hua.refreshToken }),
        signal: AbortSignal.timeout(15000),
      })
      if (shua_xin_xiang_ying.ok) {
        const xin_ling_pai = await shua_xin_xiang_ying.json()
        this.cun_chu.set('accountSession', { ...hui_hua, ...xin_ling_pai })
        qing_qiu_tou.authorization = `Bearer ${xin_ling_pai.accessToken}`
        xiang_ying = await fa_ge_qu_qing_qiu(fu_wu_di_zhi + lu_jing, qing_qiu_tou, qing_qiu_shu_ju)
      }
    }
    const xiang_ying_ti = await xiang_ying.json().catch(() => ({}))
    if (!xiang_ying.ok) {
      throw Object.assign(
        new Error(xiang_ying_ti.error?.message ?? `请求失败（${xiang_ying.status}）`),
        { status: xiang_ying.status, body: xiang_ying_ti },
      )
    }
    return xiang_ying_ti
  }

  snapshot(): SyncSnapshot {
    const dang_qian_zhuang_tai = this.cun_chu.get()
    const huo_qu_yu_shi_jian_chuo = (tong_bu_yu: SyncDomain): number => dang_qian_zhuang_tai.domainUpdatedAt?.[tong_bu_yu] ?? 0
    const bo_fang_jin_du = dang_qian_zhuang_tai.playProgress == null
      ? null
      : {
          ...dang_qian_zhuang_tai.playProgress,
          updatedAt: Number(dang_qian_zhuang_tai.playProgress.updatedAt ?? huo_qu_yu_shi_jian_chuo('recentTracks')),
        }
    const ke_tong_bu_she_zhi = { ...sanitizeSettingsForSync(dang_qian_zhuang_tai.setting) }
    delete ke_tong_bu_she_zhi.disabledBuiltinApiIds
    delete ke_tong_bu_she_zhi.builtinApiEnabled
    delete ke_tong_bu_she_zhi.downloadDir
    return {
      playlists: {
        userList: dang_qian_zhuang_tai.userList,
        lists: dang_qian_zhuang_tai.lists,
        playlistCovers: dang_qian_zhuang_tai.playlistCovers,
        ...(dang_qian_zhuang_tai.deletedPlaylistIds && Object.keys(dang_qian_zhuang_tai.deletedPlaylistIds).length > 0 ? { deletedPlaylistIds: { ...dang_qian_zhuang_tai.deletedPlaylistIds } } : {}),
        updatedAt: huo_qu_yu_shi_jian_chuo('playlists'),
      },
      recentTracks: {
        recentTracks: dang_qian_zhuang_tai.recentTracks,
        listeningDays: dang_qian_zhuang_tai.listeningDays,
        playProgress: bo_fang_jin_du,
        updatedAt: huo_qu_yu_shi_jian_chuo('recentTracks'),
      },
      preferences: {
        dislikeList: dang_qian_zhuang_tai.dislikeList,
        searchHistory: dang_qian_zhuang_tai.searchHistory,
        recommendationFeedback: dang_qian_zhuang_tai.recommendationFeedback,
        updatedAt: huo_qu_yu_shi_jian_chuo('preferences'),
      },
      userApis: {
        apis: dang_qian_zhuang_tai.userApis
          .filter(yin_yuan => !isBuiltinUserApiId(yin_yuan.id) && yin_yuan.builtin !== true)
          .map(yin_yuan => ({ ...yin_yuan })),
        selectedApiId: dang_qian_zhuang_tai.selectedApiId,
        updatedAt: huo_qu_yu_shi_jian_chuo('userApis'),
      },
      settings: {
        setting: ke_tong_bu_she_zhi,
        theme: yun_xu_zhu_ti_ji.has(dang_qian_zhuang_tai.theme) ? dang_qian_zhuang_tai.theme : 'light',
        fontSize: dang_qian_zhuang_tai.fontSize,
        updatedAt: huo_qu_yu_shi_jian_chuo('settings'),
      },
    }
  }

  apply(tong_bu_kuai_zhao: SyncSnapshot): void {
    const dang_qian_zhuang_tai = this.cun_chu.get()
    const geng_xin_bu_ding: Partial<Store> = {}
    for (const [tong_bu_yu, yu_shu_ju] of Object.entries(tong_bu_kuai_zhao) as [SyncDomain, SyncDomainData][]) {
      if (!yu_shu_ju) continue
      if (tong_bu_yu === 'playlists') {
        const shu_ju = yu_shu_ju as any
        const shan_chu_ge_dan_biao_shi: Record<string, number> = {}
        for (const lai_yuan of [dang_qian_zhuang_tai.deletedPlaylistIds, shu_ju.deletedPlaylistIds]) {
          if (!lai_yuan || typeof lai_yuan !== 'object') continue
          for (const [ge_dan_id, shi_jian] of Object.entries(lai_yuan)) {
            const shi_jian_chuo = Number(shi_jian)
            if (!ge_dan_id || bao_liu_ge_dan_biao_shi_ji.has(ge_dan_id) || !Number.isFinite(shi_jian_chuo) || shi_jian_chuo <= 0) continue
            shan_chu_ge_dan_biao_shi[ge_dan_id] = Math.max(shan_chu_ge_dan_biao_shi[ge_dan_id] ?? 0, shi_jian_chuo)
          }
        }
        const zi_jian_ge_dan = (shu_ju.userList ?? []).filter((ge_dan_xiang: any) => {
          if (!ge_dan_xiang) return false
          const ge_dan_id = String(ge_dan_xiang.id)
          if (bao_liu_ge_dan_biao_shi_ji.has(ge_dan_id)) return false
          const shan_chu_shi_jian = shan_chu_ge_dan_biao_shi[ge_dan_id]
          if (!shan_chu_shi_jian) return true
          const geng_xin_shi_jian = Number(ge_dan_xiang.updatedAt ?? ge_dan_xiang.createdAt ?? 0)
          if (Number.isFinite(geng_xin_shi_jian) && geng_xin_shi_jian > shan_chu_shi_jian) {
            delete shan_chu_ge_dan_biao_shi[ge_dan_id]
            return true
          }
          return false
        })
        geng_xin_bu_ding.deletedPlaylistIds = shan_chu_ge_dan_biao_shi
        geng_xin_bu_ding.userList = zi_jian_ge_dan
        const you_xiao_ge_dan_biao_shi_ji = new Set<string>([
          ...bao_liu_ge_dan_biao_shi_ji,
          ...zi_jian_ge_dan.map((ge_dan_xiang: any) => String(ge_dan_xiang.id)),
        ])
        const he_bing_qu_mu_biao = { ...dang_qian_zhuang_tai.lists, ...(shu_ju.lists ?? {}) }
        geng_xin_bu_ding.lists = Object.fromEntries(
          Object.entries(he_bing_qu_mu_biao).filter(([ge_dan_biao_shi]) => you_xiao_ge_dan_biao_shi_ji.has(ge_dan_biao_shi)),
        ) as Store['lists']
        geng_xin_bu_ding.playlistCovers = Object.fromEntries(
          Object.entries({ ...dang_qian_zhuang_tai.playlistCovers, ...(shu_ju.playlistCovers ?? {}) }).filter(
            ([ge_dan_biao_shi]) => !(ge_dan_biao_shi in shan_chu_ge_dan_biao_shi),
          ),
        ) as Store['playlistCovers']
      } else if (tong_bu_yu === 'recentTracks') {
        const shu_ju = yu_shu_ju as any
        geng_xin_bu_ding.recentTracks = shu_ju.recentTracks ?? []
        geng_xin_bu_ding.listeningDays = shu_ju.listeningDays ?? []
        geng_xin_bu_ding.playProgress = shu_ju.playProgress ?? null
      } else if (tong_bu_yu === 'preferences') {
        const shu_ju = yu_shu_ju as any
        geng_xin_bu_ding.dislikeList = shu_ju.dislikeList ?? []
        geng_xin_bu_ding.searchHistory = shu_ju.searchHistory ?? []
        geng_xin_bu_ding.recommendationFeedback = shu_ju.recommendationFeedback ?? dang_qian_zhuang_tai.recommendationFeedback
      } else if (tong_bu_yu === 'userApis') {
        const shu_ju = yu_shu_ju as any
        geng_xin_bu_ding.userApis = (shu_ju.apis ?? []).filter(
          (yin_yuan: any) => !isBuiltinUserApiId(yin_yuan.id) && yin_yuan.builtin !== true,
        )
        geng_xin_bu_ding.selectedApiId = shu_ju.selectedApiId ?? dang_qian_zhuang_tai.selectedApiId
      } else if (tong_bu_yu === 'settings') {
        const shu_ju = yu_shu_ju as any
        const yuan_duan_she_zhi = shu_ju.setting && typeof shu_ju.setting === 'object' ? shu_ju.setting : {}
        const guo_lv_hou_she_zhi = { ...yuan_duan_she_zhi }
        for (const she_zhi_jian of ben_di_du_zhan_she_zhi_jian) delete guo_lv_hou_she_zhi[she_zhi_jian]
        geng_xin_bu_ding.setting = { ...dang_qian_zhuang_tai.setting, ...guo_lv_hou_she_zhi }
        if (typeof shu_ju.theme === 'string' && yun_xu_zhu_ti_ji.has(shu_ju.theme)) geng_xin_bu_ding.theme = shu_ju.theme
        if (typeof shu_ju.fontSize === 'number') geng_xin_bu_ding.fontSize = shu_ju.fontSize
      }
    }
    if (Object.keys(geng_xin_bu_ding).length > 0) this.cun_chu.patch(geng_xin_bu_ding)
  }

  async sync(tong_bu_yu_lie_biao?: SyncDomain[], chong_tu_ce_lve: SyncConflictStrategy = 'merge'): Promise<any> {
    if (this.jin_xing_zhong_tong_bu) return this.jin_xing_zhong_tong_bu
    const mu_biao_yu_lie_biao: SyncDomain[] =
      tong_bu_yu_lie_biao && tong_bu_yu_lie_biao.length > 0
        ? tong_bu_yu_lie_biao
        : this.cun_chu.get().accountSyncState.domains
    this.jin_xing_zhong_tong_bu = this.zhi_xing_tong_bu(mu_biao_yu_lie_biao, chong_tu_ce_lve).finally(() => {
      this.jin_xing_zhong_tong_bu = null
    })
    return this.jin_xing_zhong_tong_bu
  }

  schedule(): void {
    if (this.ding_shi_qi) clearTimeout(this.ding_shi_qi)
    this.ding_shi_qi = setTimeout(() => {
      const dang_qian_zhuang_tai = this.cun_chu.get()
      if (dang_qian_zhuang_tai.accountSession && dang_qian_zhuang_tai.accountSyncState.enabled) {
        void this.sync(dang_qian_zhuang_tai.accountSyncState.domains, dang_qian_zhuang_tai.accountSyncState.strategy).catch(cuo_wu => {
          this.cun_chu.set('accountSyncState', {
            ...dang_qian_zhuang_tai.accountSyncState,
            status: 'error',
            lastError: cuo_wu instanceof Error ? cuo_wu.message : String(cuo_wu),
          })
        })
      }
    }, 5000)
  }

  private async zhi_xing_tong_bu(tong_bu_yu_lie_biao: SyncDomain[], chong_tu_ce_lve: SyncConflictStrategy): Promise<any> {
    const ben_di_kuai_zhao = this.snapshot()
    const kai_shi_yu_shi_jian = { ...(this.cun_chu.get().domainUpdatedAt ?? {}) }
    const yuan_duan = await this.request(`/api/sync/snapshot?domains=${tong_bu_yu_lie_biao.join(',')}`)
    const dai_tui_ge_qu_kuai_zhao: SyncSnapshot = {}
    for (const tong_bu_yu of tong_bu_yu_lie_biao) {
      if (ben_di_kuai_zhao[tong_bu_yu]) {
        dai_tui_ge_qu_kuai_zhao[tong_bu_yu] = mergeSnapshot(
          { [tong_bu_yu]: ben_di_kuai_zhao[tong_bu_yu] },
          { [tong_bu_yu]: yuan_duan.snapshot?.[tong_bu_yu] },
          chong_tu_ce_lve,
        )[tong_bu_yu] as any
      }
    }
    const ji_zhun_ban_ben_biao = Object.fromEntries(
      tong_bu_yu_lie_biao.map(tong_bu_yu => [tong_bu_yu, yuan_duan.domains?.[tong_bu_yu]?.version ?? 0]),
    )
    const an_quan_hui_xie = (dai_ying_yong_kuai_zhao: SyncSnapshot): boolean => {
      const zui_xin_ben_di_kuai_zhao = this.snapshot()
      const zui_xin_yu_shi_jian = this.cun_chu.get().domainUpdatedAt ?? {}
      const ying_yong_kuai_zhao: SyncSnapshot = { ...dai_ying_yong_kuai_zhao }
      let ben_di_you_xin_xie_ru = false
      for (const tong_bu_yu of tong_bu_yu_lie_biao) {
        if (chong_tu_ce_lve !== 'cloud' && (zui_xin_yu_shi_jian[tong_bu_yu] ?? 0) > (kai_shi_yu_shi_jian[tong_bu_yu] ?? 0)) {
          const he_bing = mergeSnapshot(
            { [tong_bu_yu]: zui_xin_ben_di_kuai_zhao[tong_bu_yu] },
            { [tong_bu_yu]: dai_ying_yong_kuai_zhao[tong_bu_yu] },
            chong_tu_ce_lve,
          )
          ying_yong_kuai_zhao[tong_bu_yu] = he_bing[tong_bu_yu] as any
          ben_di_you_xin_xie_ru = true
        }
      }
      this.apply(ying_yong_kuai_zhao)
      return ben_di_you_xin_xie_ru
    }
    try {
      const tui_ge_qu_jie_guo_2 = await this.request('/api/sync/snapshot', 'PUT', {
        domains: dai_tui_ge_qu_kuai_zhao,
        baseVersions: ji_zhun_ban_ben_biao,
      })
      const ben_di_you_xin_xie_ru = an_quan_hui_xie(dai_tui_ge_qu_kuai_zhao)
      this.bao_cun_tong_bu_cheng_gong(tui_ge_qu_jie_guo_2.domains)
      if (ben_di_you_xin_xie_ru) this.schedule()
      return tui_ge_qu_jie_guo_2
    } catch (cuo_wu: any) {
      if (cuo_wu.status !== 409) throw cuo_wu
      const zui_xin_yuan_duan = await this.request(`/api/sync/snapshot?domains=${tong_bu_yu_lie_biao.join(',')}`)
      const zui_xin_ben_di = this.snapshot()
      const he_bing_kuai_zhao = mergeSnapshot(zui_xin_ben_di, zui_xin_yuan_duan.snapshot, chong_tu_ce_lve)
      const chong_shi_yu_shu_ju = Object.fromEntries(
        tong_bu_yu_lie_biao.filter(tong_bu_yu => he_bing_kuai_zhao[tong_bu_yu]).map(tong_bu_yu => [tong_bu_yu, he_bing_kuai_zhao[tong_bu_yu]]),
      )
      const tui_ge_qu_jie_guo = await this.request('/api/sync/snapshot', 'PUT', {
        domains: chong_shi_yu_shu_ju,
        baseVersions: Object.fromEntries(tong_bu_yu_lie_biao.map(tong_bu_yu => [tong_bu_yu, zui_xin_yuan_duan.domains?.[tong_bu_yu]?.version ?? 0])),
      })
      const ben_di_you_xin_xie_ru = an_quan_hui_xie(he_bing_kuai_zhao)
      this.bao_cun_tong_bu_cheng_gong({ ...zui_xin_yuan_duan.domains, ...tui_ge_qu_jie_guo.domains })
      if (ben_di_you_xin_xie_ru) this.schedule()
      return tui_ge_qu_jie_guo
    }
  }

  private bao_cun_tong_bu_cheng_gong(yu_yuan_shu_ju_biao: Record<string, any>): void {
    const tong_bu_zhuang_tai = this.cun_chu.get().accountSyncState
    const ban_ben_biao = { ...(tong_bu_zhuang_tai.versions ?? {}) }
    for (const [tong_bu_yu, yuan_shu_ju] of Object.entries(yu_yuan_shu_ju_biao ?? {})) {
      ban_ben_biao[tong_bu_yu] = Number(yuan_shu_ju?.version ?? yuan_shu_ju ?? 0)
    }
    this.cun_chu.set('accountSyncState', {
      ...tong_bu_zhuang_tai,
      status: 'success',
      lastSyncAt: Date.now(),
      versions: ban_ben_biao,
    })
  }
}

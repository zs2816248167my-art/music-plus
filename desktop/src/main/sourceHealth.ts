import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'

export interface SourceHealthRecord {
  apiLatencyEwmaMs: number | null
  cdnFirstByteEwmaMs: number | null
  successCount: number
  failureCount: number
  consecutiveFailures: number
  cooldownUntil: number
  lastSuccessAt: number
  lastFailureAt: number
  updatedAt: number
}

interface ChiJiuHuaGeShi {
  version: 1
  savedAt: number
  records: Record<string, SourceHealthRecord>
}

const ewma_ping_hua_xi_shu = 0.25
const mo_ren_wei_zhi_yan_chi = 650
const yang_ben_guo_qi_hao_miao = 24 * 60 * 60 * 1000
const ban_shuai_qi_hao_miao = 6 * 60 * 60 * 1000

/**
 * 分平台内置音源冷启动先验顺序（仅作无实测样本时的初始排序参考；
 * 一旦存在实测 EWMA 样本，严格按实测健康与延迟排序，不覆盖用户自定义源）。
 */
export const PLATFORM_BUILTIN_PRIORITY: Readonly<Record<string, readonly string[]>> = {
  wy: [
    'user_api_builtin_stellarwave',
    'user_api_builtin_molan',
    'user_api_builtin_fish',
    'user_api_builtin_sixinone',
    'user_api_builtin_helloworld',
    'user_api_builtin_dialen',
  ],
  tx: [
    'user_api_builtin_sixinone',
    'user_api_builtin_fish',
    'user_api_builtin_molan',
    'user_api_builtin_stellarwave',
    'user_api_builtin_dialen',
    'user_api_builtin_helloworld',
  ],
  kw: [
    'user_api_builtin_helloworld',
    'user_api_builtin_molan',
    'user_api_builtin_dialen',
    'user_api_builtin_sixinone',
    'user_api_builtin_fish',
    'user_api_builtin_stellarwave',
  ],
  kg: [
    'user_api_builtin_fish',
    'user_api_builtin_molan',
    'user_api_builtin_sixinone',
    'user_api_builtin_dialen',
    'user_api_builtin_helloworld',
    'user_api_builtin_stellarwave',
  ],
  mg: [
    'user_api_builtin_molan',
    'user_api_builtin_fish',
    'user_api_builtin_sixinone',
    'user_api_builtin_dialen',
    'user_api_builtin_helloworld',
    'user_api_builtin_stellarwave',
  ],
}

export const getBuiltinPriorityIndex = (ping_tai: string, yin_yuan_id: string): number => {
  const shun_xu = PLATFORM_BUILTIN_PRIORITY[ping_tai]
  if (!shun_xu) return Number.POSITIVE_INFINITY
  const suo_yin = shun_xu.indexOf(yin_yuan_id)
  return suo_yin >= 0 ? suo_yin : Number.POSITIVE_INFINITY
}

const shi_nei_zhi_yin_yuan = (xiang: { id: string; builtin?: boolean }): boolean =>
  xiang.builtin === true || xiang.id.startsWith('user_api_builtin_')

const qian_zhi_yan_chi = (hao_miao: number): number => {
  if (!Number.isFinite(hao_miao) || hao_miao <= 0) return 1
  return Math.max(1, Math.min(30_000, Math.round(hao_miao)))
}

const ji_suan_ewma = (jiu_zhi: number | null, xin_yang_ben: number): number => {
  const gui_fan_zhi = qian_zhi_yan_chi(xin_yang_ben)
  if (jiu_zhi == null || !Number.isFinite(jiu_zhi)) return gui_fan_zhi
  return Math.round(jiu_zhi * (1 - ewma_ping_hua_xi_shu) + gui_fan_zhi * ewma_ping_hua_xi_shu)
}

export class SourceHealthTracker {
  private readonly ji_lu_biao = new Map<string, SourceHealthRecord>()
  private readonly chi_jiu_lu_jing?: string
  private xie_pan_ding_shi_qi: ReturnType<typeof setTimeout> | null = null

  constructor(chi_jiu_lu_jing?: string) {
    this.chi_jiu_lu_jing = chi_jiu_lu_jing
    if (chi_jiu_lu_jing) this.jia_zai_ci_pan(chi_jiu_lu_jing)
  }

  private gou_jian_jian(yin_yuan_id: string, ping_tai: string): string {
    return `${yin_yuan_id}:${ping_tai}`
  }

  private que_bao_ji_lu(yin_yuan_id: string, ping_tai: string): SourceHealthRecord {
    const jian_ming = this.gou_jian_jian(yin_yuan_id, ping_tai)
    let ji_lu = this.ji_lu_biao.get(jian_ming)
    if (!ji_lu) {
      ji_lu = {
        apiLatencyEwmaMs: null,
        cdnFirstByteEwmaMs: null,
        successCount: 0,
        failureCount: 0,
        consecutiveFailures: 0,
        cooldownUntil: 0,
        lastSuccessAt: 0,
        lastFailureAt: 0,
        updatedAt: 0,
      }
      this.ji_lu_biao.set(jian_ming, ji_lu)
    }
    return ji_lu
  }

  getRecord(yin_yuan_id: string, ping_tai: string): SourceHealthRecord | null {
    const ji_lu = this.ji_lu_biao.get(this.gou_jian_jian(yin_yuan_id, ping_tai))
    return ji_lu ? { ...ji_lu } : null
  }

  recordSuccess(yin_yuan_id: string, ping_tai: string, api_hao_miao: number, shou_bao_hao_miao?: number, xian_zai = Date.now()): void {
    const ji_lu = this.que_bao_ji_lu(yin_yuan_id, ping_tai)
    ji_lu.apiLatencyEwmaMs = ji_suan_ewma(ji_lu.apiLatencyEwmaMs, api_hao_miao)
    if (typeof shou_bao_hao_miao === 'number' && Number.isFinite(shou_bao_hao_miao) && shou_bao_hao_miao >= 0) {
      ji_lu.cdnFirstByteEwmaMs = ji_suan_ewma(ji_lu.cdnFirstByteEwmaMs, Math.max(1, shou_bao_hao_miao))
    }
    ji_lu.successCount += 1
    ji_lu.consecutiveFailures = 0
    ji_lu.cooldownUntil = 0
    ji_lu.lastSuccessAt = xian_zai
    ji_lu.updatedAt = xian_zai
    this.diao_du_xie_pan()
  }

  /**
   * 阶梯竞速中被更快的备源击败时，温和记录已实测的等待耗时，
   * 绝不增加失败次数或拉黑冷却，仅帮助动态排序在连败后自动让位给更快健康源。
   */
  recordSlowLoss(yin_yuan_id: string, ping_tai: string, yi_deng_dai_hao_miao: number, xian_zai = Date.now()): void {
    if (!Number.isFinite(yi_deng_dai_hao_miao) || yi_deng_dai_hao_miao < 350) return
    const ji_lu = this.que_bao_ji_lu(yin_yuan_id, ping_tai)
    // 观测到的只是下界耗时，以温和权重混入延迟画像
    const guan_ce_yang_ben = Math.min(3500, Math.round(yi_deng_dai_hao_miao * 1.5))
    ji_lu.apiLatencyEwmaMs = ji_suan_ewma(ji_lu.apiLatencyEwmaMs, guan_ce_yang_ben)
    ji_lu.updatedAt = xian_zai
    this.diao_du_xie_pan()
  }

  recordFailure(
    yin_yuan_id: string,
    ping_tai: string,
    xuan_xiang?: { rateLimited?: boolean; timeout?: boolean; aborted?: boolean },
    xian_zai = Date.now(),
  ): void {
    // 竞速主动取消的败者绝不计为失败，防止把正常快源误打入冷却
    if (xuan_xiang?.aborted) return
    const ji_lu = this.que_bao_ji_lu(yin_yuan_id, ping_tai)
    ji_lu.failureCount += 1
    ji_lu.consecutiveFailures += 1
    ji_lu.lastFailureAt = xian_zai
    ji_lu.updatedAt = xian_zai

    if (xuan_xiang?.timeout) {
      ji_lu.apiLatencyEwmaMs = ji_suan_ewma(ji_lu.apiLatencyEwmaMs, 4500)
    }

    if (xuan_xiang?.rateLimited) {
      ji_lu.cooldownUntil = Math.max(ji_lu.cooldownUntil, xian_zai + 90_000)
    } else if (ji_lu.consecutiveFailures >= 2) {
      const leng_que_shi_chang = ji_lu.consecutiveFailures >= 4 ? 120_000 : 60_000
      ji_lu.cooldownUntil = Math.max(ji_lu.cooldownUntil, xian_zai + leng_que_shi_chang)
    }
    this.diao_du_xie_pan()
  }

  isCoolingDown(yin_yuan_id: string, ping_tai: string, xian_zai = Date.now()): boolean {
    const ji_lu = this.ji_lu_biao.get(this.gou_jian_jian(yin_yuan_id, ping_tai))
    return Boolean(ji_lu && ji_lu.cooldownUntil > xian_zai)
  }

  getCooldownUntil(yin_yuan_id: string, ping_tai: string): number {
    return this.ji_lu_biao.get(this.gou_jian_jian(yin_yuan_id, ping_tai))?.cooldownUntil ?? 0
  }

  getEstimatedLatencyMs(yin_yuan_id: string, ping_tai: string): number | null {
    const ji_lu = this.ji_lu_biao.get(this.gou_jian_jian(yin_yuan_id, ping_tai))
    if (!ji_lu || ji_lu.apiLatencyEwmaMs == null) return null
    return Math.round(ji_lu.apiLatencyEwmaMs + (ji_lu.cdnFirstByteEwmaMs ?? 0) * 0.5)
  }

  getHedgeDelayMs(zhu_yin_yuan_id: string, ping_tai: string, xian_zai = Date.now()): number {
    const ji_lu = this.ji_lu_biao.get(this.gou_jian_jian(zhu_yin_yuan_id, ping_tai))
    // 冷启动无样本时缩短阶梯延迟至 150ms，避免主源超时拖慢首次点播
    if (!ji_lu || ji_lu.apiLatencyEwmaMs == null) return 150
    if (ji_lu.cooldownUntil > xian_zai || ji_lu.consecutiveFailures >= 1) return 0
    const zong_yan_chi = ji_lu.apiLatencyEwmaMs
    if (zong_yan_chi > 600) return 100
    if (zong_yan_chi >= 350) return 150
    return 250
  }

  rankApis<T extends { id: string; builtin?: boolean }>(
    yin_yuan_lie_biao: T[],
    ping_tai: string,
    xuan_zhong_yin_yuan_id?: string | null,
    xian_zai = Date.now(),
  ): T[] {
    if (yin_yuan_lie_biao.length <= 1) return [...yin_yuan_lie_biao]

    const ke_yong_zu: Array<{ xiang: T; yuan_suo_yin: number; priorIdx: number; ji_lu: SourceHealthRecord | undefined; gu_suan_yan_chi: number }> = []
    const leng_que_zu: Array<{ xiang: T; yuan_suo_yin: number; leng_que_dao: number }> = []

    for (let suo_yin = 0; suo_yin < yin_yuan_lie_biao.length; suo_yin += 1) {
      const xiang = yin_yuan_lie_biao[suo_yin]
      const ji_lu = this.ji_lu_biao.get(this.gou_jian_jian(xiang.id, ping_tai))
      if (ji_lu && ji_lu.cooldownUntil > xian_zai) {
        leng_que_zu.push({ xiang, yuan_suo_yin: suo_yin, leng_que_dao: ji_lu.cooldownUntil })
        continue
      }
      const gu_suan_yan_chi = ji_lu?.apiLatencyEwmaMs != null
        ? ji_lu.apiLatencyEwmaMs + (ji_lu.cdnFirstByteEwmaMs ?? 0) * 0.5
        : mo_ren_wei_zhi_yan_chi
      ke_yong_zu.push({
        xiang,
        yuan_suo_yin: suo_yin,
        priorIdx: getBuiltinPriorityIndex(ping_tai, xiang.id),
        ji_lu,
        gu_suan_yan_chi,
      })
    }

    // 检查是否存在已验证的超快健康源（< 400ms 且当前零连续失败）
    const you_kuai_su_jian_kang_yuan = ke_yong_zu.some(
      tiao =>
        tiao.xiang.id !== xuan_zhong_yin_yuan_id &&
        tiao.ji_lu != null &&
        tiao.ji_lu.successCount > 0 &&
        tiao.ji_lu.consecutiveFailures === 0 &&
        tiao.gu_suan_yan_chi < 400,
    )

    const zhu_xuan_ke_bao_liu = (tiao: (typeof ke_yong_zu)[number]): boolean => {
      if (!xuan_zhong_yin_yuan_id || tiao.xiang.id !== xuan_zhong_yin_yuan_id) return false
      // 自定义音源始终保留用户首选权重（除非连续失败）
      if (!shi_nei_zhi_yin_yuan(tiao.xiang)) {
        return !tiao.ji_lu || tiao.ji_lu.consecutiveFailures < 1
      }
      if (tiao.ji_lu && tiao.ji_lu.consecutiveFailures >= 1) return false
      // 冷启动尚无实测成功样本的内置源：若同平台存在更高先验的高速内置源，让先验高速源优先尝试
      if (!tiao.ji_lu || tiao.ji_lu.successCount === 0) {
        const you_geng_gao_xian_yan = ke_yong_zu.some(
          qi_ta =>
            qi_ta.xiang.id !== tiao.xiang.id &&
            shi_nei_zhi_yin_yuan(qi_ta.xiang) &&
            qi_ta.priorIdx < tiao.priorIdx,
        )
        if (you_geng_gao_xian_yan) return false
      }
      if (tiao.gu_suan_yan_chi > 1200 && you_kuai_su_jian_kang_yuan) return false
      return true
    }

    ke_yong_zu.sort((jia, yi) => {
      const jia_shou_xuan = zhu_xuan_ke_bao_liu(jia) ? 1 : 0
      const yi_shou_xuan = zhu_xuan_ke_bao_liu(yi) ? 1 : 0
      if (jia_shou_xuan !== yi_shou_xuan) return yi_shou_xuan - jia_shou_xuan

      const jia_lian_bai = jia.ji_lu?.consecutiveFailures ?? 0
      const yi_lian_bai = yi.ji_lu?.consecutiveFailures ?? 0
      if ((jia_lian_bai > 0) !== (yi_lian_bai > 0)) return jia_lian_bai - yi_lian_bai

      const jia_you_yang_ben = jia.ji_lu != null && jia.ji_lu.successCount > 0 && jia.ji_lu.apiLatencyEwmaMs != null
      const yi_you_yang_ben = yi.ji_lu != null && yi.ji_lu.successCount > 0 && yi.ji_lu.apiLatencyEwmaMs != null
      if (jia_you_yang_ben || yi_you_yang_ben) {
        const jia_fen = jia.gu_suan_yan_chi + jia_lian_bai * 600
        const yi_fen = yi.gu_suan_yan_chi + yi_lian_bai * 600
        if (Math.abs(jia_fen - yi_fen) >= 30) return jia_fen - yi_fen
      }
      if (jia.priorIdx !== yi.priorIdx) return jia.priorIdx - yi.priorIdx
      return jia.yuan_suo_yin - yi.yuan_suo_yin
    })

    leng_que_zu.sort((jia, yi) => jia.leng_que_dao - yi.leng_que_dao || jia.yuan_suo_yin - yi.yuan_suo_yin)

    return [...ke_yong_zu.map(tiao => tiao.xiang), ...leng_que_zu.map(tiao => tiao.xiang)]
  }

  clear(): void {
    this.ji_lu_biao.clear()
    this.diao_du_xie_pan()
  }

  flushSync(): void {
    if (this.xie_pan_ding_shi_qi) {
      clearTimeout(this.xie_pan_ding_shi_qi)
      this.xie_pan_ding_shi_qi = null
    }
    if (!this.chi_jiu_lu_jing) return
    try {
      mkdirSync(dirname(this.chi_jiu_lu_jing), { recursive: true })
      const zai_he: ChiJiuHuaGeShi = {
        version: 1,
        savedAt: Date.now(),
        records: Object.fromEntries(this.ji_lu_biao.entries()),
      }
      writeFileSync(this.chi_jiu_lu_jing, JSON.stringify(zai_he), 'utf8')
    } catch {
      // 持久化失败不影响主流程
    }
  }

  private diao_du_xie_pan(): void {
    if (!this.chi_jiu_lu_jing) return
    if (this.xie_pan_ding_shi_qi) return
    this.xie_pan_ding_shi_qi = setTimeout(() => {
      this.xie_pan_ding_shi_qi = null
      void this.yi_bu_xie_pan()
    }, 1500)
    this.xie_pan_ding_shi_qi.unref?.()
  }

  private async yi_bu_xie_pan(): Promise<void> {
    if (!this.chi_jiu_lu_jing) return
    try {
      await mkdir(dirname(this.chi_jiu_lu_jing), { recursive: true })
      const zai_he: ChiJiuHuaGeShi = {
        version: 1,
        savedAt: Date.now(),
        records: Object.fromEntries(this.ji_lu_biao.entries()),
      }
      await writeFile(this.chi_jiu_lu_jing, JSON.stringify(zai_he), 'utf8')
    } catch {
      // 忽略持久化写盘异常
    }
  }

  private jia_zai_ci_pan(lu_jing: string): void {
    if (!existsSync(lu_jing)) return
    try {
      const yuan_wen = readFileSync(lu_jing, 'utf8')
      const jie_xi = JSON.parse(yuan_wen) as Partial<ChiJiuHuaGeShi>
      if (!jie_xi || typeof jie_xi !== 'object' || !jie_xi.records) return
      const xian_zai = Date.now()
      for (const [jian_ming, ji_lu] of Object.entries(jie_xi.records)) {
        if (!ji_lu || typeof ji_lu !== 'object') continue
        const geng_xin_shi_jian = Number(ji_lu.updatedAt) || Number(jie_xi.savedAt) || 0
        const yi_guo_shi_jian = Math.max(0, xian_zai - geng_xin_shi_jian)
        if (yi_guo_shi_jian > yang_ben_guo_qi_hao_miao) continue
        // 按时间做温和衰减，避免旧网络环境长期锁死某音源
        const shuai_jian_quan_zhong = Math.pow(0.5, yi_guo_shi_jian / ban_shuai_qi_hao_miao)
        const yuan_api_yan_chi = typeof ji_lu.apiLatencyEwmaMs === 'number' && Number.isFinite(ji_lu.apiLatencyEwmaMs)
          ? Math.round(ji_lu.apiLatencyEwmaMs * shuai_jian_quan_zhong + mo_ren_wei_zhi_yan_chi * (1 - shuai_jian_quan_zhong))
          : null
        const yuan_cdn_yan_chi = typeof ji_lu.cdnFirstByteEwmaMs === 'number' && Number.isFinite(ji_lu.cdnFirstByteEwmaMs)
          ? Math.round(ji_lu.cdnFirstByteEwmaMs * shuai_jian_quan_zhong + 120 * (1 - shuai_jian_quan_zhong))
          : null
        const leng_que_dao = Number(ji_lu.cooldownUntil) > xian_zai ? Number(ji_lu.cooldownUntil) : 0
        this.ji_lu_biao.set(jian_ming, {
          apiLatencyEwmaMs: yuan_api_yan_chi,
          cdnFirstByteEwmaMs: yuan_cdn_yan_chi,
          successCount: Math.max(0, Math.trunc(Number(ji_lu.successCount) || 0)),
          failureCount: Math.max(0, Math.trunc(Number(ji_lu.failureCount) || 0)),
          consecutiveFailures: leng_que_dao > xian_zai ? Math.max(0, Math.trunc(Number(ji_lu.consecutiveFailures) || 0)) : 0,
          cooldownUntil: leng_que_dao,
          lastSuccessAt: Number(ji_lu.lastSuccessAt) || 0,
          lastFailureAt: Number(ji_lu.lastFailureAt) || 0,
          updatedAt: geng_xin_shi_jian,
        })
      }
    } catch {
      // 索引损坏时安全忽略，以冷状态启动
    }
  }
}

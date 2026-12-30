import type { AudioQuality, ResolveResult, Track } from '../../shared/ipcTypes'

export type PrefetchPriority = 'high' | 'normal' | 'low'
export type PrefetchDepth = 'url' | 'light' | 'full'

export interface PrefetchRequestOptions {
  quality: AudioQuality
  apiId?: string | null
  priority?: PrefetchPriority
  depth?: PrefetchDepth
}

interface PrefetchTask {
  key: string
  track: Track
  quality: AudioQuality
  depth: PrefetchDepth
  priority: PrefetchPriority
  resolvers: Array<(res: ResolveResult | null) => void>
}

export interface PrefetchExecutor {
  prefetch: (track: Track, options: { quality: AudioQuality; depth: PrefetchDepth; priority: PrefetchPriority }) => Promise<ResolveResult | null>
  cancelPrefetch?: (trackKey: string) => Promise<void> | void
}

const you_xian_ji_quan_zhong: Record<PrefetchPriority, number> = {
  high: 3,
  normal: 2,
  low: 1,
}

const shen_du_quan_zhong: Record<PrefetchDepth, number> = {
  url: 1,
  light: 2,
  full: 3,
}

export const buildPrefetchKey = (qu_mu: Track, yin_zhi: string, yin_yuan_biao_shi?: string | null): string =>
  `${qu_mu.source}:${qu_mu.id}:${yin_zhi}:${yin_yuan_biao_shi ?? ''}`

/**
 * 桌面渲染层统一预热调度器：
 * - 按 high(点击/下一曲) > normal(悬停) > low(首屏可见/周边曲) 分级排队；
 * - 区分成功缓存(12分钟)与失败短冷却(8秒)，彻底消除返回 null 被误抑制 12 分钟的缺陷；
 * - 前台点播立即抢占清空低优先级队列并通知主进程取消旧后台预热。
 */
export class PrefetchScheduler {
  private readonly cheng_gong_huan_cun = new Map<string, { depth: PrefetchDepth; expiresAt: number }>()
  private readonly shi_bai_leng_que = new Map<string, number>()
  private readonly jin_xing_zhong = new Map<string, { task: PrefetchTask; promise: Promise<ResolveResult | null> }>()
  private readonly dai_zhi_xing_dui_lie: PrefetchTask[] = []
  private ke_jian_fang_dou_qi: ReturnType<typeof setTimeout> | null = null
  private dang_qian_bing_fa = 0
  private readonly zui_da_bing_fa: number
  private readonly cheng_gong_ttl_hao_miao: number
  private readonly shi_bai_leng_que_hao_miao: number
  private readonly shi_jian_han_shu: () => number

  constructor(
    private readonly zhi_xing_qi: PrefetchExecutor,
    xuan_xiang?: { maxConcurrency?: number; successTtlMs?: number; failCooldownMs?: number; now?: () => number },
  ) {
    this.zui_da_bing_fa = Math.max(1, xuan_xiang?.maxConcurrency ?? 2)
    this.cheng_gong_ttl_hao_miao = xuan_xiang?.successTtlMs ?? 12 * 60 * 1000
    this.shi_bai_leng_que_hao_miao = xuan_xiang?.failCooldownMs ?? 8_000
    this.shi_jian_han_shu = xuan_xiang?.now ?? Date.now
  }

  private shi_fou_yi_man_zu(jian: string, shen_du: PrefetchDepth): boolean {
    const ji_lu = this.cheng_gong_huan_cun.get(jian)
    if (!ji_lu) return false
    if (ji_lu.expiresAt <= this.shi_jian_han_shu()) {
      this.cheng_gong_huan_cun.delete(jian)
      return false
    }
    return shen_du_quan_zhong[ji_lu.depth] >= shen_du_quan_zhong[shen_du]
  }

  private zai_shi_bai_leng_que(jian: string): boolean {
    const jie_zhi = this.shi_bai_leng_que.get(jian)
    if (!jie_zhi) return false
    if (jie_zhi <= this.shi_jian_han_shu()) {
      this.shi_bai_leng_que.delete(jian)
      return false
    }
    return true
  }

  enqueue(qu_mu: Track, xuan_xiang: PrefetchRequestOptions): Promise<ResolveResult | null> {
    if (!qu_mu || qu_mu.source === 'local' || qu_mu.filePath) return Promise.resolve(null)
    const you_xian_ji = xuan_xiang.priority ?? 'normal'
    const shen_du = xuan_xiang.depth ?? (you_xian_ji === 'low' ? 'light' : 'full')
    const jian = buildPrefetchKey(qu_mu, xuan_xiang.quality, xuan_xiang.apiId)

    if (you_xian_ji !== 'high' && this.shi_fou_yi_man_zu(jian, shen_du)) {
      return Promise.resolve(null)
    }
    if (you_xian_ji !== 'high' && this.zai_shi_bai_leng_que(jian)) {
      return Promise.resolve(null)
    }

    const zheng_zai_pao = this.jin_xing_zhong.get(jian)
    if (zheng_zai_pao && shen_du_quan_zhong[zheng_zai_pao.task.depth] >= shen_du_quan_zhong[shen_du]) {
      return zheng_zai_pao.promise
    }

    const yi_pai_dui = this.dai_zhi_xing_dui_lie.find((xiang) => xiang.key === jian)
    if (yi_pai_dui) {
      if (you_xian_ji_quan_zhong[you_xian_ji] > you_xian_ji_quan_zhong[yi_pai_dui.priority]) {
        yi_pai_dui.priority = you_xian_ji
      }
      if (shen_du_quan_zhong[shen_du] > shen_du_quan_zhong[yi_pai_dui.depth]) {
        yi_pai_dui.depth = shen_du
      }
      this.pai_xu_dui_lie()
      return new Promise<ResolveResult | null>((resolve) => {
        yi_pai_dui.resolvers.push(resolve)
      })
    }

    return new Promise<ResolveResult | null>((resolve) => {
      const ren_wu: PrefetchTask = {
        key: jian,
        track: qu_mu,
        quality: xuan_xiang.quality,
        depth: shen_du,
        priority: you_xian_ji,
        resolvers: [resolve],
      }
      this.dai_zhi_xing_dui_lie.push(ren_wu)
      this.pai_xu_dui_lie()
      // 有界排队防止列表快速切换堆积过多任务
      while (this.dai_zhi_xing_dui_lie.length > 12) {
        const bei_tao_tai = this.dai_zhi_xing_dui_lie.pop()
        if (bei_tao_tai) {
          for (const wan_cheng of bei_tao_tai.resolvers) wan_cheng(null)
        }
      }
      this.tiao_du_xia_yi_ge()
    })
  }

  /**
   * 列表首屏/可见区域停留稳定后低优先级轻预热前 2~3 首在线曲目。
   */
  scheduleVisibleTracks(
    qu_mu_lie_biao: readonly Track[],
    qi_shi: number,
    jie_shu: number,
    yin_zhi: AudioQuality,
    yin_yuan_biao_shi?: string | null,
    xuan_xiang?: { delayMs?: number; maxTracks?: number },
  ): void {
    if (this.ke_jian_fang_dou_qi !== null) {
      clearTimeout(this.ke_jian_fang_dou_qi)
      this.ke_jian_fang_dou_qi = null
    }
    const zui_da_tiao_shu = Math.max(1, Math.min(3, xuan_xiang?.maxTracks ?? 3))
    const hou_xuan = qu_mu_lie_biao
      .slice(Math.max(0, qi_shi), Math.max(0, jie_shu))
      .filter((qu_mu) => qu_mu && qu_mu.source !== 'local' && !qu_mu.filePath)
      .slice(0, zui_da_tiao_shu)
    if (!hou_xuan.length) return
    const yan_chi = xuan_xiang?.delayMs ?? 350
    this.ke_jian_fang_dou_qi = setTimeout(() => {
      this.ke_jian_fang_dou_qi = null
      this.qing_li_di_you_xian_ji_dui_lie()
      for (const qu_mu of hou_xuan) {
        void this.enqueue(qu_mu, { quality: yin_zhi, apiId: yin_yuan_biao_shi, priority: 'low', depth: 'light' })
      }
    }, yan_chi)
  }

  /**
   * 前台开始点播时立即抢占：取消待排队的低/普通优先级预热，释放带宽与并发给前台播放。
   */
  notifyForegroundPlay(dang_qian_jian?: string): void {
    if (this.ke_jian_fang_dou_qi !== null) {
      clearTimeout(this.ke_jian_fang_dou_qi)
      this.ke_jian_fang_dou_qi = null
    }
    this.qing_li_di_you_xian_ji_dui_lie(true)
    for (const [jian, huo_dong] of this.jin_xing_zhong.entries()) {
      if (jian === dang_qian_jian) continue
      if (huo_dong.task.priority === 'low') {
        void this.zhi_xing_qi.cancelPrefetch?.(jian)
      }
    }
  }

  /**
   * 切换音源/清理缓存时重置状态。
   */
  reset(): void {
    if (this.ke_jian_fang_dou_qi !== null) {
      clearTimeout(this.ke_jian_fang_dou_qi)
      this.ke_jian_fang_dou_qi = null
    }
    for (const ren_wu of this.dai_zhi_xing_dui_lie.splice(0)) {
      for (const wan_cheng of ren_wu.resolvers) wan_cheng(null)
    }
    for (const jian of this.jin_xing_zhong.keys()) {
      void this.zhi_xing_qi.cancelPrefetch?.(jian)
    }
    this.cheng_gong_huan_cun.clear()
    this.shi_bai_leng_que.clear()
  }

  invalidateKey(jian: string): void {
    this.cheng_gong_huan_cun.delete(jian)
    this.shi_bai_leng_que.delete(jian)
  }

  private qing_li_di_you_xian_ji_dui_lie(bao_kuo_pu_tong = false): void {
    for (let suo_yin = this.dai_zhi_xing_dui_lie.length - 1; suo_yin >= 0; suo_yin -= 1) {
      const ren_wu = this.dai_zhi_xing_dui_lie[suo_yin]
      if (ren_wu.priority === 'low' || (bao_kuo_pu_tong && ren_wu.priority === 'normal')) {
        this.dai_zhi_xing_dui_lie.splice(suo_yin, 1)
        for (const wan_cheng of ren_wu.resolvers) wan_cheng(null)
      }
    }
  }

  private pai_xu_dui_lie(): void {
    this.dai_zhi_xing_dui_lie.sort(
      (qian, hou) => you_xian_ji_quan_zhong[hou.priority] - you_xian_ji_quan_zhong[qian.priority],
    )
  }

  private tiao_du_xia_yi_ge(): void {
    while (this.dang_qian_bing_fa < this.zui_da_bing_fa && this.dai_zhi_xing_dui_lie.length > 0) {
      const ren_wu = this.dai_zhi_xing_dui_lie.shift()!
      this.dang_qian_bing_fa += 1
      const zhi_xing_cheng_nuo = Promise.resolve()
        .then(() =>
          this.zhi_xing_qi.prefetch(ren_wu.track, {
            quality: ren_wu.quality,
            depth: ren_wu.depth,
            priority: ren_wu.priority,
          }),
        )
        .then((jie_guo) => {
          const xian_zai = this.shi_jian_han_shu()
          if (jie_guo) {
            this.shi_bai_leng_que.delete(ren_wu.key)
            this.cheng_gong_huan_cun.delete(ren_wu.key)
            this.cheng_gong_huan_cun.set(ren_wu.key, {
              depth: ren_wu.depth,
              expiresAt: xian_zai + this.cheng_gong_ttl_hao_miao,
            })
            while (this.cheng_gong_huan_cun.size > 300) {
              const zui_jiu = this.cheng_gong_huan_cun.keys().next().value
              if (zui_jiu === undefined) break
              this.cheng_gong_huan_cun.delete(zui_jiu)
            }
          } else {
            // 仅短时冷却，不误写 12 分钟成功缓存
            this.shi_bai_leng_que.set(ren_wu.key, xian_zai + this.shi_bai_leng_que_hao_miao)
          }
          return jie_guo
        })
        .catch(() => {
          this.shi_bai_leng_que.set(ren_wu.key, this.shi_jian_han_shu() + this.shi_bai_leng_que_hao_miao)
          return null
        })
        .finally(() => {
          if (this.jin_xing_zhong.get(ren_wu.key)?.task === ren_wu) {
            this.jin_xing_zhong.delete(ren_wu.key)
          }
          this.dang_qian_bing_fa = Math.max(0, this.dang_qian_bing_fa - 1)
          this.tiao_du_xia_yi_ge()
        })

      this.jin_xing_zhong.set(ren_wu.key, { task: ren_wu, promise: zhi_xing_cheng_nuo })
      void zhi_xing_cheng_nuo.then((jie_guo) => {
        for (const wan_cheng of ren_wu.resolvers) wan_cheng(jie_guo)
      })
    }
  }
}

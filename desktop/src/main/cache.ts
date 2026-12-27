import { mkdir, readFile, rename, stat, unlink, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'

export interface CachePolicy {
  freshTtlMs: number
  staleTtlMs: number
  refresh?: boolean
  persist?: boolean
}

interface huan_cun_xiang_jie_gou<T> {
  value: T
  storedAt: number
  freshUntil: number
  staleUntil: number
}

interface chi_jiu_hua_huan_cun_xiang_jie_gou {
  value: unknown
  storedAt: number
  freshUntil: number
  staleUntil: number
}

interface swr_huan_cun_xuan_xiang {
  maxEntries?: number
  diskPath?: string
}

const shi_fou_wei_dui_xiang_ji_lu = (dai_jian_zhi: unknown): dai_jian_zhi is Record<string, unknown> =>
  Boolean(dai_jian_zhi && typeof dai_jian_zhi === 'object')

export class SWRCache<T> {
  private readonly huan_cun_ying_she = new Map<string, huan_cun_xiang_jie_gou<T>>()
  private readonly jin_xing_zhong_qing_qiu = new Map<string, Promise<T>>()
  private readonly zui_da_tiao_mu_shu: number
  private readonly ci_pan_lu_jing?: string
  private readonly chu_shi_jia_zai_cheng_nuo: Promise<void>
  private chi_jiu_hua_ding_shi_qi: ReturnType<typeof setTimeout> | null = null
  private chi_jiu_hua_dui_lie: Promise<void> = Promise.resolve()

  constructor(huan_cun_xuan_xiang: swr_huan_cun_xuan_xiang = {}) {
    this.zui_da_tiao_mu_shu = Math.max(1, huan_cun_xuan_xiang.maxEntries ?? 256)
    this.ci_pan_lu_jing = huan_cun_xuan_xiang.diskPath
    this.chu_shi_jia_zai_cheng_nuo = this.jia_zai_ci_pan_kuai_zhao()
  }

  async get(huan_cun_jian: string, jia_zai_qi: () => Promise<T>, huan_cun_ce_lve: CachePolicy): Promise<T> {
    await this.chu_shi_jia_zai_cheng_nuo
    const dang_qian_shi_jian = Date.now()
    const ming_zhong_xiang = this.huan_cun_ying_she.get(huan_cun_jian)
    if (!huan_cun_ce_lve.refresh && ming_zhong_xiang) {
      this.geng_xin_fang_wen_shun_xu(huan_cun_jian, ming_zhong_xiang)
      if (dang_qian_shi_jian < ming_zhong_xiang.freshUntil) return ming_zhong_xiang.value
      if (dang_qian_shi_jian < ming_zhong_xiang.staleUntil) {
        this.hou_tai_shua_xin(huan_cun_jian, jia_zai_qi, huan_cun_ce_lve)
        return ming_zhong_xiang.value
      }
    }
    return this.jia_zai_shu_ju(huan_cun_jian, jia_zai_qi, huan_cun_ce_lve)
  }

  delete(huan_cun_jian: string): void {
    this.huan_cun_ying_she.delete(huan_cun_jian)
  }

  clear(): void {
    this.huan_cun_ying_she.clear()
    this.jin_xing_zhong_qing_qiu.clear()
    if (this.chi_jiu_hua_ding_shi_qi) clearTimeout(this.chi_jiu_hua_ding_shi_qi)
    this.chi_jiu_hua_ding_shi_qi = null
  }

  async getDiskSizeBytes(): Promise<number> {
    if (!this.ci_pan_lu_jing) return 0
    try {
      const wen_jian_xin_xi = await stat(this.ci_pan_lu_jing)
      return wen_jian_xin_xi.isFile() ? wen_jian_xin_xi.size : 0
    } catch {
      return 0
    }
  }

  async clearDisk(): Promise<number> {
    this.clear()
    const yuan_shi_da_xiao = await this.getDiskSizeBytes()
    if (this.ci_pan_lu_jing) {
      await this.chi_jiu_hua_dui_lie.catch(() => undefined)
      await unlink(this.ci_pan_lu_jing).catch(() => undefined)
    }
    return yuan_shi_da_xiao
  }

  private hou_tai_shua_xin(huan_cun_jian: string, jia_zai_qi: () => Promise<T>, huan_cun_ce_lve: CachePolicy): void {
    if (this.jin_xing_zhong_qing_qiu.has(huan_cun_jian)) return
    void this.jia_zai_shu_ju(huan_cun_jian, jia_zai_qi, { ...huan_cun_ce_lve, refresh: true }).catch(() => undefined)
  }

  private async jia_zai_shu_ju(huan_cun_jian: string, jia_zai_qi: () => Promise<T>, huan_cun_ce_lve: CachePolicy): Promise<T> {
    const yi_you_ren_wu = this.jin_xing_zhong_qing_qiu.get(huan_cun_jian)
    if (yi_you_ren_wu) return yi_you_ren_wu
    const jia_zai_ren_wu = jia_zai_qi().then(jia_zai_jie_guo => {
      const dang_qian_shi_jian = Date.now()
      this.huan_cun_ying_she.delete(huan_cun_jian)
      this.huan_cun_ying_she.set(huan_cun_jian, {
        value: jia_zai_jie_guo,
        storedAt: dang_qian_shi_jian,
        freshUntil: dang_qian_shi_jian + Math.max(0, huan_cun_ce_lve.freshTtlMs),
        staleUntil: dang_qian_shi_jian + Math.max(huan_cun_ce_lve.freshTtlMs, huan_cun_ce_lve.staleTtlMs),
      })
      this.tao_tai_nei_cun_tiao_mu()
      if (huan_cun_ce_lve.persist && this.ci_pan_lu_jing) this.diao_du_chi_jiu_hua()
      return jia_zai_jie_guo
    })
    this.jin_xing_zhong_qing_qiu.set(huan_cun_jian, jia_zai_ren_wu)
    try {
      return await jia_zai_ren_wu
    } finally {
      if (this.jin_xing_zhong_qing_qiu.get(huan_cun_jian) === jia_zai_ren_wu) {
        this.jin_xing_zhong_qing_qiu.delete(huan_cun_jian)
      }
    }
  }

  private geng_xin_fang_wen_shun_xu(huan_cun_jian: string, huan_cun_xiang: huan_cun_xiang_jie_gou<T>): void {
    this.huan_cun_ying_she.delete(huan_cun_jian)
    this.huan_cun_ying_she.set(huan_cun_jian, huan_cun_xiang)
  }

  private tao_tai_nei_cun_tiao_mu(): void {
    while (this.huan_cun_ying_she.size > this.zui_da_tiao_mu_shu) {
      const zui_jiu_jian = this.huan_cun_ying_she.keys().next().value
      if (zui_jiu_jian === undefined) break
      this.huan_cun_ying_she.delete(zui_jiu_jian)
    }
  }

  private diao_du_chi_jiu_hua(): void {
    if (!this.ci_pan_lu_jing) return
    if (this.chi_jiu_hua_ding_shi_qi) clearTimeout(this.chi_jiu_hua_ding_shi_qi)
    this.chi_jiu_hua_ding_shi_qi = setTimeout(() => {
      this.chi_jiu_hua_ding_shi_qi = null
      void this.zhi_xing_chi_jiu_hua().catch(() => undefined)
    }, 300)
  }

  private async zhi_xing_chi_jiu_hua(): Promise<void> {
    if (!this.ci_pan_lu_jing) return
    const kuai_zhao_dui_xiang: Record<string, chi_jiu_hua_huan_cun_xiang_jie_gou> = {}
    for (const [huan_cun_jian, huan_cun_xiang] of this.huan_cun_ying_she) {
      kuai_zhao_dui_xiang[huan_cun_jian] = huan_cun_xiang as chi_jiu_hua_huan_cun_xiang_jie_gou
    }
    const xu_lie_hua_nei_rong = JSON.stringify(kuai_zhao_dui_xiang)
    const xie_ru_ren_wu = this.chi_jiu_hua_dui_lie.then(async () => {
      await mkdir(dirname(this.ci_pan_lu_jing as string), { recursive: true })
      const lin_shi_wen_jian = `${this.ci_pan_lu_jing}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2)}.tmp`
      try {
        await writeFile(lin_shi_wen_jian, xu_lie_hua_nei_rong, 'utf8')
        await rename(lin_shi_wen_jian, this.ci_pan_lu_jing as string)
      } catch (cuo_wu) {
        const xi_tong_cuo_wu_ma = (cuo_wu as NodeJS.ErrnoException).code
        if (xi_tong_cuo_wu_ma !== 'EPERM' && xi_tong_cuo_wu_ma !== 'EBUSY') throw cuo_wu
        await writeFile(this.ci_pan_lu_jing as string, xu_lie_hua_nei_rong, 'utf8')
        await unlink(lin_shi_wen_jian).catch(() => undefined)
      }
    })
    this.chi_jiu_hua_dui_lie = xie_ru_ren_wu.catch(() => undefined)
    await xie_ru_ren_wu
  }

  private async jia_zai_ci_pan_kuai_zhao(): Promise<void> {
    if (!this.ci_pan_lu_jing) return
    try {
      const jie_xi_jie_guo = JSON.parse(await readFile(this.ci_pan_lu_jing, 'utf8')) as unknown
      if (!shi_fou_wei_dui_xiang_ji_lu(jie_xi_jie_guo)) return
      for (const [huan_cun_jian, huan_cun_zhi] of Object.entries(jie_xi_jie_guo)) {
        if (
          !shi_fou_wei_dui_xiang_ji_lu(huan_cun_zhi) ||
          typeof huan_cun_zhi.freshUntil !== 'number' ||
          typeof huan_cun_zhi.staleUntil !== 'number' ||
          typeof huan_cun_zhi.storedAt !== 'number'
        ) {
          continue
        }
        this.huan_cun_ying_she.set(huan_cun_jian, huan_cun_zhi as unknown as huan_cun_xiang_jie_gou<T>)
      }
      this.tao_tai_nei_cun_tiao_mu()
    } catch {
      // 首次启动或损坏快照均按冷缓存处理
    }
  }
}

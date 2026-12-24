export interface MemoryLruLoadOptions {
  ttlMs?: number
  staleWhileRevalidateMs?: number
}

interface CacheEntry<Value> {
  value: Value
  expiresAt: number
  staleUntil: number
}

/** 轻量内存 LRU，适合短生命周期的网络结果与请求合并。 */
export class MemoryLru<Value> {
  private readonly huan_cun_biao = new Map<string, CacheEntry<Value>>()
  private readonly jin_xing_zhong_qing_qiu = new Map<string, Promise<Value>>()

  constructor(
    private readonly zui_da_tiao_mu_shu = 80,
    private readonly mo_ren_guo_qi_hao_miao = 180_000,
    private readonly mo_ren_chen_jiu_shua_xin_hao_miao = 0,
  ) {}

  private shua_xin_fang_wen_shun_xu(huan_cun_jian: string, huan_cun_xiang: CacheEntry<Value>) {
    this.huan_cun_biao.delete(huan_cun_jian)
    this.huan_cun_biao.set(huan_cun_jian, huan_cun_xiang)
  }

  private cai_jian_huan_cun() {
    while (this.huan_cun_biao.size > this.zui_da_tiao_mu_shu) {
      const zui_jiu_jian = this.huan_cun_biao.keys().next().value
      if (zui_jiu_jian == null) return
      this.huan_cun_biao.delete(zui_jiu_jian)
    }
  }

  private async jia_zai_shu_ju(huan_cun_jian: string, jia_zai_qi: () => Value | PromiseLike<Value>, xuan_xiang: MemoryLruLoadOptions) {
    const yi_you_qing_qiu = this.jin_xing_zhong_qing_qiu.get(huan_cun_jian)
    if (yi_you_qing_qiu) return yi_you_qing_qiu

    const guo_qi_hao_miao = xuan_xiang.ttlMs ?? this.mo_ren_guo_qi_hao_miao
    const chen_jiu_shua_xin_hao_miao = xuan_xiang.staleWhileRevalidateMs ?? this.mo_ren_chen_jiu_shua_xin_hao_miao
    const qing_qiu_ren_wu = Promise.resolve().then(jia_zai_qi).then(jie_guo_zhi => {
      const dang_qian_shi_jian = Date.now()
      this.huan_cun_biao.set(huan_cun_jian, {
        value: jie_guo_zhi,
        expiresAt: dang_qian_shi_jian + guo_qi_hao_miao,
        staleUntil: dang_qian_shi_jian + guo_qi_hao_miao + chen_jiu_shua_xin_hao_miao,
      })
      this.shua_xin_fang_wen_shun_xu(huan_cun_jian, this.huan_cun_biao.get(huan_cun_jian)!)
      this.cai_jian_huan_cun()
      return jie_guo_zhi
    }).finally(() => {
      if (this.jin_xing_zhong_qing_qiu.get(huan_cun_jian) === qing_qiu_ren_wu) this.jin_xing_zhong_qing_qiu.delete(huan_cun_jian)
    })
    this.jin_xing_zhong_qing_qiu.set(huan_cun_jian, qing_qiu_ren_wu)
    return qing_qiu_ren_wu
  }

  async getOrLoad(huan_cun_jian: string, jia_zai_qi: () => Value | PromiseLike<Value>, xuan_xiang: MemoryLruLoadOptions = {}): Promise<Value> {
    const dang_qian_shi_jian = Date.now()
    const huan_cun_xiang = this.huan_cun_biao.get(huan_cun_jian)
    if (huan_cun_xiang) {
      if (huan_cun_xiang.expiresAt > dang_qian_shi_jian) {
        this.shua_xin_fang_wen_shun_xu(huan_cun_jian, huan_cun_xiang)
        return Promise.resolve(huan_cun_xiang.value)
      }
      if (huan_cun_xiang.staleUntil > dang_qian_shi_jian) {
        this.shua_xin_fang_wen_shun_xu(huan_cun_jian, huan_cun_xiang)
        void this.jia_zai_shu_ju(huan_cun_jian, jia_zai_qi, xuan_xiang).catch(() => {})
        return Promise.resolve(huan_cun_xiang.value)
      }
      this.huan_cun_biao.delete(huan_cun_jian)
    }
    return this.jia_zai_shu_ju(huan_cun_jian, jia_zai_qi, xuan_xiang)
  }

  clear() {
    this.huan_cun_biao.clear()
  }
}

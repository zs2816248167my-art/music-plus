import { createHash, randomBytes } from 'node:crypto'
import { createWriteStream, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { mkdir, readdir, rename, rm, stat, unlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

export interface AudioDiskCacheLookupResult {
  filePath: string
  contentType: string
  totalSize: number
  actualSource: string
  actualId: string
  actualQuality: string
  apiId?: string
}

export interface AudioDiskCacheWriteMeta {
  logicalKey: string
  actualSource: string
  actualId: string
  actualQuality: string
  requestedQuality?: string
  contentType: string
  apiId?: string
}

export interface AudioDiskCacheWriter {
  write(kuai: Buffer): void
  commit(yu_qi_zong_zi_jie: number): Promise<boolean>
  abort(): void
}

interface DuiXiangTiaoMu {
  fileName: string
  contentType: string
  totalSize: number
  complete: true
  actualSource: string
  actualId: string
  actualQuality: string
  apiId?: string
  createdAt: number
  lastUsedAt: number
  expiresAt: number
}

interface LuoJiYingSheTiaoMu {
  objectKey: string
  actualQuality: string
  requestedQuality?: string
  updatedAt: number
}

interface CiPanSuoYinGeShi {
  version: 1
  logical: Record<string, LuoJiYingSheTiaoMu>
  objects: Record<string, DuiXiangTiaoMu>
}

const mo_ren_zui_da_zi_jie = 512 * 1024 * 1024
const mo_ren_ttl_hao_miao = 14 * 24 * 60 * 60 * 1000
const zui_xiao_you_xiao_yin_pin_zi_jie = 40960
const suo_yin_wen_jian_ming = 'index.json'

const tui_duan_yin_pin_kuo_zhan_ming = (nei_rong_lei_xing: string): string => {
  const jing_jian = nei_rong_lei_xing.split(';')[0].trim().toLowerCase()
  if (jing_jian === 'audio/flac' || jing_jian === 'audio/x-flac') return '.flac'
  if (jing_jian === 'audio/mp4' || jing_jian === 'audio/x-m4a') return '.m4a'
  if (jing_jian === 'audio/ogg') return '.ogg'
  if (jing_jian === 'audio/opus') return '.opus'
  if (jing_jian === 'audio/wav' || jing_jian === 'audio/x-wav') return '.wav'
  if (jing_jian === 'audio/aac') return '.aac'
  return '.mp3'
}

export const buildAudioLogicalKey = (
  lai_yuan: string,
  qu_mu_id: string,
  qing_qiu_yin_zhi: string,
  yin_yuan_fan_wei = '',
): string => `${lai_yuan}:${qu_mu_id}:${qing_qiu_yin_zhi}:${yin_yuan_fan_wei}`

export const buildAudioObjectKey = (
  shi_ji_lai_yuan: string,
  shi_ji_id: string,
  shi_ji_yin_zhi: string,
): string => `${shi_ji_lai_yuan}:${shi_ji_id}:${shi_ji_yin_zhi}`

export class AudioDiskCache {
  private readonly huan_cun_mu_lu?: string
  private readonly zui_da_zi_jie_shu: number
  private readonly ttl_hao_miao: number
  private readonly luo_ji_suo_yin = new Map<string, LuoJiYingSheTiaoMu>()
  private readonly dui_xiang_suo_yin = new Map<string, DuiXiangTiaoMu>()
  private readonly huo_yue_xie_ru_zhong = new Map<string, { logicalKey: string; abort: () => void }>()
  private xie_pan_ding_shi_qi: ReturnType<typeof setTimeout> | null = null
  private suo_yin_xie_pan_dui_lie: Promise<void> = Promise.resolve()
  private qing_li_dai_ci = 0

  constructor(
    huan_cun_mu_lu?: string,
    xuan_xiang?: { maxBytes?: number; ttlMs?: number },
  ) {
    this.huan_cun_mu_lu = huan_cun_mu_lu
    this.zui_da_zi_jie_shu = Math.max(1024 * 1024, Number(xuan_xiang?.maxBytes ?? mo_ren_zui_da_zi_jie))
    this.ttl_hao_miao = Math.max(60_000, Number(xuan_xiang?.ttlMs ?? mo_ren_ttl_hao_miao))
    if (huan_cun_mu_lu) {
      this.jia_zai_suo_yin()
      void this.qing_li_gu_er_lin_shi_wen_jian().catch(() => undefined)
    }
  }

  isEnabled(): boolean {
    return Boolean(this.huan_cun_mu_lu)
  }

  getCompleteFile(
    luo_ji_jian: string,
    xuan_xiang?: { requestedQuality?: string; strictQuality?: boolean },
  ): AudioDiskCacheLookupResult | null {
    if (!this.huan_cun_mu_lu) return null
    const luo_ji_xiang = this.luo_ji_suo_yin.get(luo_ji_jian)
    if (!luo_ji_xiang) return null
    const dui_xiang = this.dui_xiang_suo_yin.get(luo_ji_xiang.objectKey)
    if (!dui_xiang || !dui_xiang.complete) {
      this.luo_ji_suo_yin.delete(luo_ji_jian)
      this.diao_du_xie_suo_yin()
      return null
    }
    const xian_zai = Date.now()
    if (dui_xiang.expiresAt <= xian_zai) {
      this.shan_chu_dui_xiang_ji_yin_yong(luo_ji_xiang.objectKey)
      return null
    }
    const yan_ge_yin_zhi = xuan_xiang?.strictQuality ?? true
    if (yan_ge_yin_zhi && xuan_xiang?.requestedQuality && dui_xiang.actualQuality !== xuan_xiang.requestedQuality) {
      return null
    }
    const wan_zheng_lu_jing = join(this.huan_cun_mu_lu, dui_xiang.fileName)
    try {
      if (!existsSync(wan_zheng_lu_jing)) {
        this.shan_chu_dui_xiang_ji_yin_yong(luo_ji_xiang.objectKey)
        return null
      }
      const wen_jian_zhuang_tai = statSync(wan_zheng_lu_jing)
      if (!wen_jian_zhuang_tai.isFile() || wen_jian_zhuang_tai.size <= 0 || wen_jian_zhuang_tai.size !== dui_xiang.totalSize) {
        this.shan_chu_dui_xiang_ji_yin_yong(luo_ji_xiang.objectKey)
        return null
      }
    } catch {
      return null
    }
    dui_xiang.lastUsedAt = xian_zai
    luo_ji_xiang.updatedAt = xian_zai
    this.diao_du_xie_suo_yin()
    return {
      filePath: wan_zheng_lu_jing,
      contentType: dui_xiang.contentType,
      totalSize: dui_xiang.totalSize,
      actualSource: dui_xiang.actualSource,
      actualId: dui_xiang.actualId,
      actualQuality: dui_xiang.actualQuality,
      apiId: dui_xiang.apiId,
    }
  }

  createWriter(yuan_shu_ju: AudioDiskCacheWriteMeta): AudioDiskCacheWriter | null {
    if (!this.huan_cun_mu_lu) return null
    const mu_lu = this.huan_cun_mu_lu
    const dui_xiang_jian = buildAudioObjectKey(
      yuan_shu_ju.actualSource,
      yuan_shu_ju.actualId,
      yuan_shu_ju.actualQuality,
    )
    // 同对象正在写入时跳过重复写盘，避免竞争临时文件
    if (this.huo_yue_xie_ru_zhong.has(dui_xiang_jian)) return null

    try {
      mkdirSync(mu_lu, { recursive: true })
    } catch {
      return null
    }

    const kuo_zhan_ming = tui_duan_yin_pin_kuo_zhan_ming(yuan_shu_ju.contentType)
    const wen_jian_ha_xi = createHash('sha256').update(dui_xiang_jian).digest('hex').slice(0, 32)
    const zui_zhong_wen_jian_ming = `${wen_jian_ha_xi}${kuo_zhan_ming}`
    const zui_zhong_lu_jing = join(mu_lu, zui_zhong_wen_jian_ming)
    const lin_shi_lu_jing = join(mu_lu, `${zui_zhong_wen_jian_ming}.${randomBytes(6).toString('hex')}.part`)
    const qi_shi_dai_ci = this.qing_li_dai_ci

    let xie_ru_liu: ReturnType<typeof createWriteStream>
    try {
      xie_ru_liu = createWriteStream(lin_shi_lu_jing)
    } catch {
      return null
    }

    let yi_xie_zi_jie = 0
    let yi_zhong_zhi = false
    let yi_ti_jiao = false
    let chu_cuo = false

    xie_ru_liu.on('error', () => {
      chu_cuo = true
    })

    const shi_fang_biao_ji = (): void => {
      this.huo_yue_xie_ru_zhong.delete(dui_xiang_jian)
    }

    const shan_chu_lin_shi = (): void => {
      void unlink(lin_shi_lu_jing).catch(() => undefined)
    }

    const zhong_zhi_xie_ru = (): void => {
      if (yi_zhong_zhi || yi_ti_jiao) return
      yi_zhong_zhi = true
      xie_ru_liu.destroy()
      shan_chu_lin_shi()
      shi_fang_biao_ji()
    }

    this.huo_yue_xie_ru_zhong.set(dui_xiang_jian, {
      logicalKey: yuan_shu_ju.logicalKey,
      abort: zhong_zhi_xie_ru,
    })

    return {
      write: (kuai: Buffer): void => {
        if (yi_zhong_zhi || yi_ti_jiao || chu_cuo || !kuai.length) return
        yi_xie_zi_jie += kuai.length
        try {
          xie_ru_liu.write(kuai)
        } catch {
          chu_cuo = true
        }
      },
      commit: async (yu_qi_zong_zi_jie: number): Promise<boolean> => {
        if (yi_zhong_zhi || yi_ti_jiao) return false
        yi_ti_jiao = true
        try {
          if (chu_cuo || qi_shi_dai_ci !== this.qing_li_dai_ci) {
            xie_ru_liu.destroy()
            shan_chu_lin_shi()
            return false
          }
          await new Promise<void>((wan_cheng, shi_bai) => {
            if (xie_ru_liu.writableFinished) return wan_cheng()
            xie_ru_liu.once('finish', () => wan_cheng())
            xie_ru_liu.once('error', cuo_wu => shi_bai(cuo_wu))
            xie_ru_liu.end()
          })
          if (
            chu_cuo ||
            qi_shi_dai_ci !== this.qing_li_dai_ci ||
            yu_qi_zong_zi_jie <= 0 ||
            yi_xie_zi_jie !== yu_qi_zong_zi_jie ||
            yi_xie_zi_jie < zui_xiao_you_xiao_yin_pin_zi_jie
          ) {
            shan_chu_lin_shi()
            return false
          }
          const lin_shi_zhuang_tai = await stat(lin_shi_lu_jing)
          if (lin_shi_zhuang_tai.size !== yu_qi_zong_zi_jie) {
            shan_chu_lin_shi()
            return false
          }
          // 若同 objectKey 曾用不同扩展名存储，提交前清理旧文件
          const jiu_dui_xiang = this.dui_xiang_suo_yin.get(dui_xiang_jian)
          if (jiu_dui_xiang && jiu_dui_xiang.fileName !== zui_zhong_wen_jian_ming) {
            await unlink(join(mu_lu, jiu_dui_xiang.fileName)).catch(() => undefined)
          }
          try {
            await rename(lin_shi_lu_jing, zui_zhong_lu_jing)
          } catch {
            // Windows 上若目标文件已存在，尝试先删除再重命名
            await rm(zui_zhong_lu_jing, { force: true }).catch(() => undefined)
            await rename(lin_shi_lu_jing, zui_zhong_lu_jing)
          }
          const xian_zai = Date.now()
          this.dui_xiang_suo_yin.set(dui_xiang_jian, {
            fileName: zui_zhong_wen_jian_ming,
            contentType: yuan_shu_ju.contentType,
            totalSize: yu_qi_zong_zi_jie,
            complete: true,
            actualSource: yuan_shu_ju.actualSource,
            actualId: yuan_shu_ju.actualId,
            actualQuality: yuan_shu_ju.actualQuality,
            apiId: yuan_shu_ju.apiId,
            createdAt: xian_zai,
            lastUsedAt: xian_zai,
            expiresAt: xian_zai + this.ttl_hao_miao,
          })
          this.luo_ji_suo_yin.set(yuan_shu_ju.logicalKey, {
            objectKey: dui_xiang_jian,
            actualQuality: yuan_shu_ju.actualQuality,
            requestedQuality: yuan_shu_ju.requestedQuality,
            updatedAt: xian_zai,
          })
          this.diao_du_xie_suo_yin()
          void this.tao_tai_chao_xian().catch(() => undefined)
          return true
        } catch {
          shan_chu_lin_shi()
          return false
        } finally {
          shi_fang_biao_ji()
        }
      },
      abort: zhong_zhi_xie_ru,
    }
  }

  evictByLogicalKey(luo_ji_jian: string): void {
    // 同步中止与该逻辑键关联的所有在途写入流（含 L1 续传写流），防止旧坏流复活写回索引
    for (const [, huo_yue_xie_ru] of [...this.huo_yue_xie_ru_zhong.entries()]) {
      if (huo_yue_xie_ru.logicalKey === luo_ji_jian) {
        huo_yue_xie_ru.abort()
      }
    }
    const luo_ji_xiang = this.luo_ji_suo_yin.get(luo_ji_jian)
    if (!luo_ji_xiang) return
    this.luo_ji_suo_yin.delete(luo_ji_jian)
    const reng_bei_yin_yong = [...this.luo_ji_suo_yin.values()].some(xiang => xiang.objectKey === luo_ji_xiang.objectKey)
    if (!reng_bei_yin_yong) {
      const dui_xiang = this.dui_xiang_suo_yin.get(luo_ji_xiang.objectKey)
      this.dui_xiang_suo_yin.delete(luo_ji_xiang.objectKey)
      if (dui_xiang && this.huan_cun_mu_lu) {
        void unlink(join(this.huan_cun_mu_lu, dui_xiang.fileName)).catch(() => undefined)
      }
    }
    this.diao_du_xie_suo_yin()
  }

  async getStats(): Promise<{ bytes: number; files: number }> {
    if (!this.huan_cun_mu_lu || !existsSync(this.huan_cun_mu_lu)) {
      return { bytes: 0, files: 0 }
    }
    try {
      const wen_jian_lie_biao = await readdir(this.huan_cun_mu_lu)
      let zong_zi_jie = 0
      let wen_jian_shu = 0
      for (const wen_jian_ming of wen_jian_lie_biao) {
        if (wen_jian_ming === suo_yin_wen_jian_ming || wen_jian_ming.endsWith('.part')) continue
        try {
          const zhuang_tai = await stat(join(this.huan_cun_mu_lu, wen_jian_ming))
          if (zhuang_tai.isFile()) {
            zong_zi_jie += zhuang_tai.size
            wen_jian_shu += 1
          }
        } catch {
          // 忽略并发清理导致的单文件读取失败
        }
      }
      return { bytes: zong_zi_jie, files: wen_jian_shu }
    } catch {
      return { bytes: 0, files: 0 }
    }
  }

  async clear(): Promise<number> {
    this.qing_li_dai_ci += 1
    if (this.xie_pan_ding_shi_qi) {
      clearTimeout(this.xie_pan_ding_shi_qi)
      this.xie_pan_ding_shi_qi = null
    }
    // 清理前先销毁全部在途写流，释放 Windows 文件句柄，避免 .part 无法删除
    for (const huo_yue_xie_ru of [...this.huo_yue_xie_ru_zhong.values()]) {
      huo_yue_xie_ru.abort()
    }
    this.huo_yue_xie_ru_zhong.clear()
    this.luo_ji_suo_yin.clear()
    this.dui_xiang_suo_yin.clear()
    if (!this.huan_cun_mu_lu || !existsSync(this.huan_cun_mu_lu)) return 0
    let qing_li_zi_jie = 0
    try {
      const wen_jian_lie_biao = await readdir(this.huan_cun_mu_lu)
      for (const wen_jian_ming of wen_jian_lie_biao) {
        const wan_zheng_lu_jing = join(this.huan_cun_mu_lu, wen_jian_ming)
        try {
          const zhuang_tai = await stat(wan_zheng_lu_jing)
          if (!zhuang_tai.isFile()) continue
          await unlink(wan_zheng_lu_jing)
          if (wen_jian_ming !== suo_yin_wen_jian_ming && !wen_jian_ming.endsWith('.part')) {
            qing_li_zi_jie += zhuang_tai.size
          }
        } catch {
          // 忽略正被占用的文件
        }
      }
    } catch {
      // 忽略目录不可读
    }
    return qing_li_zi_jie
  }

  flushSync(): void {
    if (this.xie_pan_ding_shi_qi) {
      clearTimeout(this.xie_pan_ding_shi_qi)
      this.xie_pan_ding_shi_qi = null
    }
    if (!this.huan_cun_mu_lu) return
    try {
      mkdirSync(this.huan_cun_mu_lu, { recursive: true })
      const zai_he: CiPanSuoYinGeShi = {
        version: 1,
        logical: Object.fromEntries(this.luo_ji_suo_yin.entries()),
        objects: Object.fromEntries(this.dui_xiang_suo_yin.entries()),
      }
      writeFileSync(join(this.huan_cun_mu_lu, suo_yin_wen_jian_ming), JSON.stringify(zai_he), 'utf8')
    } catch {
      // 忽略同步写盘异常
    }
  }

  private shan_chu_dui_xiang_ji_yin_yong(dui_xiang_jian: string): void {
    const dui_xiang = this.dui_xiang_suo_yin.get(dui_xiang_jian)
    this.dui_xiang_suo_yin.delete(dui_xiang_jian)
    for (const [luo_ji_jian, ying_she] of this.luo_ji_suo_yin.entries()) {
      if (ying_she.objectKey === dui_xiang_jian) this.luo_ji_suo_yin.delete(luo_ji_jian)
    }
    if (dui_xiang && this.huan_cun_mu_lu) {
      void unlink(join(this.huan_cun_mu_lu, dui_xiang.fileName)).catch(() => undefined)
    }
    this.diao_du_xie_suo_yin()
  }

  private async tao_tai_chao_xian(): Promise<void> {
    if (!this.huan_cun_mu_lu) return
    const xian_zai = Date.now()
    for (const [dui_xiang_jian, dui_xiang] of [...this.dui_xiang_suo_yin.entries()]) {
      if (dui_xiang.expiresAt <= xian_zai) {
        this.shan_chu_dui_xiang_ji_yin_yong(dui_xiang_jian)
      }
    }
    let zong_zi_jie = 0
    for (const dui_xiang of this.dui_xiang_suo_yin.values()) zong_zi_jie += dui_xiang.totalSize
    if (zong_zi_jie <= this.zui_da_zi_jie_shu) return

    const pai_xu_lie_biao = [...this.dui_xiang_suo_yin.entries()].sort(
      (jia, yi) => jia[1].lastUsedAt - yi[1].lastUsedAt,
    )
    for (const [dui_xiang_jian, dui_xiang] of pai_xu_lie_biao) {
      if (zong_zi_jie <= this.zui_da_zi_jie_shu) break
      this.dui_xiang_suo_yin.delete(dui_xiang_jian)
      for (const [luo_ji_jian, ying_she] of this.luo_ji_suo_yin.entries()) {
        if (ying_she.objectKey === dui_xiang_jian) this.luo_ji_suo_yin.delete(luo_ji_jian)
      }
      await unlink(join(this.huan_cun_mu_lu, dui_xiang.fileName)).catch(() => undefined)
      zong_zi_jie -= dui_xiang.totalSize
    }
    this.diao_du_xie_suo_yin()
  }

  private diao_du_xie_suo_yin(): void {
    if (!this.huan_cun_mu_lu || this.xie_pan_ding_shi_qi) return
    this.xie_pan_ding_shi_qi = setTimeout(() => {
      this.xie_pan_ding_shi_qi = null
      void this.yi_bu_xie_suo_yin()
    }, 800)
    this.xie_pan_ding_shi_qi.unref?.()
  }

  private yi_bu_xie_suo_yin(): Promise<void> {
    if (!this.huan_cun_mu_lu) return Promise.resolve()
    const mu_lu = this.huan_cun_mu_lu
    this.suo_yin_xie_pan_dui_lie = this.suo_yin_xie_pan_dui_lie
      .catch(() => undefined)
      .then(async () => {
        try {
          await mkdir(mu_lu, { recursive: true })
          const zai_he: CiPanSuoYinGeShi = {
            version: 1,
            logical: Object.fromEntries(this.luo_ji_suo_yin.entries()),
            objects: Object.fromEntries(this.dui_xiang_suo_yin.entries()),
          }
          const lin_shi_suo_yin = join(mu_lu, `${suo_yin_wen_jian_ming}.${randomBytes(4).toString('hex')}.tmp`)
          const mu_biao_suo_yin = join(mu_lu, suo_yin_wen_jian_ming)
          await writeFile(lin_shi_suo_yin, JSON.stringify(zai_he), 'utf8')
          try {
            await rename(lin_shi_suo_yin, mu_biao_suo_yin)
          } catch {
            await rm(mu_biao_suo_yin, { force: true }).catch(() => undefined)
            await rename(lin_shi_suo_yin, mu_biao_suo_yin)
          }
        } catch {
          // 忽略索引写盘异常
        }
      })
    return this.suo_yin_xie_pan_dui_lie
  }

  private jia_zai_suo_yin(): void {
    if (!this.huan_cun_mu_lu) return
    const suo_yin_lu_jing = join(this.huan_cun_mu_lu, suo_yin_wen_jian_ming)
    if (!existsSync(suo_yin_lu_jing)) return
    try {
      const jie_xi = JSON.parse(readFileSync(suo_yin_lu_jing, 'utf8')) as Partial<CiPanSuoYinGeShi>
      if (!jie_xi || typeof jie_xi !== 'object') return
      const xian_zai = Date.now()
      if (jie_xi.objects && typeof jie_xi.objects === 'object') {
        for (const [dui_xiang_jian, dui_xiang] of Object.entries(jie_xi.objects)) {
          if (!dui_xiang || !dui_xiang.fileName || !dui_xiang.complete || dui_xiang.expiresAt <= xian_zai) continue
          this.dui_xiang_suo_yin.set(dui_xiang_jian, dui_xiang)
        }
      }
      if (jie_xi.logical && typeof jie_xi.logical === 'object') {
        for (const [luo_ji_jian, ying_she] of Object.entries(jie_xi.logical)) {
          if (!ying_she || !ying_she.objectKey || !this.dui_xiang_suo_yin.has(ying_she.objectKey)) continue
          this.luo_ji_suo_yin.set(luo_ji_jian, ying_she)
        }
      }
    } catch {
      // 索引异常时安全重建
    }
  }

  private async qing_li_gu_er_lin_shi_wen_jian(): Promise<void> {
    if (!this.huan_cun_mu_lu || !existsSync(this.huan_cun_mu_lu)) return
    const wen_jian_lie_biao = await readdir(this.huan_cun_mu_lu)
    const yi_zhi_wen_jian_ji = new Set([...this.dui_xiang_suo_yin.values()].map(xiang => xiang.fileName))
    for (const wen_jian_ming of wen_jian_lie_biao) {
      if (wen_jian_ming === suo_yin_wen_jian_ming) continue
      if (wen_jian_ming.endsWith('.part') || wen_jian_ming.endsWith('.tmp') || !yi_zhi_wen_jian_ji.has(wen_jian_ming)) {
        await unlink(join(this.huan_cun_mu_lu, wen_jian_ming)).catch(() => undefined)
      }
    }
  }
}

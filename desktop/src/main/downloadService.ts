import { app } from 'electron'
import { randomUUID } from 'node:crypto'
import { createWriteStream, existsSync, mkdirSync, renameSync, unlinkSync } from 'node:fs'
import { unlink } from 'node:fs/promises'
import { extname, join, resolve } from 'node:path'
import { Readable } from 'node:stream'
import type { AudioQuality, DownloadRecord, Track } from '../shared/ipcTypes'
import { isPrivateHost, platformHeaders } from './audioProxy'
import type { JsonStorage } from './storage'
import type { MusicService } from './musicService'

export function sanitizeFileName(yuan_shi_ming_cheng: string): string {
  const an_quan_ming_cheng = String(yuan_shi_ming_cheng || '未命名歌曲')
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, '_')
    .replace(/[. ]+$/g, '')
    .trim()
  return (an_quan_ming_cheng || '未命名歌曲').slice(0, 180)
}

const mo_ren_xia_zai_mu_lu = (): string => {
  try {
    return join(app.getPath('music'), 'MUSIC++')
  } catch {
    return join(process.cwd(), '.music-plus-downloads')
  }
}

const tui_duan_kuo_zhan_ming = (nei_rong_lei_xing: string, yuan_shi_di_zhi: string, yin_zhi: string): string => {
  const xiao_xie_lei_xing = nei_rong_lei_xing.toLowerCase()
  if (xiao_xie_lei_xing.includes('flac')) return '.flac'
  if (xiao_xie_lei_xing.includes('mp4') || xiao_xie_lei_xing.includes('m4a') || xiao_xie_lei_xing.includes('aac')) return '.m4a'
  if (xiao_xie_lei_xing.includes('mpeg') || xiao_xie_lei_xing.includes('mp3')) return '.mp3'
  const lu_jing_kuo_zhan = extname(new URL(yuan_shi_di_zhi).pathname).toLowerCase()
  if (['.flac', '.mp3', '.m4a'].includes(lu_jing_kuo_zhan)) return lu_jing_kuo_zhan
  return yin_zhi.includes('flac') ? '.flac' : '.mp3'
}

const gui_fan_lu_jing_bi_jiao_jian = (wen_jian_lu_jing: string): string => {
  const jue_dui_lu_jing = resolve(wen_jian_lu_jing)
  return process.platform === 'win32' ? jue_dui_lu_jing.toLowerCase() : jue_dui_lu_jing
}

const shi_zai_xian_lai_yuan = (lai_yuan: unknown): boolean =>
  typeof lai_yuan === 'string' && lai_yuan.length > 0 && lai_yuan !== 'local'

const ti_qu_yuan_shi_lai_yuan_yuan_shu_ju = (yuan_qu_mu: Track) => {
  const zai_xian_lai_yuan = shi_zai_xian_lai_yuan(yuan_qu_mu.source)
    ? yuan_qu_mu.source
    : (shi_zai_xian_lai_yuan(yuan_qu_mu.meta?.originSource) ? yuan_qu_mu.meta?.originSource : undefined)
  const yuan_shi_biao_shi = shi_zai_xian_lai_yuan(yuan_qu_mu.source)
    ? yuan_qu_mu.id
    : yuan_qu_mu.meta?.originId
  const yuan_shi_songmid = yuan_qu_mu.songmid ?? yuan_qu_mu.meta?.originSongmid ?? yuan_qu_mu.meta?.songId ?? yuan_qu_mu.songId
  return {
    ...(zai_xian_lai_yuan ? { originSource: zai_xian_lai_yuan } : {}),
    ...(yuan_shi_biao_shi ? { originId: yuan_shi_biao_shi } : {}),
    ...(yuan_shi_songmid != null ? { originSongmid: yuan_shi_songmid } : {}),
    ...(yuan_qu_mu.lrcUrl ?? yuan_qu_mu.meta?.lrcUrl ? { lrcUrl: yuan_qu_mu.lrcUrl ?? yuan_qu_mu.meta?.lrcUrl } : {}),
    ...(yuan_qu_mu.mrcUrl ?? yuan_qu_mu.meta?.mrcUrl ? { mrcUrl: yuan_qu_mu.mrcUrl ?? yuan_qu_mu.meta?.mrcUrl } : {}),
    ...(yuan_qu_mu.trcUrl ?? yuan_qu_mu.meta?.trcUrl ? { trcUrl: yuan_qu_mu.trcUrl ?? yuan_qu_mu.meta?.trcUrl } : {}),
    ...(yuan_qu_mu.hash ?? yuan_qu_mu.meta?.hash ? { hash: yuan_qu_mu.hash ?? yuan_qu_mu.meta?.hash } : {}),
    ...(yuan_qu_mu.strMediaMid ?? yuan_qu_mu.meta?.strMediaMid ? { strMediaMid: yuan_qu_mu.strMediaMid ?? yuan_qu_mu.meta?.strMediaMid } : {}),
    ...(yuan_qu_mu.copyrightId ?? yuan_qu_mu.meta?.copyrightId ? { copyrightId: yuan_qu_mu.copyrightId ?? yuan_qu_mu.meta?.copyrightId } : {}),
    ...(yuan_qu_mu.songId ?? yuan_qu_mu.meta?.id ? { id: yuan_qu_mu.songId ?? yuan_qu_mu.meta?.id } : {}),
  }
}

const gou_jian_ben_di_qu_mu = (
  ji_lu: DownloadRecord,
  wen_jian_lu_jing: string,
  yi_you_biao_shi?: string,
  ge_ci?: { lyric?: string; tlyric?: string; rlyric?: string; lxlyric?: string },
): Track => {
  const kuo_zhan_ming = extname(wen_jian_lu_jing).slice(1).toLowerCase() || undefined
  const yuan_qu_mu = ji_lu.track
  const feng_mian = yuan_qu_mu.img ?? yuan_qu_mu.meta?.picUrl
  const zhuan_ji_ming = yuan_qu_mu.albumName ?? yuan_qu_mu.meta?.albumName
  const zhu_ge_ci = ge_ci?.lyric?.trim() ? ge_ci.lyric : yuan_qu_mu.lrc
  const yi_wen_ge_ci = ge_ci?.tlyric?.trim() ? ge_ci.tlyric : yuan_qu_mu.tlyric
  const luo_ma_ge_ci = ge_ci?.rlyric?.trim() ? ge_ci.rlyric : yuan_qu_mu.rlyric
  const zhu_zi_ge_ci = ge_ci?.lxlyric?.trim() ? ge_ci.lxlyric : yuan_qu_mu.lxlyric
  return {
    id: yi_you_biao_shi ?? `local:${randomUUID()}`,
    source: 'local',
    name: yuan_qu_mu.name || '未命名歌曲',
    singer: yuan_qu_mu.singer || '',
    ...(zhuan_ji_ming ? { albumName: zhuan_ji_ming } : {}),
    ...(feng_mian ? { img: feng_mian } : {}),
    ...(yuan_qu_mu.interval ? { interval: yuan_qu_mu.interval } : {}),
    ...(zhu_ge_ci ? { lrc: zhu_ge_ci } : {}),
    ...(yi_wen_ge_ci ? { tlyric: yi_wen_ge_ci } : {}),
    ...(luo_ma_ge_ci ? { rlyric: luo_ma_ge_ci } : {}),
    ...(zhu_zi_ge_ci ? { lxlyric: zhu_zi_ge_ci } : {}),
    filePath: wen_jian_lu_jing,
    ...(kuo_zhan_ming ? { ext: kuo_zhan_ming } : {}),
    meta: {
      ...(yuan_qu_mu.meta ?? {}),
      ...ti_qu_yuan_shi_lai_yuan_yuan_shu_ju(yuan_qu_mu),
      ...(zhuan_ji_ming ? { albumName: zhuan_ji_ming } : {}),
      ...(feng_mian ? { picUrl: feng_mian } : {}),
      filePath: wen_jian_lu_jing,
      ...(kuo_zhan_ming ? { ext: kuo_zhan_ming } : {}),
    },
  }
}

type JinDuJianTingQi = (ji_lu_lie_biao: DownloadRecord[]) => void
type BenDiQuMuJianTingQi = (qu_mu_lie_biao: Track[]) => void

export class DownloadService {
  private readonly kong_zhi_qi_biao = new Map<string, AbortController>()
  private readonly xia_zai_ren_wu_biao = new Map<string, Promise<void>>()
  private readonly jin_du_jian_ting_ji = new Set<JinDuJianTingQi>()
  private readonly ben_di_qu_mu_jian_ting_ji = new Set<BenDiQuMuJianTingQi>()
  private shang_ci_fa_song_shi_jian = 0
  private fa_song_ding_shi_qi: ReturnType<typeof setTimeout> | null = null
  private dai_fa_song_ji_lu: DownloadRecord[] | null = null

  constructor(
    private readonly cun_chu: JsonStorage,
    private readonly yin_yue_fu_wu: MusicService,
    private readonly tong_zhi_chuang_kou?: (ji_lu_lie_biao: DownloadRecord[]) => void,
    private readonly lian_jie_chao_shi_hao_miao = 20000,
    private readonly tong_zhi_ben_di_qu_mu?: BenDiQuMuJianTingQi,
  ) {
    const chu_shi_zhuang_tai = this.cun_chu.get()
    const chu_shi_ji_lu = chu_shi_zhuang_tai.downloads ?? []
    for (const ji_lu of chu_shi_ji_lu) {
      if (ji_lu.status === 'downloading' && ji_lu.filePath) this.qing_li_part_tong_bu(ji_lu.filePath)
    }
    const xiu_fu_hou_ji_lu = chu_shi_ji_lu.map(ji_lu =>
      ji_lu.status === 'downloading'
        ? { ...ji_lu, status: 'failed' as const, error: '应用退出时下载未完成' }
        : ji_lu,
    )
    const ben_di_qu_mu_lie_biao = [...(chu_shi_zhuang_tai.localTracks ?? [])]
    const yi_you_lu_jing_suo_yin = new Map<string, number>()
    ben_di_qu_mu_lie_biao.forEach((qu_mu, suo_yin) => {
      if (qu_mu.filePath) yi_you_lu_jing_suo_yin.set(gui_fan_lu_jing_bi_jiao_jian(qu_mu.filePath), suo_yin)
    })
    const dai_hui_tian_qu_mu: Track[] = []
    let ben_di_qu_mu_yi_bian_geng = false
    const tong_bu_hou_ji_lu = xiu_fu_hou_ji_lu.map(ji_lu => {
      if (ji_lu.status !== 'completed' || !ji_lu.filePath) return ji_lu
      const bi_jiao_jian = gui_fan_lu_jing_bi_jiao_jian(ji_lu.filePath)
      const yi_you_suo_yin = yi_you_lu_jing_suo_yin.get(bi_jiao_jian)
      if (ji_lu.syncedToLocal) {
        if (yi_you_suo_yin != null) {
          const yi_you_qu_mu = ben_di_qu_mu_lie_biao[yi_you_suo_yin]
          const lai_yuan_yuan_shu_ju = ti_qu_yuan_shi_lai_yuan_yuan_shu_ju(ji_lu.track)
          const xu_yao_bu_qi_lai_yuan = Boolean(lai_yuan_yuan_shu_ju.originSource) && !yi_you_qu_mu.meta?.originSource
          const xu_yao_bu_qi_ge_ci = Boolean(ji_lu.track.lrc?.trim()) && !yi_you_qu_mu.lrc?.trim()
          if (xu_yao_bu_qi_lai_yuan || xu_yao_bu_qi_ge_ci) {
            ben_di_qu_mu_lie_biao[yi_you_suo_yin] = {
              ...yi_you_qu_mu,
              ...(xu_yao_bu_qi_ge_ci ? {
                lrc: ji_lu.track.lrc,
                ...(ji_lu.track.tlyric ? { tlyric: ji_lu.track.tlyric } : {}),
                ...(ji_lu.track.rlyric ? { rlyric: ji_lu.track.rlyric } : {}),
                ...(ji_lu.track.lxlyric ? { lxlyric: ji_lu.track.lxlyric } : {}),
              } : {}),
              meta: {
                ...(yi_you_qu_mu.meta ?? {}),
                ...(xu_yao_bu_qi_lai_yuan ? lai_yuan_yuan_shu_ju : {}),
              },
            }
            ben_di_qu_mu_yi_bian_geng = true
          }
        }
        return ji_lu
      }
      if (!existsSync(ji_lu.filePath)) return ji_lu
      if (yi_you_suo_yin == null) {
        yi_you_lu_jing_suo_yin.set(bi_jiao_jian, -1)
        dai_hui_tian_qu_mu.push(gou_jian_ben_di_qu_mu(ji_lu, ji_lu.filePath))
        ben_di_qu_mu_yi_bian_geng = true
      }
      return { ...ji_lu, syncedToLocal: true }
    })
    const xia_zai_ji_lu_yi_bian_geng = JSON.stringify(chu_shi_ji_lu) !== JSON.stringify(tong_bu_hou_ji_lu)
    if (ben_di_qu_mu_yi_bian_geng || xia_zai_ji_lu_yi_bian_geng) {
      const geng_xin_bu_ding: { downloads?: DownloadRecord[]; localTracks?: Track[] } = {}
      if (xia_zai_ji_lu_yi_bian_geng) geng_xin_bu_ding.downloads = tong_bu_hou_ji_lu
      if (ben_di_qu_mu_yi_bian_geng) geng_xin_bu_ding.localTracks = [...dai_hui_tian_qu_mu, ...ben_di_qu_mu_lie_biao]
      this.cun_chu.patch(geng_xin_bu_ding)
    }
  }

  list(): DownloadRecord[] {
    return this.cun_chu.get().downloads ?? []
  }

  onProgress(jian_ting_qi: JinDuJianTingQi): () => void {
    this.jin_du_jian_ting_ji.add(jian_ting_qi)
    return () => this.jin_du_jian_ting_ji.delete(jian_ting_qi)
  }

  onLocalTracksChange(jian_ting_qi: BenDiQuMuJianTingQi): () => void {
    this.ben_di_qu_mu_jian_ting_ji.add(jian_ting_qi)
    return () => this.ben_di_qu_mu_jian_ting_ji.delete(jian_ting_qi)
  }

  async start(qu_mu: Track, yin_zhi: AudioQuality = this.cun_chu.get().setting.playQuality): Promise<DownloadRecord> {
    const ji_lu_biao_shi_5 = randomUUID()
    const xia_zai_mu_lu = this.cun_chu.get().setting.downloadDir || mo_ren_xia_zai_mu_lu()
    mkdirSync(xia_zai_mu_lu, { recursive: true })
    const ji_chu_wen_jian_ming = sanitizeFileName(`${qu_mu.name} - ${qu_mu.singer}`)
    const xin_ji_lu: DownloadRecord = {
      id: ji_lu_biao_shi_5,
      track: structuredClone(qu_mu),
      filePath: join(xia_zai_mu_lu, ji_chu_wen_jian_ming),
      quality: yin_zhi,
      size: 0,
      receivedBytes: 0,
      status: 'downloading',
      progress: 0,
      createdAt: Date.now(),
    }
    this.bao_cun_ji_lu([xin_ji_lu, ...this.list()])
    const xia_zai_ren_wu = this.zhi_xing_xia_zai(xin_ji_lu)
      .catch(cuo_wu => this.biao_ji_shi_bai(xin_ji_lu.id, cuo_wu instanceof Error ? cuo_wu.message : String(cuo_wu)))
      .finally(() => {
        this.xia_zai_ren_wu_biao.delete(xin_ji_lu.id)
      })
    this.xia_zai_ren_wu_biao.set(xin_ji_lu.id, xia_zai_ren_wu)
    return structuredClone(xin_ji_lu)
  }

  async cancel(ji_lu_biao_shi_4: string): Promise<DownloadRecord[]> {
    this.kong_zhi_qi_biao.get(ji_lu_biao_shi_4)?.abort()
    await this.xia_zai_ren_wu_biao.get(ji_lu_biao_shi_4)?.catch(() => undefined)
    const geng_xin_hou_lie_biao = this.list().map(ji_lu =>
      ji_lu.id === ji_lu_biao_shi_4 && ji_lu.status === 'downloading'
        ? { ...ji_lu, status: 'canceled' as const }
        : ji_lu,
    )
    this.bao_cun_ji_lu(geng_xin_hou_lie_biao)
    return geng_xin_hou_lie_biao
  }

  async retry(ji_lu_biao_shi: string): Promise<DownloadRecord> {
    const ji_lu = this.list().find(xiang => xiang.id === ji_lu_biao_shi)
    if (!ji_lu) throw new Error('下载记录不存在')
    if (ji_lu.status === 'downloading') return structuredClone(ji_lu)
    const xia_zai_mu_lu = this.cun_chu.get().setting.downloadDir || mo_ren_xia_zai_mu_lu()
    mkdirSync(xia_zai_mu_lu, { recursive: true })
    const xin_ji_lu: DownloadRecord = { ...ji_lu, filePath: join(xia_zai_mu_lu, sanitizeFileName(`${ji_lu.track.name} - ${ji_lu.track.singer}`)), status: 'downloading', progress: 0, receivedBytes: 0, error: undefined, createdAt: Date.now(), syncedToLocal: undefined }
    this.bao_cun_ji_lu(this.list().map(xiang => xiang.id === ji_lu_biao_shi ? xin_ji_lu : xiang))
    const ren_wu = this.zhi_xing_xia_zai(xin_ji_lu).catch(cuo_wu => this.biao_ji_shi_bai(xin_ji_lu.id, cuo_wu instanceof Error ? cuo_wu.message : String(cuo_wu))).finally(() => this.xia_zai_ren_wu_biao.delete(xin_ji_lu.id))
    this.xia_zai_ren_wu_biao.set(xin_ji_lu.id, ren_wu)
    return structuredClone(xin_ji_lu)
  }

  abortAllSync(): void {
    for (const kong_zhi_qi of this.kong_zhi_qi_biao.values()) kong_zhi_qi.abort()
    this.kong_zhi_qi_biao.clear()
    if (this.fa_song_ding_shi_qi) {
      clearTimeout(this.fa_song_ding_shi_qi)
      this.fa_song_ding_shi_qi = null
    }
    this.dai_fa_song_ji_lu = null
    let you_bian_geng = false
    const ji_lu_lie_biao = this.list().map(ji_lu => {
      if (ji_lu.status !== 'downloading') return ji_lu
      you_bian_geng = true
      if (ji_lu.filePath) this.qing_li_part_tong_bu(ji_lu.filePath)
      return { ...ji_lu, status: 'failed' as const, error: '应用退出时下载未完成' }
    })
    if (you_bian_geng) this.cun_chu.set('downloads', ji_lu_lie_biao)
  }

  async remove(ji_lu_biao_shi_3: string, shan_chu_wen_jian = false): Promise<DownloadRecord[]> {
    const mu_biao_ji_lu = this.list().find(xiang => xiang.id === ji_lu_biao_shi_3)
    this.kong_zhi_qi_biao.get(ji_lu_biao_shi_3)?.abort()
    await this.xia_zai_ren_wu_biao.get(ji_lu_biao_shi_3)?.catch(() => undefined)
    this.kong_zhi_qi_biao.delete(ji_lu_biao_shi_3)
    const zui_xin_mu_biao = this.list().find(xiang => xiang.id === ji_lu_biao_shi_3) ?? mu_biao_ji_lu
    if (zui_xin_mu_biao?.filePath) this.qing_li_part_tong_bu(zui_xin_mu_biao.filePath)
    if (shan_chu_wen_jian && zui_xin_mu_biao?.filePath) {
      if (existsSync(zui_xin_mu_biao.filePath)) {
        try {
          unlinkSync(zui_xin_mu_biao.filePath)
        } catch {
          // 文件可能仍被系统短暂占用
        }
      }
      if (!existsSync(zui_xin_mu_biao.filePath)) {
        this.cong_ben_di_qu_ku_yi_chu(zui_xin_mu_biao.filePath)
      }
    }
    const sheng_yu_lie_biao = this.list().filter(xiang => xiang.id !== ji_lu_biao_shi_3)
    this.bao_cun_ji_lu(sheng_yu_lie_biao)
    return sheng_yu_lie_biao
  }

  private async zhi_xing_xia_zai(ji_lu: DownloadRecord): Promise<void> {
    const kong_zhi_qi = new AbortController()
    this.kong_zhi_qi_biao.set(ji_lu.id, kong_zhi_qi)
    let zui_zhong_lu_jing = ji_lu.filePath
    let xie_ru_liu: ReturnType<typeof createWriteStream> | null = null
    let yi_chuang_jian_xie_ru_liu = false
    let shi_fou_lian_jie_chao_shi = false

    try {
      const jie_xi_jie_guo = await this.yin_yue_fu_wu.resolve(ji_lu.track, { quality: ji_lu.quality as AudioQuality, skipDiskCache: true })
      if (kong_zhi_qi.signal.aborted) {
        this.geng_xin_ji_lu(ji_lu.id, { status: 'canceled' })
        return
      }

      let jie_xi_di_zhi: URL
      try {
        jie_xi_di_zhi = new URL(jie_xi_jie_guo.rawUrl)
      } catch {
        throw new Error('下载地址无效')
      }
      if (jie_xi_di_zhi.protocol !== 'http:' && jie_xi_di_zhi.protocol !== 'https:') {
        throw new Error('下载地址协议不受支持，仅允许 HTTP/HTTPS')
      }
      if (isPrivateHost(jie_xi_di_zhi.hostname)) {
        throw new Error('下载地址被安全策略拒绝（禁止访问内网或本机地址）')
      }

      const chao_shi_wen_an = `下载连接超时（${Math.round(this.lian_jie_chao_shi_hao_miao / 1000) || 1}秒未收到响应头）`
      const lian_jie_chao_shi_qi = setTimeout(() => {
        shi_fou_lian_jie_chao_shi = true
        kong_zhi_qi.abort(new Error(chao_shi_wen_an))
      }, this.lian_jie_chao_shi_hao_miao)

      let shang_you_xiang_ying: Response
      try {
        shang_you_xiang_ying = await fetch(jie_xi_di_zhi, {
          signal: kong_zhi_qi.signal,
          headers: platformHeaders(jie_xi_di_zhi.hostname),
          redirect: 'follow',
        })
      } finally {
        clearTimeout(lian_jie_chao_shi_qi)
      }

      if (shang_you_xiang_ying.url) {
        const chong_ding_xiang_di_zhi = new URL(shang_you_xiang_ying.url)
        if (
          (chong_ding_xiang_di_zhi.protocol !== 'http:' && chong_ding_xiang_di_zhi.protocol !== 'https:') ||
          isPrivateHost(chong_ding_xiang_di_zhi.hostname)
        ) {
          void shang_you_xiang_ying.body?.cancel().catch(() => undefined)
          throw new Error('下载重定向地址被安全策略拒绝')
        }
      }

      if (!shang_you_xiang_ying.ok || !shang_you_xiang_ying.body) {
        void shang_you_xiang_ying.body?.cancel().catch(() => undefined)
        throw new Error(`下载请求失败（${shang_you_xiang_ying.status}）`)
      }

      const zong_zi_jie_shu = Number(shang_you_xiang_ying.headers.get('content-length') ?? 0)
      const kuo_zhan_ming = tui_duan_kuo_zhan_ming(
        shang_you_xiang_ying.headers.get('content-type') ?? '',
        jie_xi_jie_guo.rawUrl,
        ji_lu.quality,
      )
      const wu_kuo_zhan_lu_jing = zui_zhong_lu_jing.toLowerCase().endsWith(kuo_zhan_ming)
        ? zui_zhong_lu_jing.slice(0, -kuo_zhan_ming.length)
        : zui_zhong_lu_jing

      const zhan_yong_lu_jing_ji = new Set(
        this.list()
          .filter(xiang => xiang.id !== ji_lu.id && xiang.status === 'downloading' && Boolean(xiang.filePath))
          .map(xiang => gui_fan_lu_jing_bi_jiao_jian(xiang.filePath)),
      )

      zui_zhong_lu_jing = `${wu_kuo_zhan_lu_jing}${kuo_zhan_ming}`
      let chong_ming_xu_hao = 1
      while (existsSync(zui_zhong_lu_jing) || zhan_yong_lu_jing_ji.has(gui_fan_lu_jing_bi_jiao_jian(zui_zhong_lu_jing))) {
        zui_zhong_lu_jing = `${wu_kuo_zhan_lu_jing} (${chong_ming_xu_hao})${kuo_zhan_ming}`
        chong_ming_xu_hao += 1
      }

      this.geng_xin_ji_lu(ji_lu.id, { filePath: zui_zhong_lu_jing, size: zong_zi_jie_shu })

      const lin_shi_lu_jing = `${zui_zhong_lu_jing}.part`
      this.qing_li_part_tong_bu(zui_zhong_lu_jing)
      xie_ru_liu = createWriteStream(lin_shi_lu_jing)
      yi_chuang_jian_xie_ru_liu = true
      const du_qu_liu = Readable.fromWeb(shang_you_xiang_ying.body as any)
      let yi_jie_shou_zi_jie = 0
      du_qu_liu.on('data', (shu_ju_kuai: Buffer) => {
        if (kong_zhi_qi.signal.aborted) return
        yi_jie_shou_zi_jie += shu_ju_kuai.length
        const xia_zai_jin_du = zong_zi_jie_shu > 0 ? Math.min(1, yi_jie_shou_zi_jie / zong_zi_jie_shu) : 0
        this.geng_xin_ji_lu(ji_lu.id, { receivedBytes: yi_jie_shou_zi_jie, size: zong_zi_jie_shu, progress: xia_zai_jin_du })
      })

      await new Promise<void>((wan_cheng, ju_jue) => {
        let yi_finish = false
        let yi_close = false
        const jian_cha_guan_bi = (): void => {
          if (yi_finish && yi_close) {
            qing_li_zhong_zhi_jian_ting()
            wan_cheng()
          }
        }
        const zhong_zhi_chu_li = (): void => {
          const zhong_zhi_cuo_wu = new Error('下载已取消')
          if (!du_qu_liu.destroyed) du_qu_liu.destroy(zhong_zhi_cuo_wu)
          if (xie_ru_liu && !xie_ru_liu.destroyed) xie_ru_liu.destroy()
          ju_jue(zhong_zhi_cuo_wu)
        }
        if (kong_zhi_qi.signal.aborted) {
          zhong_zhi_chu_li()
          return
        }
        kong_zhi_qi.signal.addEventListener('abort', zhong_zhi_chu_li, { once: true })
        const qing_li_zhong_zhi_jian_ting = (): void => {
          kong_zhi_qi.signal.removeEventListener('abort', zhong_zhi_chu_li)
        }
        du_qu_liu.once('error', cuo_wu => {
          qing_li_zhong_zhi_jian_ting()
          ju_jue(cuo_wu)
        })
        xie_ru_liu!.once('error', cuo_wu => {
          qing_li_zhong_zhi_jian_ting()
          ju_jue(cuo_wu)
        })
        xie_ru_liu!.once('finish', () => {
          yi_finish = true
          jian_cha_guan_bi()
        })
        xie_ru_liu!.once('close', () => { yi_close = true; jian_cha_guan_bi() })
        du_qu_liu.pipe(xie_ru_liu!)
      })

      if (kong_zhi_qi.signal.aborted) {
        if (yi_chuang_jian_xie_ru_liu) {
          await this.qing_li_can_sun_wen_jian(xie_ru_liu, `${zui_zhong_lu_jing}.part`)
        }
        this.geng_xin_ji_lu(ji_lu.id, { status: 'canceled' })
        return
      }

      if (!this.list().some(xiang => xiang.id === ji_lu.id)) {
        if (yi_chuang_jian_xie_ru_liu) {
          await this.qing_li_can_sun_wen_jian(xie_ru_liu, `${zui_zhong_lu_jing}.part`)
        }
        return
      }

      try {
        renameSync(lin_shi_lu_jing, zui_zhong_lu_jing)
      } catch (cuo_wu) {
        this.qing_li_part_tong_bu(zui_zhong_lu_jing)
        throw new Error(`下载文件原子重命名失败：${cuo_wu instanceof Error ? cuo_wu.message : String(cuo_wu)}`)
      }

      const ben_di_qu_mu = this.tong_bu_dao_ben_di_qu_ku(ji_lu, zui_zhong_lu_jing)
      this.geng_xin_ji_lu(ji_lu.id, {
        status: 'completed',
        receivedBytes: yi_jie_shou_zi_jie,
        size: zong_zi_jie_shu || yi_jie_shou_zi_jie,
        progress: 1,
        syncedToLocal: true,
      })
      if (ben_di_qu_mu && !ben_di_qu_mu.lrc?.trim()) {
        void this.bu_chong_ben_di_ge_ci(ji_lu.track, zui_zhong_lu_jing)
      }
    } catch (cuo_wu) {
      if (yi_chuang_jian_xie_ru_liu) {
        await this.qing_li_can_sun_wen_jian(xie_ru_liu, `${zui_zhong_lu_jing}.part`)
      }
      if (shi_fou_lian_jie_chao_shi) {
        throw new Error(`下载连接超时（${Math.round(this.lian_jie_chao_shi_hao_miao / 1000) || 1}秒未收到响应头）`)
      }
      if (kong_zhi_qi.signal.aborted) {
        this.geng_xin_ji_lu(ji_lu.id, { status: 'canceled' })
        return
      }
      throw cuo_wu
    } finally {
      this.kong_zhi_qi_biao.delete(ji_lu.id)
    }
  }

  private async qing_li_can_sun_wen_jian(
    xie_ru_liu: ReturnType<typeof createWriteStream> | null,
    wen_jian_lu_jing: string,
  ): Promise<void> {
    if (xie_ru_liu && !xie_ru_liu.closed) {
      await new Promise<void>(wan_cheng => {
        let yi_jie_shu = false
        const shou_wei = (): void => {
          if (yi_jie_shu) return
          yi_jie_shu = true
          wan_cheng()
        }
        xie_ru_liu.once('close', shou_wei)
        if (!xie_ru_liu.destroyed) xie_ru_liu.destroy()
        setTimeout(shou_wei, 80)
      })
    }
    if (wen_jian_lu_jing && existsSync(wen_jian_lu_jing)) {
      try {
        unlinkSync(wen_jian_lu_jing)
      } catch {
        await unlink(wen_jian_lu_jing).catch(() => undefined)
      }
    }
  }

  private qing_li_part_tong_bu(wen_jian_lu_jing: string): void {
    const lin_shi_lu_jing = `${wen_jian_lu_jing}.part`
    if (!existsSync(lin_shi_lu_jing)) return
    try { unlinkSync(lin_shi_lu_jing) } catch { /* 文件可能仍被系统短暂占用 */ }
  }

  private biao_ji_shi_bai(ji_lu_biao_shi_2: string, cuo_wu_xin_xi: string): void {
    this.geng_xin_ji_lu(ji_lu_biao_shi_2, { status: 'failed', error: cuo_wu_xin_xi })
  }

  private geng_xin_ji_lu(ji_lu_biao_shi: string, bu_ding: Partial<DownloadRecord>): void {
    const dang_qian_lie_biao = this.list()
    if (!dang_qian_lie_biao.some(ji_lu => ji_lu.id === ji_lu_biao_shi)) return
    const geng_xin_hou_lie_biao = dang_qian_lie_biao.map(ji_lu => (ji_lu.id === ji_lu_biao_shi ? { ...ji_lu, ...bu_ding } : ji_lu))
    this.bao_cun_ji_lu(geng_xin_hou_lie_biao)
  }

  private bao_cun_ji_lu(ji_lu_lie_biao: DownloadRecord[]): void {
    this.cun_chu.set('downloads', ji_lu_lie_biao)
    this.dai_fa_song_ji_lu = ji_lu_lie_biao
    const dang_qian_shi_jian = Date.now()
    const ju_shang_ci_hao_miao = dang_qian_shi_jian - this.shang_ci_fa_song_shi_jian
    if (ju_shang_ci_hao_miao < 120) {
      if (!this.fa_song_ding_shi_qi) {
        const yan_chi_hao_miao = Math.max(1, 120 - ju_shang_ci_hao_miao)
        this.fa_song_ding_shi_qi = setTimeout(() => {
          this.fa_song_ding_shi_qi = null
          const zui_xin_ji_lu = this.dai_fa_song_ji_lu ?? this.list()
          this.dai_fa_song_ji_lu = null
          this.fa_song_tong_zhi(zui_xin_ji_lu)
        }, yan_chi_hao_miao)
      }
      return
    }
    if (this.fa_song_ding_shi_qi) {
      clearTimeout(this.fa_song_ding_shi_qi)
      this.fa_song_ding_shi_qi = null
    }
    const zui_xin_ji_lu = this.dai_fa_song_ji_lu ?? this.list()
    this.dai_fa_song_ji_lu = null
    this.fa_song_tong_zhi(zui_xin_ji_lu)
  }

  private tong_bu_dao_ben_di_qu_ku(ji_lu: DownloadRecord, wen_jian_lu_jing: string): Track | null {
    if (!wen_jian_lu_jing || !existsSync(wen_jian_lu_jing)) return null
    const bi_jiao_jian = gui_fan_lu_jing_bi_jiao_jian(wen_jian_lu_jing)
    const dang_qian_lie_biao = this.cun_chu.get().localTracks ?? []
    const yi_you_qu_mu = dang_qian_lie_biao.find(
      qu_mu => Boolean(qu_mu.filePath) && gui_fan_lu_jing_bi_jiao_jian(qu_mu.filePath!) === bi_jiao_jian,
    )
    const xin_ben_di_qu_mu = gou_jian_ben_di_qu_mu(ji_lu, wen_jian_lu_jing, yi_you_qu_mu?.id)
    const geng_xin_hou_lie_biao = [
      xin_ben_di_qu_mu,
      ...dang_qian_lie_biao.filter(
        qu_mu => !qu_mu.filePath || gui_fan_lu_jing_bi_jiao_jian(qu_mu.filePath) !== bi_jiao_jian,
      ),
    ]
    this.cun_chu.set('localTracks', geng_xin_hou_lie_biao)
    this.fa_song_ben_di_qu_mu_tong_zhi(geng_xin_hou_lie_biao)
    return xin_ben_di_qu_mu
  }

  private async bu_chong_ben_di_ge_ci(yuan_qu_mu: Track, wen_jian_lu_jing: string): Promise<void> {
    if (!wen_jian_lu_jing || typeof this.yin_yue_fu_wu?.lyric !== 'function') return
    let chao_shi_qi: ReturnType<typeof setTimeout> | null = null
    try {
      const ge_ci_jie_guo = await Promise.race([
        this.yin_yue_fu_wu.lyric(yuan_qu_mu),
        new Promise<null>(wan_cheng => {
          chao_shi_qi = setTimeout(() => wan_cheng(null), 8000)
          chao_shi_qi.unref?.()
        }),
      ])
      if (!ge_ci_jie_guo?.lyric?.trim()) return
      const bi_jiao_jian = gui_fan_lu_jing_bi_jiao_jian(wen_jian_lu_jing)
      const dang_qian_lie_biao = this.cun_chu.get().localTracks ?? []
      let yi_geng_xin = false
      const geng_xin_hou_lie_biao = dang_qian_lie_biao.map(qu_mu => {
        if (!qu_mu.filePath || gui_fan_lu_jing_bi_jiao_jian(qu_mu.filePath) !== bi_jiao_jian || qu_mu.lrc?.trim()) {
          return qu_mu
        }
        yi_geng_xin = true
        return {
          ...qu_mu,
          lrc: ge_ci_jie_guo.lyric,
          ...(ge_ci_jie_guo.tlyric ? { tlyric: ge_ci_jie_guo.tlyric } : {}),
          ...(ge_ci_jie_guo.rlyric ? { rlyric: ge_ci_jie_guo.rlyric } : {}),
          ...(ge_ci_jie_guo.lxlyric ? { lxlyric: ge_ci_jie_guo.lxlyric } : {}),
        }
      })
      if (!yi_geng_xin) return
      this.cun_chu.set('localTracks', geng_xin_hou_lie_biao)
      this.fa_song_ben_di_qu_mu_tong_zhi(geng_xin_hou_lie_biao)
    } catch {
      // 下载完成后补充歌词属于增强持久化，失败不影响本地播放
    } finally {
      if (chao_shi_qi) clearTimeout(chao_shi_qi)
    }
  }

  private cong_ben_di_qu_ku_yi_chu(wen_jian_lu_jing: string): void {
    const bi_jiao_jian = gui_fan_lu_jing_bi_jiao_jian(wen_jian_lu_jing)
    const dang_qian_lie_biao = this.cun_chu.get().localTracks ?? []
    const sheng_yu_lie_biao = dang_qian_lie_biao.filter(
      qu_mu => !qu_mu.filePath || gui_fan_lu_jing_bi_jiao_jian(qu_mu.filePath) !== bi_jiao_jian,
    )
    if (sheng_yu_lie_biao.length === dang_qian_lie_biao.length) return
    this.cun_chu.set('localTracks', sheng_yu_lie_biao)
    this.fa_song_ben_di_qu_mu_tong_zhi(sheng_yu_lie_biao)
  }

  private fa_song_ben_di_qu_mu_tong_zhi(qu_mu_lie_biao: Track[]): void {
    const kuai_zhao = structuredClone(qu_mu_lie_biao)
    this.tong_zhi_ben_di_qu_mu?.(kuai_zhao)
    for (const jian_ting_qi of this.ben_di_qu_mu_jian_ting_ji) jian_ting_qi(kuai_zhao)
  }

  private fa_song_tong_zhi(ji_lu_lie_biao: DownloadRecord[]): void {
    this.shang_ci_fa_song_shi_jian = Date.now()
    const kuai_zhao = structuredClone(ji_lu_lie_biao)
    this.tong_zhi_chuang_kou?.(kuai_zhao)
    for (const jian_ting_qi of this.jin_du_jian_ting_ji) jian_ting_qi(kuai_zhao)
  }
}

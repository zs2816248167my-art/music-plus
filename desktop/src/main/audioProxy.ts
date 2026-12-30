import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http'
import { existsSync, statSync, createReadStream } from 'node:fs'
import { mkdir, readFile, readdir, stat, unlink, utimes, writeFile } from 'node:fs/promises'
import { basename, extname, join, resolve } from 'node:path'
import { createHash, randomBytes } from 'node:crypto'
import { Readable } from 'node:stream'
import type { AudioDiskCache, AudioDiskCacheWriteMeta, AudioDiskCacheWriter } from './audioDiskCache'

const yin_pin_bian_liang_mime_biao: Record<string, string> = {
  '.mp3': 'audio/mpeg',
  '.flac': 'audio/flac',
  '.wav': 'audio/wav',
  '.m4a': 'audio/mp4',
  '.aac': 'audio/aac',
  '.ogg': 'audio/ogg',
  '.opus': 'audio/opus',
}

export interface PrefetchCacheContext {
  logicalKey: string
  actualSource: string
  actualId: string
  actualQuality: string
  requestedQuality?: string
  apiId?: string
}

export interface PrefetchVerifyOptions {
  mode?: 'preroll' | 'stream'
  prerollBytes?: number
  verifyBytes?: number
  timeoutMs?: number
  readIdleTimeoutMs?: number
  signal?: AbortSignal
  cacheContext?: PrefetchCacheContext
}

export interface PrefetchVerifyResult {
  contentType: string
  totalSize: number
  cachedBytes: number
  cacheHit: boolean
  firstByteMs?: number
  verifyMs?: number
}

const jia_mi_yin_pin_kuo_zhan_zheng_ze = /\.(mgg|mflac|mflac0|mflac1|qmc|qmc0|qmc3|qmcflac|kgm|kgma|vpr|ncm|tm0|tm2|tm3|tm6|kwm)$/i

/**
 * 判断直链 URL 是否指向不可直接解码播放的加密音频容器（忽略大小写与 query/hash）。
 */
export const isEncryptedAudioUrl = (di_zhi: string): boolean => {
  if (!di_zhi || typeof di_zhi !== 'string') return false
  let lu_jing = di_zhi.trim()
  try {
    lu_jing = new URL(lu_jing).pathname
  } catch {
    lu_jing = lu_jing.split(/[?#]/, 1)[0]
  }
  return jia_mi_yin_pin_kuo_zhan_zheng_ze.test(lu_jing)
}

const jian_ce_yin_pin_mo_shu = (huan_chong: Buffer): { supportedMime?: string; rejectedReason?: string } => {
  if (huan_chong.length < 4) return {}
  // 去除 UTF-8 BOM 与前导空白以识别伪装为音频的文本/HTML/XML/JSON 响应
  let wen_ben_qi_dian = 0
  if (huan_chong.length >= 3 && huan_chong[0] === 0xef && huan_chong[1] === 0xbb && huan_chong[2] === 0xbf) {
    wen_ben_qi_dian = 3
  }
  while (wen_ben_qi_dian < Math.min(huan_chong.length, 32) && (huan_chong[wen_ben_qi_dian] === 0x20 || huan_chong[wen_ben_qi_dian] === 0x09 || huan_chong[wen_ben_qi_dian] === 0x0a || huan_chong[wen_ben_qi_dian] === 0x0d)) {
    wen_ben_qi_dian += 1
  }
  const qian_zhui_wen_ben = huan_chong.subarray(wen_ben_qi_dian, Math.min(huan_chong.length, wen_ben_qi_dian + 24)).toString('latin1').toLowerCase()
  if (
    qian_zhui_wen_ben.startsWith('<!doctype') ||
    qian_zhui_wen_ben.startsWith('<html') ||
    qian_zhui_wen_ben.startsWith('<?xml') ||
    qian_zhui_wen_ben.startsWith('<error') ||
    qian_zhui_wen_ben.startsWith('{"') ||
    qian_zhui_wen_ben.startsWith('[{')
  ) {
    return { rejectedReason: '上游返回文本/结构化错误而非音频流' }
  }

  // 明确拦截已知加密音频、不受支持格式与非音频二进制头
  if (huan_chong.length >= 8 && huan_chong.subarray(0, 8).toString('latin1') === 'CTENFDAM') {
    return { rejectedReason: '上游返回加密 NCM 音频，浏览器无法直接解码' }
  }
  if (
    (huan_chong[0] === 0x7c && huan_chong[1] === 0xd5 && huan_chong[2] === 0x32 && huan_chong[3] === 0xeb) ||
    (huan_chong[0] === 0x05 && huan_chong[1] === 0x28 && huan_chong[2] === 0xbc && huan_chong[3] === 0x96)
  ) {
    return { rejectedReason: '上游返回加密 KGM/VPR 音频，浏览器无法直接解码' }
  }
  if (
    huan_chong.length >= 8 &&
    huan_chong[0] === 0x30 && huan_chong[1] === 0x26 && huan_chong[2] === 0xb2 && huan_chong[3] === 0x75 &&
    huan_chong[4] === 0x8e && huan_chong[5] === 0x66 && huan_chong[6] === 0xcf && huan_chong[7] === 0x11
  ) {
    return { rejectedReason: '上游返回 WMA/ASF 音频，桌面端暂不支持解码' }
  }
  if (huan_chong.subarray(0, 4).toString('latin1') === 'MAC ') {
    return { rejectedReason: '上游返回 APE 音频，桌面端暂不支持解码' }
  }
  if (
    (huan_chong[0] === 0x89 && huan_chong[1] === 0x50 && huan_chong[2] === 0x4e && huan_chong[3] === 0x47) ||
    (huan_chong[0] === 0xff && huan_chong[1] === 0xd8 && huan_chong[2] === 0xff) ||
    huan_chong.subarray(0, 4).toString('latin1') === 'GIF8' ||
    huan_chong.subarray(0, 4).toString('latin1') === '%PDF' ||
    (huan_chong[0] === 0x50 && huan_chong[1] === 0x4b && huan_chong[2] === 0x03 && huan_chong[3] === 0x04)
  ) {
    return { rejectedReason: '上游返回非音频二进制文件' }
  }

  // 识别 Chromium 原生可解码的音频容器魔数
  const qian_si = huan_chong.subarray(0, 4).toString('latin1')
  if (qian_si === 'fLaC') return { supportedMime: 'audio/flac' }
  if (qian_si === 'OggS') return { supportedMime: 'audio/ogg' }
  if (huan_chong.length >= 12 && qian_si === 'RIFF' && huan_chong.subarray(8, 12).toString('latin1') === 'WAVE') {
    return { supportedMime: 'audio/wav' }
  }
  if (huan_chong.length >= 8 && huan_chong.subarray(4, 8).toString('latin1') === 'ftyp') {
    return { supportedMime: 'audio/mp4' }
  }
  if (huan_chong[0] === 0x1a && huan_chong[1] === 0x45 && huan_chong[2] === 0xdf && huan_chong[3] === 0xa3) {
    return { supportedMime: 'audio/webm' }
  }
  if (huan_chong.subarray(0, 3).toString('latin1') === 'ID3') return { supportedMime: 'audio/mpeg' }

  // 跳过前导 0 字节检查 MP3 / ADTS AAC 帧同步头
  let fei_ling_suo_yin = 0
  while (fei_ling_suo_yin < Math.min(huan_chong.length - 2, 64) && huan_chong[fei_ling_suo_yin] === 0x00) {
    fei_ling_suo_yin += 1
  }
  if (huan_chong[fei_ling_suo_yin] === 0xff && (huan_chong[fei_ling_suo_yin + 1] & 0xe0) === 0xe0) {
    const shi_adts = (huan_chong[fei_ling_suo_yin + 1] & 0xf6) === 0xf0
    return { supportedMime: shi_adts ? 'audio/aac' : 'audio/mpeg' }
  }
  return {}
}

const shi_fou_ju_jue_nei_rong_lei_xing = (nei_rong_lei_xing: string): boolean => {
  const jing_jian = nei_rong_lei_xing.split(';')[0].trim().toLowerCase()
  if (!jing_jian) return false
  return (
    jing_jian.startsWith('text/') ||
    jing_jian.startsWith('image/') ||
    jing_jian === 'application/json' ||
    jing_jian === 'application/xml' ||
    jing_jian === 'application/xhtml+xml' ||
    jing_jian === 'application/javascript' ||
    jing_jian === 'audio/x-ms-wma' ||
    jing_jian === 'audio/x-ape' ||
    jing_jian === 'audio/ape'
  )
}

const shi_fou_fan_hua_lei_xing = (nei_rong_lei_xing: string): boolean => {
  const jing_jian = nei_rong_lei_xing.split(';')[0].trim().toLowerCase()
  return !jing_jian || jing_jian === 'application/octet-stream' || jing_jian === 'binary/octet-stream'
}

const gui_fan_yin_pin_nei_rong_lei_xing = (shang_you_lei_xing: string, mo_shu_lei_xing?: string): string => {
  if (mo_shu_lei_xing) return mo_shu_lei_xing
  const jing_jian = shang_you_lei_xing.split(';')[0].trim().toLowerCase()
  if (jing_jian === 'audio/x-flac') return 'audio/flac'
  return jing_jian || 'audio/mpeg'
}

const liu_lan_qi_bian_liang_ua = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124 Safari/537.36'
const yu_re_huan_cun_bian_liang_ttl_hao_miao = 15 * 60 * 1000
const yu_re_zui_da_tiao_mu = 32
const yu_re_zui_da_zi_jie = 16 * 1024 * 1024
const mo_ren_yu_re_zi_jie = 320 * 1024
const mo_ren_liu_shi_jiao_yan_zi_jie = 24 * 1024
const huo_yue_liu_nei_cun_shang_xian = 1024 * 1024
const ben_di_wen_jian_zui_da_shu_liang = 512
const tu_pian_chang_du_1_zui_da_tiao_mu = 256
const tu_pian_chang_du_1_zui_da_zi_jie = 32 * 1024 * 1024
const tu_pian_chang_du_2_zui_da_zi_jie = 100 * 1024 * 1024
const tu_pian_huan_cun_kong_zhi = 'public, max-age=604800, immutable'

type TuPianHuanCunTiaoMu = { buffer: Buffer; contentType: string; lastUsedAt: number }
type TuPianCiPanYuanShuJu = { url: string; contentType: string; fileName: string; size: number; lastUsedAt: number }
type YuReHuanCunTiaoMu = {
  buffer: Buffer
  contentType: string
  totalSize: number
  expiresAt: number
  lastUsedAt: number
  cacheContext?: PrefetchCacheContext
}

type LiuDingYueZhe = {
  res: ServerResponse
  req: IncomingMessage
  maxEnd: number // -1 表示不限终点（直到流结束）
  sentOffset: number
  cleanup: () => void
}

type HuoYueYinPinLiu = {
  url: string
  contentType: string
  totalSize: number
  chunks: Buffer[]
  bufferedBytes: number
  receivedBytes: number
  memoryCapped: boolean
  ended: boolean
  error: Error | null
  controller: AbortController
  subscribers: Set<LiuDingYueZhe>
  idleTimer: ReturnType<typeof setTimeout> | null
  diskWriter: AudioDiskCacheWriter | null
  cacheContext?: PrefetchCacheContext
  hasConsumer: boolean
  abortedByIdle: boolean
}

const shu_chu_json_cuo_wu = (xiang_ying: ServerResponse, zhuang_tai_ma: number, xiao_xi: string): void => {
  if (xiang_ying.headersSent) return
  const xiang_ying_ti = JSON.stringify({ error: xiao_xi })
  xiang_ying.writeHead(zhuang_tai_ma, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': Buffer.byteLength(xiang_ying_ti),
  })
  xiang_ying.end(xiang_ying_ti)
}

const jie_xi_dian_fen_ipv4 = (di_zhi: string): [number, number, number, number] | null => {
  const pi_pei = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(di_zhi)
  if (!pi_pei) return null
  const si_duan = pi_pei.slice(1, 5).map(Number) as [number, number, number, number]
  if (si_duan.some(duan_zhi => !Number.isInteger(duan_zhi) || duan_zhi < 0 || duan_zhi > 255)) return null
  return si_duan
}

const shi_si_wang_ipv4_si_duan = ([duan_1, duan_2]: [number, number, number, number]): boolean =>
  duan_1 === 0 ||
  duan_1 === 10 ||
  duan_1 === 127 ||
  (duan_1 === 169 && duan_2 === 254) ||
  (duan_1 === 172 && duan_2 >= 16 && duan_2 <= 31) ||
  (duan_1 === 192 && duan_2 === 168)

const jie_xi_ipv6_ba_duan = (di_zhi: string): number[] | null => {
  if (!di_zhi.includes(':')) return null
  let gui_fan_chuan = di_zhi
  const zui_hou_mao_hao = gui_fan_chuan.lastIndexOf(':')
  const ke_neng_ipv4 = gui_fan_chuan.slice(zui_hou_mao_hao + 1)
  if (ke_neng_ipv4.includes('.')) {
    const bian_liang_ipv4_bian_liang_si_duan_2 = jie_xi_dian_fen_ipv4(ke_neng_ipv4)
    if (!bian_liang_ipv4_bian_liang_si_duan_2) return null
    const gao_shi_liu_wei = ((bian_liang_ipv4_bian_liang_si_duan_2[0] << 8) | bian_liang_ipv4_bian_liang_si_duan_2[1]).toString(16)
    const di_shi_liu_wei = ((bian_liang_ipv4_bian_liang_si_duan_2[2] << 8) | bian_liang_ipv4_bian_liang_si_duan_2[3]).toString(16)
    gui_fan_chuan = `${gui_fan_chuan.slice(0, zui_hou_mao_hao + 1)}${gao_shi_liu_wei}:${di_shi_liu_wei}`
  }

  let shi_liu_jin_zhi_duan: string[]
  if (gui_fan_chuan.includes('::')) {
    const fen_ge_jie_guo = gui_fan_chuan.split('::')
    if (fen_ge_jie_guo.length !== 2) return null
    const zuo_ce_duan = fen_ge_jie_guo[0] ? fen_ge_jie_guo[0].split(':') : []
    const you_ce_duan = fen_ge_jie_guo[1] ? fen_ge_jie_guo[1].split(':') : []
    const que_shi_duan_shu = 8 - (zuo_ce_duan.length + you_ce_duan.length)
    if (que_shi_duan_shu < 1) return null
    shi_liu_jin_zhi_duan = [...zuo_ce_duan, ...Array<string>(que_shi_duan_shu).fill('0'), ...you_ce_duan]
  } else {
    shi_liu_jin_zhi_duan = gui_fan_chuan.split(':')
  }

  if (shi_liu_jin_zhi_duan.length !== 8) return null
  const shu_zhi_duan: number[] = []
  for (const dan_duan of shi_liu_jin_zhi_duan) {
    if (!/^[0-9a-f]{1,4}$/i.test(dan_duan)) return null
    shu_zhi_duan.push(Number.parseInt(dan_duan, 16))
  }
  return shu_zhi_duan
}

/**
 * 判断目标主机名是否为本机、局域网、链路本地或保留私网地址（防御 IPv4 / IPv6 / IPv4-mapped SSRF）。
 */
export const isPrivateHost = (zhu_ji_ming: string): boolean => {
  const qing_xi_zhu_ji = String(zhu_ji_ming ?? '')
    .trim()
    .toLowerCase()
    .replace(/^\[|\]$/g, '')
    .split('%')[0]
    .replace(/\.$/, '')
  if (!qing_xi_zhu_ji) return true
  if (
    qing_xi_zhu_ji === 'localhost' ||
    qing_xi_zhu_ji.endsWith('.localhost') ||
    qing_xi_zhu_ji.endsWith('.local')
  ) {
    return true
  }

  const bian_liang_ipv4_bian_liang_si_duan = jie_xi_dian_fen_ipv4(qing_xi_zhu_ji)
  if (bian_liang_ipv4_bian_liang_si_duan) return shi_si_wang_ipv4_si_duan(bian_liang_ipv4_bian_liang_si_duan)

  const bian_liang_ipv6_bian_liang_ba_duan = jie_xi_ipv6_ba_duan(qing_xi_zhu_ji)
  if (bian_liang_ipv6_bian_liang_ba_duan) {
    const qian_wu_duan_quan_ling = bian_liang_ipv6_bian_liang_ba_duan.slice(0, 5).every(duan_zhi => duan_zhi === 0)
    const qian_qi_duan_quan_ling = qian_wu_duan_quan_ling && bian_liang_ipv6_bian_liang_ba_duan[5] === 0 && bian_liang_ipv6_bian_liang_ba_duan[6] === 0
    if (qian_qi_duan_quan_ling && (bian_liang_ipv6_bian_liang_ba_duan[7] === 0 || bian_liang_ipv6_bian_liang_ba_duan[7] === 1)) return true
    if ((bian_liang_ipv6_bian_liang_ba_duan[0] & 0xffc0) === 0xfe80) return true
    if ((bian_liang_ipv6_bian_liang_ba_duan[0] & 0xfe00) === 0xfc00) return true
    if (qian_wu_duan_quan_ling && bian_liang_ipv6_bian_liang_ba_duan[5] === 0xffff) {
      const huan_yuan_ipv4 = [
        (bian_liang_ipv6_bian_liang_ba_duan[6] >> 8) & 0xff,
        bian_liang_ipv6_bian_liang_ba_duan[6] & 0xff,
        (bian_liang_ipv6_bian_liang_ba_duan[7] >> 8) & 0xff,
        bian_liang_ipv6_bian_liang_ba_duan[7] & 0xff,
      ].join('.')
      return isPrivateHost(huan_yuan_ipv4)
    }
    return false
  }

  if (/^(?:0x[0-9a-f]+|\d+(?:\.\d+){0,3})$/i.test(qing_xi_zhu_ji)) {
    try {
      const gui_fan_zhu_ji = new URL(`http://${qing_xi_zhu_ji}`).hostname
      if (gui_fan_zhu_ji && gui_fan_zhu_ji !== qing_xi_zhu_ji) return isPrivateHost(gui_fan_zhu_ji)
    } catch {
      return true
    }
  }

  return false
}

/**
 * 根据上游音乐/CDN 域名构造对应的防盗链 Referer、Origin 与浏览器 User-Agent 请求头。
 */
export const platformHeaders = (zhu_ji_ming: string): Record<string, string> => {
  const xiao_xie_zhu_ji = zhu_ji_ming.toLowerCase()
  const lai_yuan_ye = xiao_xie_zhu_ji.includes('kuwo') || xiao_xie_zhu_ji.includes('kwcdn')
    ? 'https://www.kuwo.cn/'
    : xiao_xie_zhu_ji.includes('kugou') || xiao_xie_zhu_ji.includes('kgimg')
      ? 'https://www.kugou.com/'
      : xiao_xie_zhu_ji.includes('qq.com') || xiao_xie_zhu_ji.includes('gtimg')
        ? 'https://y.qq.com/'
        : xiao_xie_zhu_ji.includes('migu')
          ? 'https://music.migu.cn/'
          : xiao_xie_zhu_ji.includes('163.com') || xiao_xie_zhu_ji.includes('126.net')
            ? 'https://music.163.com/'
            : ''
  return lai_yuan_ye
    ? { 'user-agent': liu_lan_qi_bian_liang_ua, referer: lai_yuan_ye, origin: new URL(lai_yuan_ye).origin }
    : { 'user-agent': liu_lan_qi_bian_liang_ua }
}

const jie_xi_zi_jie_fan_wei = (fan_wei_tou: string | undefined, wen_jian_da_xiao: number): { start: number; end: number } | null => {
  if (!fan_wei_tou || wen_jian_da_xiao <= 0) return null
  const pi_pei = /^bytes=(\d*)-(\d*)$/i.exec(fan_wei_tou.trim())
  if (!pi_pei || (!pi_pei[1] && !pi_pei[2])) return null
  // 修复后缀 Range（如 bytes=-4096）：从文件尾部倒数 N 字节至 fileSize - 1
  if (!pi_pei[1]) {
    const hou_zhui_chang_du = Number(pi_pei[2])
    if (!Number.isInteger(hou_zhui_chang_du) || hou_zhui_chang_du <= 0) return null
    const qi_shi_zi_jie = Math.max(0, wen_jian_da_xiao - hou_zhui_chang_du)
    return { start: qi_shi_zi_jie, end: wen_jian_da_xiao - 1 }
  }
  const qi_shi_zi_jie = Number(pi_pei[1])
  const jie_shu_zi_jie = pi_pei[2] ? Number(pi_pei[2]) : wen_jian_da_xiao - 1
  if (
    !Number.isInteger(qi_shi_zi_jie) ||
    !Number.isInteger(jie_shu_zi_jie) ||
    qi_shi_zi_jie < 0 ||
    jie_shu_zi_jie < qi_shi_zi_jie ||
    qi_shi_zi_jie >= wen_jian_da_xiao
  ) {
    return null
  }
  return { start: qi_shi_zi_jie, end: Math.min(jie_shu_zi_jie, wen_jian_da_xiao - 1) }
}

const shi_yun_xu_yuan_cheng_di_zhi = (jie_xi_di_zhi: URL): boolean =>
  (jie_xi_di_zhi.protocol === 'http:' || jie_xi_di_zhi.protocol === 'https:') &&
  !isPrivateHost(jie_xi_di_zhi.hostname)

const dai_chao_shi_du_qu = async (
  du_qu_qi: ReadableStreamDefaultReader<Uint8Array>,
  kong_xian_chao_shi_hao_miao: number,
  zhong_zhi_kong_zhi_qi: AbortController,
): Promise<ReadableStreamReadResult<Uint8Array>> => {
  let ding_shi_qi: ReturnType<typeof setTimeout> | undefined
  let chao_shi_cuo_wu: Error | null = null
  try {
    const jie_guo = await Promise.race([
      du_qu_qi.read(),
      new Promise<never>((_, shi_bai) => {
        ding_shi_qi = setTimeout(() => {
          chao_shi_cuo_wu = new Error('上游音频读取空闲超时')
          // 必须先 reject 再 cancel reader，否则 Web Streams 会先让 read() resolve 为 { done: true } 掩盖超时
          shi_bai(chao_shi_cuo_wu)
          if (!zhong_zhi_kong_zhi_qi.signal.aborted) zhong_zhi_kong_zhi_qi.abort(chao_shi_cuo_wu)
          void du_qu_qi.cancel(chao_shi_cuo_wu).catch(() => undefined)
        }, kong_xian_chao_shi_hao_miao)
      }),
    ])
    if (chao_shi_cuo_wu) throw chao_shi_cuo_wu
    return jie_guo
  } finally {
    if (ding_shi_qi) clearTimeout(ding_shi_qi)
  }
}

const jie_qu_huan_chong_qu_jian = (kuai_lie_biao: Buffer[], qi_shi: number, jie_shu_bu_han: number): Buffer => {
  if (jie_shu_bu_han <= qi_shi) return Buffer.alloc(0)
  const jie_guo_kuai: Buffer[] = []
  let dang_qian_pian_yi = 0
  for (const kuai of kuai_lie_biao) {
    const kuai_jie_shu = dang_qian_pian_yi + kuai.length
    if (kuai_jie_shu > qi_shi && dang_qian_pian_yi < jie_shu_bu_han) {
      const nei_bu_qi_shi = Math.max(0, qi_shi - dang_qian_pian_yi)
      const nei_bu_jie_shu = Math.min(kuai.length, jie_shu_bu_han - dang_qian_pian_yi)
      jie_guo_kuai.push(kuai.subarray(nei_bu_qi_shi, nei_bu_jie_shu))
    }
    dang_qian_pian_yi = kuai_jie_shu
    if (dang_qian_pian_yi >= jie_shu_bu_han) break
  }
  return jie_guo_kuai.length === 1 ? jie_guo_kuai[0] : Buffer.concat(jie_guo_kuai)
}

export class AudioProxy {
  private readonly fu_wu_qi: Server
  private readonly ben_di_wen_jian_biao = new Map<string, string>()
  private readonly ben_di_lu_jing_ling_pai_biao = new Map<string, string>()
  private readonly yu_re_huan_cun_biao = new Map<string, YuReHuanCunTiaoMu>()
  private readonly jin_xing_zhong_yu_re_biao = new Map<string, { promise: Promise<PrefetchVerifyResult>; mode: 'preroll' | 'stream'; controller: AbortController }>()
  private readonly huo_yue_liu_biao = new Map<string, HuoYueYinPinLiu>()
  private readonly tu_pian_huan_cun_biao = new Map<string, TuPianHuanCunTiaoMu>()
  private readonly jin_xing_zhong_tu_pian_biao = new Map<string, Promise<TuPianHuanCunTiaoMu>>()
  private readonly tu_pian_huan_cun_mu_lu?: string
  private readonly yin_pin_ci_pan_huan_cun?: AudioDiskCache
  private tu_pian_huan_cun_zi_jie_shu = 0
  private yuan_di_zhi = ''

  constructor(huan_cun_mu_lu?: string, yin_pin_ci_pan_huan_cun?: AudioDiskCache) {
    this.tu_pian_huan_cun_mu_lu = huan_cun_mu_lu
    this.yin_pin_ci_pan_huan_cun = yin_pin_ci_pan_huan_cun
    this.fu_wu_qi = createServer((qing_qiu, xiang_ying) => {
      xiang_ying.setHeader('access-control-allow-origin', '*')
      xiang_ying.setHeader('access-control-allow-headers', 'range, content-type')
      xiang_ying.setHeader('access-control-expose-headers', 'content-range, content-length, accept-ranges')
      if (qing_qiu.method === 'OPTIONS') {
        xiang_ying.writeHead(204)
        xiang_ying.end()
        return
      }
      void this.chu_li_qing_qiu(qing_qiu, xiang_ying)
    })
  }

  async start(): Promise<void> {
    if (this.yuan_di_zhi) return
    await new Promise<void>((wan_cheng_qi_dong, ju_jue_qi_dong) => {
      const chu_li_cuo_wu = (cuo_wu: Error): void => {
        this.fu_wu_qi.off('error', chu_li_cuo_wu)
        ju_jue_qi_dong(cuo_wu)
      }
      this.fu_wu_qi.once('error', chu_li_cuo_wu)
      this.fu_wu_qi.listen(0, '127.0.0.1', () => {
        this.fu_wu_qi.off('error', chu_li_cuo_wu)
        wan_cheng_qi_dong()
      })
    })
    const jian_ting_di_zhi = this.fu_wu_qi.address()
    if (!jian_ting_di_zhi || typeof jian_ting_di_zhi === 'string') throw new Error('音频代理启动失败')
    this.yuan_di_zhi = `http://127.0.0.1:${jian_ting_di_zhi.port}`
  }

  registerLocalFile(wen_jian_lu_jing: string): string {
    if (!this.yuan_di_zhi) throw new Error('音频代理尚未启动')
    const jue_dui_lu_jing = resolve(wen_jian_lu_jing)
    const kuo_zhan_ming = extname(jue_dui_lu_jing).toLowerCase()
    const wen_jian_zhuang_tai = existsSync(jue_dui_lu_jing) ? statSync(jue_dui_lu_jing) : null
    if (!wen_jian_zhuang_tai || !wen_jian_zhuang_tai.isFile()) throw new Error('本地音频文件不存在')
    if (wen_jian_zhuang_tai.size <= 0) throw new Error('本地音频文件为空或已损坏')
    if (!yin_pin_bian_liang_mime_biao[kuo_zhan_ming]) throw new Error(`不支持的音频格式：${kuo_zhan_ming || '未知'}`)

    const yi_you_ling_pai = this.ben_di_lu_jing_ling_pai_biao.get(jue_dui_lu_jing)
    if (yi_you_ling_pai && this.ben_di_wen_jian_biao.get(yi_you_ling_pai) === jue_dui_lu_jing) {
      this.ben_di_wen_jian_biao.delete(yi_you_ling_pai)
      this.ben_di_wen_jian_biao.set(yi_you_ling_pai, jue_dui_lu_jing)
      this.ben_di_lu_jing_ling_pai_biao.delete(jue_dui_lu_jing)
      this.ben_di_lu_jing_ling_pai_biao.set(jue_dui_lu_jing, yi_you_ling_pai)
      return `${this.yuan_di_zhi}/local?token=${encodeURIComponent(yi_you_ling_pai)}`
    }

    const xin_ling_pai = randomBytes(24).toString('base64url')
    this.ben_di_wen_jian_biao.set(xin_ling_pai, jue_dui_lu_jing)
    this.ben_di_lu_jing_ling_pai_biao.set(jue_dui_lu_jing, xin_ling_pai)

    while (this.ben_di_wen_jian_biao.size > ben_di_wen_jian_zui_da_shu_liang) {
      const zui_jiu_xiang = this.ben_di_wen_jian_biao.entries().next().value as [string, string] | undefined
      if (!zui_jiu_xiang) break
      const [zui_jiu_ling_pai, zui_jiu_lu_jing] = zui_jiu_xiang
      this.ben_di_wen_jian_biao.delete(zui_jiu_ling_pai)
      if (this.ben_di_lu_jing_ling_pai_biao.get(zui_jiu_lu_jing) === zui_jiu_ling_pai) {
        this.ben_di_lu_jing_ling_pai_biao.delete(zui_jiu_lu_jing)
      }
    }

    return `${this.yuan_di_zhi}/local?token=${encodeURIComponent(xin_ling_pai)}`
  }

  registerDiskCacheFile(wen_jian_lu_jing: string): string {
    return this.registerLocalFile(wen_jian_lu_jing)
  }

  wrapAudio(yuan_shi_di_zhi: string): string {
    if (/^https?:\/\/127\.0\.0\.1(?::\d+)?\//i.test(yuan_shi_di_zhi) || /^https?:\/\/localhost(?::\d+)?\//i.test(yuan_shi_di_zhi)) {
      return yuan_shi_di_zhi
    }
    return `${this.yuan_di_zhi}/audio?url=${encodeURIComponent(yuan_shi_di_zhi)}`
  }

  wrapImage(yuan_shi_di_zhi: string): string {
    return `${this.yuan_di_zhi}/image?url=${encodeURIComponent(yuan_shi_di_zhi)}`
  }

  wrap(yuan_shi_di_zhi: string): string {
    return this.wrapAudio(yuan_shi_di_zhi)
  }

  close(): void {
    this.ben_di_wen_jian_biao.clear()
    this.ben_di_lu_jing_ling_pai_biao.clear()
    this.clearPrerollCache()
    this.tu_pian_huan_cun_biao.clear()
    this.jin_xing_zhong_tu_pian_biao.clear()
    this.tu_pian_huan_cun_zi_jie_shu = 0
    if (this.fu_wu_qi.listening) {
      this.fu_wu_qi.close()
      this.fu_wu_qi.closeAllConnections?.()
    }
  }

  hasPreroll(yuan_shi_di_zhi: string): boolean {
    if (this.huo_yue_liu_biao.has(yuan_shi_di_zhi)) return true
    const huan_cun_xiang = this.huo_qu_yu_re_huan_cun(yuan_shi_di_zhi)
    return Boolean(huan_cun_xiang)
  }

  evictPreroll(yuan_shi_di_zhi: string): void {
    this.yu_re_huan_cun_biao.delete(yuan_shi_di_zhi)
    const jin_xing_zhong = this.jin_xing_zhong_yu_re_biao.get(yuan_shi_di_zhi)
    if (jin_xing_zhong) {
      this.jin_xing_zhong_yu_re_biao.delete(yuan_shi_di_zhi)
      if (!jin_xing_zhong.controller.signal.aborted) {
        const cuo_wu = new Error('预热已被淘汰')
        cuo_wu.name = 'AbortError'
        jin_xing_zhong.controller.abort(cuo_wu)
      }
    }
    const huo_yue_liu = this.huo_yue_liu_biao.get(yuan_shi_di_zhi)
    if (huo_yue_liu) {
      this.guan_bi_huo_yue_liu(huo_yue_liu, false)
    }
  }

  clearPrerollCache(): void {
    this.yu_re_huan_cun_biao.clear()
    for (const [, jin_xing_zhong] of [...this.jin_xing_zhong_yu_re_biao.entries()]) {
      if (!jin_xing_zhong.controller.signal.aborted) {
        const cuo_wu = new Error('预热缓存已清空')
        cuo_wu.name = 'AbortError'
        jin_xing_zhong.controller.abort(cuo_wu)
      }
    }
    this.jin_xing_zhong_yu_re_biao.clear()
    for (const huo_yue_liu of [...this.huo_yue_liu_biao.values()]) {
      this.guan_bi_huo_yue_liu(huo_yue_liu, false)
    }
    this.huo_yue_liu_biao.clear()
  }

  async getAudioCacheStats(): Promise<{ bytes: number; files: number }> {
    if (!this.yin_pin_ci_pan_huan_cun) return { bytes: 0, files: 0 }
    return this.yin_pin_ci_pan_huan_cun.getStats()
  }

  async clearAudioCache(): Promise<number> {
    this.clearPrerollCache()
    if (!this.yin_pin_ci_pan_huan_cun) return 0
    return this.yin_pin_ci_pan_huan_cun.clear()
  }

  async getImageCacheStats(): Promise<{ bytes: number; files: number }> {
    if (!this.tu_pian_huan_cun_mu_lu || !existsSync(this.tu_pian_huan_cun_mu_lu)) {
      return { bytes: 0, files: 0 }
    }
    try {
      const wen_jian_lie_biao = await readdir(this.tu_pian_huan_cun_mu_lu)
      let zong_zi_jie = 0
      let wen_jian_shu = 0
      for (const wen_jian_ming of wen_jian_lie_biao) {
        try {
          const wen_jian_xin_xi = await stat(join(this.tu_pian_huan_cun_mu_lu, wen_jian_ming))
          if (wen_jian_xin_xi.isFile()) {
            zong_zi_jie += wen_jian_xin_xi.size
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

  async clearImageCache(): Promise<number> {
    this.tu_pian_huan_cun_biao.clear()
    this.jin_xing_zhong_tu_pian_biao.clear()
    this.tu_pian_huan_cun_zi_jie_shu = 0
    if (!this.tu_pian_huan_cun_mu_lu || !existsSync(this.tu_pian_huan_cun_mu_lu)) return 0
    let qing_li_zi_jie = 0
    try {
      const wen_jian_lie_biao = await readdir(this.tu_pian_huan_cun_mu_lu)
      for (const wen_jian_ming of wen_jian_lie_biao) {
        const wan_zheng_lu_jing = join(this.tu_pian_huan_cun_mu_lu, wen_jian_ming)
        try {
          const wen_jian_xin_xi = await stat(wan_zheng_lu_jing)
          if (!wen_jian_xin_xi.isFile()) continue
          await unlink(wan_zheng_lu_jing)
          qing_li_zi_jie += wen_jian_xin_xi.size
        } catch {
          // 忽略已被占用或删除的缓存文件
        }
      }
    } catch {
      // 忽略目录不可读异常
    }
    return qing_li_zi_jie
  }

  async prefetchAndVerify(
    yuan_shi_di_zhi: string,
    xuan_xiang?: PrefetchVerifyOptions,
  ): Promise<PrefetchVerifyResult> {
    if (isEncryptedAudioUrl(yuan_shi_di_zhi)) {
      throw new Error('上游返回加密音频直链，桌面端暂不支持解码')
    }
    const huo_yue_liu = this.huo_yue_liu_biao.get(yuan_shi_di_zhi)
    if (huo_yue_liu && !huo_yue_liu.error) {
      if (xuan_xiang?.cacheContext && !huo_yue_liu.cacheContext) {
        huo_yue_liu.cacheContext = xuan_xiang.cacheContext
      }
      return {
        contentType: huo_yue_liu.contentType,
        totalSize: huo_yue_liu.totalSize,
        cachedBytes: huo_yue_liu.bufferedBytes,
        cacheHit: true,
        firstByteMs: 0,
        verifyMs: 0,
      }
    }
    const huan_cun_xiang = this.huo_qu_yu_re_huan_cun(yuan_shi_di_zhi)
    if (huan_cun_xiang) {
      if (xuan_xiang?.cacheContext && !huan_cun_xiang.cacheContext) {
        huan_cun_xiang.cacheContext = xuan_xiang.cacheContext
      }
      return {
        contentType: huan_cun_xiang.contentType,
        totalSize: huan_cun_xiang.totalSize,
        cachedBytes: huan_cun_xiang.buffer.length,
        cacheHit: true,
        firstByteMs: 0,
        verifyMs: 0,
      }
    }
    const mo_shi = xuan_xiang?.mode ?? 'preroll'
    const jin_xing_zhong = this.jin_xing_zhong_yu_re_biao.get(yuan_shi_di_zhi)
    // 同模式且未自带独立外部取消信号时才合并复用，防止前台 stream 误复用到会被取消的后台 preroll
    if (jin_xing_zhong && jin_xing_zhong.mode === mo_shi && !xuan_xiang?.signal) {
      return jin_xing_zhong.promise
    }

    const chao_shi_hao_miao = Math.max(100, Number(xuan_xiang?.timeoutMs ?? 6000))
    const du_qu_kong_xian_chao_shi = Math.max(500, Number(xuan_xiang?.readIdleTimeoutMs ?? 4000))
    const ren_wu_kong_zhi_qi = new AbortController()
    const wai_bu = xuan_xiang?.signal
    const zhuan_fa_qu_xiao = (): void => {
      if (!ren_wu_kong_zhi_qi.signal.aborted) {
        const cuo_wu = new Error('音频校验已取消')
        cuo_wu.name = 'AbortError'
        ren_wu_kong_zhi_qi.abort(cuo_wu)
      }
    }
    if (wai_bu) {
      if (wai_bu.aborted) zhuan_fa_qu_xiao()
      else wai_bu.addEventListener('abort', zhuan_fa_qu_xiao, { once: true })
    }
    const yu_re_ren_wu = (mo_shi === 'stream'
      ? this.liu_shi_jiao_yan_bing_gong_xiang(
          yuan_shi_di_zhi,
          Math.max(4096, Math.min(Number(xuan_xiang?.verifyBytes ?? mo_ren_liu_shi_jiao_yan_zi_jie), 64 * 1024)),
          chao_shi_hao_miao,
          du_qu_kong_xian_chao_shi,
          ren_wu_kong_zhi_qi.signal,
          xuan_xiang?.cacheContext,
        )
      : this.yu_re_yuan_cheng_yin_pin(
          yuan_shi_di_zhi,
          Math.max(1, Math.min(Number(xuan_xiang?.prerollBytes ?? mo_ren_yu_re_zi_jie), yu_re_zui_da_zi_jie)),
          chao_shi_hao_miao,
          du_qu_kong_xian_chao_shi,
          ren_wu_kong_zhi_qi.signal,
          xuan_xiang?.cacheContext,
        )).finally(() => {
      if (wai_bu) wai_bu.removeEventListener('abort', zhuan_fa_qu_xiao)
    })
    const deng_ji_xiang = { promise: yu_re_ren_wu, mode: mo_shi, controller: ren_wu_kong_zhi_qi }
    if (!jin_xing_zhong || mo_shi === 'stream') {
      this.jin_xing_zhong_yu_re_biao.set(yuan_shi_di_zhi, deng_ji_xiang)
    }
    try {
      return await yu_re_ren_wu
    } finally {
      if (this.jin_xing_zhong_yu_re_biao.get(yuan_shi_di_zhi) === deng_ji_xiang) {
        this.jin_xing_zhong_yu_re_biao.delete(yuan_shi_di_zhi)
      }
    }
  }

  private async chu_li_qing_qiu(qing_qiu: IncomingMessage, xiang_ying: ServerResponse): Promise<void> {
    try {
      const qing_qiu_di_zhi = new URL(qing_qiu.url ?? '/', `http://${qing_qiu.headers.host ?? '127.0.0.1'}`)
      if (qing_qiu_di_zhi.pathname === '/local') return this.chu_li_ben_di_qing_qiu(qing_qiu, xiang_ying, qing_qiu_di_zhi.searchParams.get('token'))
      if (qing_qiu_di_zhi.pathname === '/audio') return await this.chu_li_yin_pin_qing_qiu(qing_qiu, xiang_ying, qing_qiu_di_zhi.searchParams.get('url'))
      if (qing_qiu_di_zhi.pathname === '/image') return await this.chu_li_tu_pian_qing_qiu(xiang_ying, qing_qiu_di_zhi.searchParams.get('url'))
      shu_chu_json_cuo_wu(xiang_ying, 404, '代理路径不存在')
    } catch (cuo_wu) {
      if (!xiang_ying.destroyed && !xiang_ying.writableEnded) {
        shu_chu_json_cuo_wu(xiang_ying, 502, cuo_wu instanceof Error ? cuo_wu.message : '代理请求失败')
      }
    }
  }

  private chu_li_ben_di_qing_qiu(qing_qiu: IncomingMessage, xiang_ying: ServerResponse, ling_pai: string | null): void {
    if (!ling_pai) return shu_chu_json_cuo_wu(xiang_ying, 400, '缺少本地文件 token')
    const wen_jian_lu_jing = this.ben_di_wen_jian_biao.get(ling_pai)
    if (!wen_jian_lu_jing || !existsSync(wen_jian_lu_jing)) return shu_chu_json_cuo_wu(xiang_ying, 404, '本地音频不存在')

    this.ben_di_wen_jian_biao.delete(ling_pai)
    this.ben_di_wen_jian_biao.set(ling_pai, wen_jian_lu_jing)
    if (this.ben_di_lu_jing_ling_pai_biao.get(wen_jian_lu_jing) === ling_pai) {
      this.ben_di_lu_jing_ling_pai_biao.delete(wen_jian_lu_jing)
      this.ben_di_lu_jing_ling_pai_biao.set(wen_jian_lu_jing, ling_pai)
    }

    const wen_jian_xin_xi = statSync(wen_jian_lu_jing)
    if (wen_jian_xin_xi.size <= 0) return shu_chu_json_cuo_wu(xiang_ying, 422, '本地音频文件为空或已损坏')
    const mei_ti_lei_xing = yin_pin_bian_liang_mime_biao[extname(wen_jian_lu_jing).toLowerCase()]
    const zi_jie_fan_wei = jie_xi_zi_jie_fan_wei(qing_qiu.headers.range, wen_jian_xin_xi.size)
    if (qing_qiu.headers.range && !zi_jie_fan_wei) {
      xiang_ying.writeHead(416, { 'content-range': `bytes */${wen_jian_xin_xi.size}`, 'accept-ranges': 'bytes' })
      xiang_ying.end()
      return
    }
    const chuan_shu_ben_di_liu = (du_qu_liu: ReturnType<typeof createReadStream>): void => {
      const qing_li_liu = (): void => {
        if (!du_qu_liu.destroyed) du_qu_liu.destroy()
      }
      qing_qiu.once('close', qing_li_liu)
      xiang_ying.once('close', qing_li_liu)
      du_qu_liu.once('error', () => {
        if (!xiang_ying.destroyed && !xiang_ying.writableEnded) xiang_ying.end()
      })
      du_qu_liu.once('end', () => {
        qing_qiu.off('close', qing_li_liu)
        xiang_ying.off('close', qing_li_liu)
      })
      du_qu_liu.pipe(xiang_ying)
    }
    const xiang_ying_tou: Record<string, string | number> = { 'content-type': mei_ti_lei_xing, 'accept-ranges': 'bytes' }
    if (!zi_jie_fan_wei) {
      xiang_ying_tou['content-length'] = wen_jian_xin_xi.size
      xiang_ying.writeHead(200, xiang_ying_tou)
      chuan_shu_ben_di_liu(createReadStream(wen_jian_lu_jing))
      return
    }
    xiang_ying_tou['content-length'] = zi_jie_fan_wei.end - zi_jie_fan_wei.start + 1
    xiang_ying_tou['content-range'] = `bytes ${zi_jie_fan_wei.start}-${zi_jie_fan_wei.end}/${wen_jian_xin_xi.size}`
    xiang_ying.writeHead(206, xiang_ying_tou)
    chuan_shu_ben_di_liu(createReadStream(wen_jian_lu_jing, { start: zi_jie_fan_wei.start, end: zi_jie_fan_wei.end }))
  }

  private async chu_li_yin_pin_qing_qiu(qing_qiu: IncomingMessage, xiang_ying: ServerResponse, mu_biao_di_zhi: string | null): Promise<void> {
    if (!mu_biao_di_zhi) return shu_chu_json_cuo_wu(xiang_ying, 400, '缺少音频地址')
    let jie_xi_di_zhi: URL
    try {
      jie_xi_di_zhi = new URL(mu_biao_di_zhi)
    } catch {
      return shu_chu_json_cuo_wu(xiang_ying, 400, '音频地址无效')
    }
    if (!shi_yun_xu_yuan_cheng_di_zhi(jie_xi_di_zhi)) {
      return shu_chu_json_cuo_wu(xiang_ying, 400, '音频地址被安全策略拒绝')
    }

    const fan_wei_qing_qiu_tou = qing_qiu.headers.range
    // 1. 优先复用活跃共享流（单连接零重连边下边播，同步写 L2 磁盘缓存）
    const huo_yue_liu = this.huo_yue_liu_biao.get(mu_biao_di_zhi)
    if (huo_yue_liu && !huo_yue_liu.error) {
      const yi_chu_li = await this.chang_shi_fu_yong_huo_yue_liu(qing_qiu, xiang_ying, jie_xi_di_zhi, huo_yue_liu, fan_wei_qing_qiu_tou)
      if (yi_chu_li) return
    }

    // 2. 命中 L1 内存预热缓冲（覆盖预热 48KB/256KB/320KB 前段 + 无缝续传，并顺手落盘写入 L2）
    const huan_cun_xiang = this.huo_qu_yu_re_huan_cun(mu_biao_di_zhi)
    const zong_zi_jie_shu = huan_cun_xiang?.totalSize ?? 0
    const zi_jie_fan_wei = fan_wei_qing_qiu_tou && zong_zi_jie_shu > 0 ? jie_xi_zi_jie_fan_wei(fan_wei_qing_qiu_tou, zong_zi_jie_shu) : null
    const yuan_shi_fan_wei = fan_wei_qing_qiu_tou ? /^bytes=(\d*)-(\d*)$/i.exec(fan_wei_qing_qiu_tou.trim()) : null
    if (fan_wei_qing_qiu_tou && zong_zi_jie_shu > 0 && !zi_jie_fan_wei) {
      xiang_ying.writeHead(416, { 'content-range': `bytes */${zong_zi_jie_shu}`, 'accept-ranges': 'bytes' })
      xiang_ying.end()
      return
    }
    const qi_shi_wei_zhi = zi_jie_fan_wei?.start ?? (yuan_shi_fan_wei?.[1] ? Number(yuan_shi_fan_wei[1]) : 0)
    const jie_shu_wei_zhi = zi_jie_fan_wei?.end ?? (yuan_shi_fan_wei?.[2] ? Number(yuan_shi_fan_wei[2]) : (zong_zi_jie_shu > 0 ? zong_zi_jie_shu - 1 : -1))
    // 未知总字节数且请求非 0 字节偏移时直接转发上游，避免输出缺失 Content-Range 的无效 206 响应
    if (huan_cun_xiang && qi_shi_wei_zhi < huan_cun_xiang.buffer.length && (zong_zi_jie_shu > 0 || qi_shi_wei_zhi === 0)) {
      const wan_quan_ming_zhong = jie_shu_wei_zhi >= 0 && jie_shu_wei_zhi < huan_cun_xiang.buffer.length
      if (wan_quan_ming_zhong || (zong_zi_jie_shu > 0 && huan_cun_xiang.buffer.length >= zong_zi_jie_shu)) {
        const xiang_ying_shu_ju = huan_cun_xiang.buffer.subarray(qi_shi_wei_zhi, jie_shu_wei_zhi >= 0 ? jie_shu_wei_zhi + 1 : huan_cun_xiang.buffer.length)
        const ke_fan_hui_206 = Boolean(fan_wei_qing_qiu_tou) && zong_zi_jie_shu > 0
        const xiang_ying_tou: Record<string, string | number> = {
          'content-type': huan_cun_xiang.contentType,
          'accept-ranges': 'bytes',
          'content-length': xiang_ying_shu_ju.length,
        }
        if (ke_fan_hui_206) {
          xiang_ying_tou['content-range'] = `bytes ${qi_shi_wei_zhi}-${qi_shi_wei_zhi + xiang_ying_shu_ju.length - 1}/${zong_zi_jie_shu}`
        }
        xiang_ying.writeHead(ke_fan_hui_206 ? 206 : 200, xiang_ying_tou)
        xiang_ying.end(xiang_ying_shu_ju)
        return
      }
      const xu_chuan_jie_shu = jie_shu_wei_zhi >= 0 ? jie_shu_wei_zhi : undefined
      const ke_fan_hui_206 = Boolean(fan_wei_qing_qiu_tou) && xu_chuan_jie_shu !== undefined && zong_zi_jie_shu > 0
      const xiang_ying_tou: Record<string, string | number> = { 'content-type': huan_cun_xiang.contentType, 'accept-ranges': 'bytes' }
      if (ke_fan_hui_206) {
        xiang_ying_tou['content-length'] = xu_chuan_jie_shu - qi_shi_wei_zhi + 1
        xiang_ying_tou['content-range'] = `bytes ${qi_shi_wei_zhi}-${xu_chuan_jie_shu}/${zong_zi_jie_shu}`
      } else if (zong_zi_jie_shu > 0) {
        xiang_ying_tou['content-length'] = zong_zi_jie_shu
      }
      xiang_ying.writeHead(ke_fan_hui_206 ? 206 : 200, xiang_ying_tou)
      xiang_ying.write(huan_cun_xiang.buffer.subarray(qi_shi_wei_zhi))

      // 从 0 偏移完整拉流续传时，顺带把预热前段 + 后续续传流落盘到 L2 音频磁盘缓存
      const ke_xie_ci_pan =
        qi_shi_wei_zhi === 0 &&
        zong_zi_jie_shu > 0 &&
        (xu_chuan_jie_shu === undefined || xu_chuan_jie_shu >= zong_zi_jie_shu - 1) &&
        Boolean(huan_cun_xiang.cacheContext) &&
        Boolean(this.yin_pin_ci_pan_huan_cun?.isEnabled())
      const ci_pan_xie_ru_qi = ke_xie_ci_pan
        ? this.yin_pin_ci_pan_huan_cun!.createWriter({
            ...huan_cun_xiang.cacheContext!,
            contentType: huan_cun_xiang.contentType,
          })
        : null
      if (ci_pan_xie_ru_qi) ci_pan_xie_ru_qi.write(huan_cun_xiang.buffer)

      try {
        const zui_da_xu_chuan_zi_jie =
          xu_chuan_jie_shu !== undefined ? Math.max(0, xu_chuan_jie_shu - huan_cun_xiang.buffer.length + 1) : undefined
        await this.zhuan_fa_yuan_cheng_yin_pin(
          qing_qiu,
          xiang_ying,
          jie_xi_di_zhi,
          `bytes=${huan_cun_xiang.buffer.length}-${xu_chuan_jie_shu ?? ''}`,
          huan_cun_xiang.buffer.length,
          huan_cun_xiang.contentType,
          zui_da_xu_chuan_zi_jie,
          ci_pan_xie_ru_qi ?? undefined,
          zong_zi_jie_shu,
        )
      } catch {
        ci_pan_xie_ru_qi?.abort()
        if (!xiang_ying.destroyed && !xiang_ying.writableEnded) xiang_ying.end()
      }
      return
    }

    await this.zhuan_fa_yuan_cheng_yin_pin(qing_qiu, xiang_ying, jie_xi_di_zhi, fan_wei_qing_qiu_tou, 0)
  }

  private async chang_shi_fu_yong_huo_yue_liu(
    qing_qiu: IncomingMessage,
    xiang_ying: ServerResponse,
    jie_xi_di_zhi: URL,
    huo_yue_liu: HuoYueYinPinLiu,
    fan_wei_qing_qiu_tou: string | undefined,
  ): Promise<boolean> {
    const zong_zi_jie_shu = huo_yue_liu.totalSize
    const zi_jie_fan_wei = fan_wei_qing_qiu_tou && zong_zi_jie_shu > 0 ? jie_xi_zi_jie_fan_wei(fan_wei_qing_qiu_tou, zong_zi_jie_shu) : null
    const yuan_shi_fan_wei = fan_wei_qing_qiu_tou ? /^bytes=(\d*)-(\d*)$/i.exec(fan_wei_qing_qiu_tou.trim()) : null
    if (fan_wei_qing_qiu_tou && zong_zi_jie_shu > 0 && !zi_jie_fan_wei) {
      xiang_ying.writeHead(416, { 'content-range': `bytes */${zong_zi_jie_shu}`, 'accept-ranges': 'bytes' })
      xiang_ying.end()
      return true
    }
    const qi_shi_wei_zhi = zi_jie_fan_wei?.start ?? (yuan_shi_fan_wei?.[1] ? Number(yuan_shi_fan_wei[1]) : 0)
    const jie_shu_wei_zhi = zi_jie_fan_wei?.end ?? (yuan_shi_fan_wei?.[2] ? Number(yuan_shi_fan_wei[2]) : (zong_zi_jie_shu > 0 ? zong_zi_jie_shu - 1 : -1))

    if (qi_shi_wei_zhi >= huo_yue_liu.bufferedBytes) return false
    if (zong_zi_jie_shu <= 0 && qi_shi_wei_zhi > 0) return false

    huo_yue_liu.hasConsumer = true
    if (huo_yue_liu.idleTimer) {
      clearTimeout(huo_yue_liu.idleTimer)
      huo_yue_liu.idleTimer = null
    }

    // 请求范围全部已在内存缓冲内：立即 0 毫秒写出
    if (jie_shu_wei_zhi >= 0 && jie_shu_wei_zhi < huo_yue_liu.bufferedBytes) {
      const shu_ju = jie_qu_huan_chong_qu_jian(huo_yue_liu.chunks, qi_shi_wei_zhi, jie_shu_wei_zhi + 1)
      const ke_fan_hui_206 = Boolean(fan_wei_qing_qiu_tou) && zong_zi_jie_shu > 0
      const xiang_ying_tou: Record<string, string | number> = {
        'content-type': huo_yue_liu.contentType,
        'accept-ranges': 'bytes',
        'content-length': shu_ju.length,
      }
      if (ke_fan_hui_206) {
        xiang_ying_tou['content-range'] = `bytes ${qi_shi_wei_zhi}-${qi_shi_wei_zhi + shu_ju.length - 1}/${zong_zi_jie_shu}`
      }
      xiang_ying.writeHead(ke_fan_hui_206 ? 206 : 200, xiang_ying_tou)
      xiang_ying.end(shu_ju)
      this.diao_du_huo_yue_liu_kong_xian_hui_shou(huo_yue_liu, 2500)
      return true
    }

    // 流已完全结束且全部字节在内存缓冲内
    if (huo_yue_liu.ended && !huo_yue_liu.memoryCapped) {
      const shu_ju = jie_qu_huan_chong_qu_jian(
        huo_yue_liu.chunks,
        qi_shi_wei_zhi,
        jie_shu_wei_zhi >= 0 ? Math.min(jie_shu_wei_zhi + 1, huo_yue_liu.bufferedBytes) : huo_yue_liu.bufferedBytes,
      )
      const ke_fan_hui_206 = Boolean(fan_wei_qing_qiu_tou) && zong_zi_jie_shu > 0
      const xiang_ying_tou: Record<string, string | number> = {
        'content-type': huo_yue_liu.contentType,
        'accept-ranges': 'bytes',
        'content-length': shu_ju.length,
      }
      if (ke_fan_hui_206) {
        xiang_ying_tou['content-range'] = `bytes ${qi_shi_wei_zhi}-${qi_shi_wei_zhi + shu_ju.length - 1}/${zong_zi_jie_shu}`
      }
      xiang_ying.writeHead(ke_fan_hui_206 ? 206 : 200, xiang_ying_tou)
      xiang_ying.end(shu_ju)
      return true
    }

    const xu_chuan_jie_shu = jie_shu_wei_zhi >= 0 ? jie_shu_wei_zhi : undefined
    const ke_fan_hui_206 = Boolean(fan_wei_qing_qiu_tou) && xu_chuan_jie_shu !== undefined && zong_zi_jie_shu > 0
    const xiang_ying_tou: Record<string, string | number> = {
      'content-type': huo_yue_liu.contentType,
      'accept-ranges': 'bytes',
    }
    if (ke_fan_hui_206) {
      xiang_ying_tou['content-length'] = xu_chuan_jie_shu - qi_shi_wei_zhi + 1
      xiang_ying_tou['content-range'] = `bytes ${qi_shi_wei_zhi}-${xu_chuan_jie_shu}/${zong_zi_jie_shu}`
    } else if (zong_zi_jie_shu > 0) {
      xiang_ying_tou['content-length'] = zong_zi_jie_shu - qi_shi_wei_zhi
    }
    xiang_ying.writeHead(ke_fan_hui_206 ? 206 : 200, xiang_ying_tou)

    // 先把内存已有前缀立刻刷出给 <audio> 播放器，音频瞬间解码出声
    const yi_you_qian_zhui = jie_qu_huan_chong_qu_jian(huo_yue_liu.chunks, qi_shi_wei_zhi, huo_yue_liu.bufferedBytes)
    if (yi_you_qian_zhui.length > 0 && !xiang_ying.destroyed && !xiang_ying.writableEnded) {
      xiang_ying.write(yi_you_qian_zhui)
    }
    const yi_fa_pian_yi = huo_yue_liu.bufferedBytes

    // 若活跃流已经超过内存前缀上限（或已结束但截断），从 yi_fa_pian_yi 平滑切到独立上游续传
    if (huo_yue_liu.ended || huo_yue_liu.memoryCapped) {
      try {
        const zui_da_xu_chuan = xu_chuan_jie_shu !== undefined ? Math.max(0, xu_chuan_jie_shu - yi_fa_pian_yi + 1) : undefined
        await this.zhuan_fa_yuan_cheng_yin_pin(
          qing_qiu,
          xiang_ying,
          jie_xi_di_zhi,
          `bytes=${yi_fa_pian_yi}-${xu_chuan_jie_shu ?? ''}`,
          yi_fa_pian_yi,
          huo_yue_liu.contentType,
          zui_da_xu_chuan,
        )
      } catch {
        if (!xiang_ying.destroyed && !xiang_ying.writableEnded) xiang_ying.end()
      }
      return true
    }

    // 核心零重连路径：直接订阅同一条上游活跃流，实时接力后续全部数据块！
    await new Promise<void>(wan_cheng_xiao_fei => {
      let yi_tui_ding = false
      const ding_yue_zhe: LiuDingYueZhe = {
        res: xiang_ying,
        req: qing_qiu,
        maxEnd: xu_chuan_jie_shu ?? -1,
        sentOffset: yi_fa_pian_yi,
        cleanup: () => {
          if (yi_tui_ding) return
          yi_tui_ding = true
          qing_qiu.off('close', chu_li_duan_kai)
          xiang_ying.off('close', chu_li_duan_kai)
          xiang_ying.off('error', chu_li_duan_kai)
          huo_yue_liu.subscribers.delete(ding_yue_zhe)
          if (huo_yue_liu.subscribers.size === 0 && !huo_yue_liu.ended) {
            this.diao_du_huo_yue_liu_kong_xian_hui_shou(huo_yue_liu, 2000)
          }
          wan_cheng_xiao_fei()
        },
      }
      const chu_li_duan_kai = (): void => {
        ding_yue_zhe.cleanup()
      }
      qing_qiu.once('close', chu_li_duan_kai)
      xiang_ying.once('close', chu_li_duan_kai)
      xiang_ying.once('error', chu_li_duan_kai)
      huo_yue_liu.subscribers.add(ding_yue_zhe)
    })
    return true
  }

  private diao_du_huo_yue_liu_kong_xian_hui_shou(huo_yue_liu: HuoYueYinPinLiu, yan_chi_hao_miao: number): void {
    if (huo_yue_liu.ended || huo_yue_liu.subscribers.size > 0) return
    if (huo_yue_liu.idleTimer) clearTimeout(huo_yue_liu.idleTimer)
    huo_yue_liu.idleTimer = setTimeout(() => {
      huo_yue_liu.idleTimer = null
      if (huo_yue_liu.subscribers.size > 0 || huo_yue_liu.ended) return
      this.guan_bi_huo_yue_liu(huo_yue_liu, true)
    }, yan_chi_hao_miao)
    huo_yue_liu.idleTimer.unref?.()
  }

  private chen_dian_huo_yue_liu_dao_l1(huo_yue_liu: HuoYueYinPinLiu): void {
    if (huo_yue_liu.bufferedBytes < 1) return
    const qian_duan_chang_du = Math.min(huo_yue_liu.bufferedBytes, mo_ren_yu_re_zi_jie)
    const he_bing = jie_qu_huan_chong_qu_jian(huo_yue_liu.chunks, 0, qian_duan_chang_du)
    if (he_bing.length < 1) return
    this.yu_re_huan_cun_biao.set(huo_yue_liu.url, {
      buffer: he_bing,
      contentType: huo_yue_liu.contentType,
      totalSize: huo_yue_liu.totalSize,
      expiresAt: Date.now() + yu_re_huan_cun_bian_liang_ttl_hao_miao,
      lastUsedAt: Date.now(),
      cacheContext: huo_yue_liu.cacheContext,
    })
    this.tao_tai_yu_re_huan_cun()
  }

  private guan_bi_huo_yue_liu(huo_yue_liu: HuoYueYinPinLiu, bao_liu_l1: boolean): void {
    if (huo_yue_liu.idleTimer) {
      clearTimeout(huo_yue_liu.idleTimer)
      huo_yue_liu.idleTimer = null
    }
    if (bao_liu_l1 && !huo_yue_liu.error) {
      this.chen_dian_huo_yue_liu_dao_l1(huo_yue_liu)
    }
    huo_yue_liu.abortedByIdle = true
    huo_yue_liu.ended = true
    if (this.huo_yue_liu_biao.get(huo_yue_liu.url) === huo_yue_liu) {
      this.huo_yue_liu_biao.delete(huo_yue_liu.url)
    }
    huo_yue_liu.diskWriter?.abort()
    huo_yue_liu.diskWriter = null
    if (!huo_yue_liu.controller.signal.aborted) {
      huo_yue_liu.controller.abort(new Error('共享音频流已关闭'))
    }
    for (const ding_yue_zhe of [...huo_yue_liu.subscribers]) {
      if (!ding_yue_zhe.res.destroyed && !ding_yue_zhe.res.writableEnded) ding_yue_zhe.res.end()
      ding_yue_zhe.cleanup()
    }
  }

  private huo_qu_yu_re_huan_cun(yuan_shi_di_zhi: string): YuReHuanCunTiaoMu | null {
    const huan_cun_xiang = this.yu_re_huan_cun_biao.get(yuan_shi_di_zhi)
    if (!huan_cun_xiang) return null
    if (huan_cun_xiang.expiresAt <= Date.now()) {
      this.yu_re_huan_cun_biao.delete(yuan_shi_di_zhi)
      return null
    }
    huan_cun_xiang.lastUsedAt = Date.now()
    return huan_cun_xiang
  }

  private async liu_shi_jiao_yan_bing_gong_xiang(
    yuan_shi_di_zhi: string,
    jiao_yan_zi_jie_shu: number,
    chao_shi_hao_miao: number,
    du_qu_kong_xian_chao_shi: number,
    wai_bu_xin_hao?: AbortSignal,
    huan_cun_shang_xia_wen?: PrefetchCacheContext,
  ): Promise<PrefetchVerifyResult> {
    if (wai_bu_xin_hao?.aborted) {
      const cuo_wu = new Error('流式校验已取消')
      cuo_wu.name = 'AbortError'
      throw cuo_wu
    }
    let jie_xi_di_zhi: URL
    try {
      jie_xi_di_zhi = new URL(yuan_shi_di_zhi)
    } catch {
      throw new Error('音频地址无效')
    }
    if (!shi_yun_xu_yuan_cheng_di_zhi(jie_xi_di_zhi)) throw new Error('音频地址被安全策略拒绝')

    const kai_shi_shi_ke = performance.now()
    const liu_kong_zhi_qi = new AbortController()
    const lian_jie_chao_shi_qi = setTimeout(() => {
      if (!liu_kong_zhi_qi.signal.aborted) liu_kong_zhi_qi.abort(new Error('上游音频连接超时'))
    }, chao_shi_hao_miao)
    const xiang_ying_wai_bu_qu_xiao = (): void => {
      clearTimeout(lian_jie_chao_shi_qi)
      if (!liu_kong_zhi_qi.signal.aborted) {
        const cuo_wu = new Error('流式校验已取消')
        cuo_wu.name = 'AbortError'
        liu_kong_zhi_qi.abort(cuo_wu)
      }
    }
    if (wai_bu_xin_hao) {
      if (wai_bu_xin_hao.aborted) xiang_ying_wai_bu_qu_xiao()
      else wai_bu_xin_hao.addEventListener('abort', xiang_ying_wai_bu_qu_xiao, { once: true })
    }

    let shang_you_xiang_ying: Response
    try {
      shang_you_xiang_ying = await fetch(jie_xi_di_zhi, {
        method: 'GET',
        headers: platformHeaders(jie_xi_di_zhi.hostname),
        redirect: 'follow',
        signal: liu_kong_zhi_qi.signal,
      })
    } finally {
      clearTimeout(lian_jie_chao_shi_qi)
    }

    const shou_bao_hao_miao = Math.max(0, Math.round(performance.now() - kai_shi_shi_ke))
    const qing_li_shi_bai = (): void => {
      if (wai_bu_xin_hao) wai_bu_xin_hao.removeEventListener('abort', xiang_ying_wai_bu_qu_xiao)
      void shang_you_xiang_ying.body?.cancel().catch(() => undefined)
      if (!liu_kong_zhi_qi.signal.aborted) liu_kong_zhi_qi.abort()
    }

    if (shang_you_xiang_ying.url && !shi_yun_xu_yuan_cheng_di_zhi(new URL(shang_you_xiang_ying.url))) {
      qing_li_shi_bai()
      throw new Error('上游重定向到内网地址，已拒绝')
    }
    const yuan_shi_nei_rong_lei_xing = shang_you_xiang_ying.headers.get('content-type')?.toLowerCase() ?? ''
    if (
      (shang_you_xiang_ying.status !== 200 && shang_you_xiang_ying.status !== 206) ||
      shi_fou_ju_jue_nei_rong_lei_xing(yuan_shi_nei_rong_lei_xing)
    ) {
      qing_li_shi_bai()
      throw new Error(`上游音频响应无效（HTTP ${shang_you_xiang_ying.status}，${yuan_shi_nei_rong_lei_xing || 'unknown'}）`)
    }
    const nei_rong_fan_wei = shang_you_xiang_ying.headers.get('content-range') ?? ''
    if (shang_you_xiang_ying.status === 206 && nei_rong_fan_wei && !/^bytes\s+0-/i.test(nei_rong_fan_wei.trim())) {
      qing_li_shi_bai()
      throw new Error(`上游音频 206 起始字节错位（${nei_rong_fan_wei}）`)
    }
    const zong_zi_jie_shu = Number(/\/(\d+)$/.exec(nei_rong_fan_wei)?.[1] ?? shang_you_xiang_ying.headers.get('content-length') ?? 0)
    if (zong_zi_jie_shu > 0 && zong_zi_jie_shu < 40960) {
      qing_li_shi_bai()
      throw new Error('上游返回过短占位流')
    }
    if (!shang_you_xiang_ying.body) {
      qing_li_shi_bai()
      throw new Error('上游未返回音频数据')
    }

    const du_qu_qi = shang_you_xiang_ying.body.getReader()
    const shou_pi_kuai: Buffer[] = []
    let yi_du_zi_jie = 0
    let liu_yi_wan_jie = false
    try {
      while (yi_du_zi_jie < jiao_yan_zi_jie_shu) {
        const xia_yi_kuai = await dai_chao_shi_du_qu(du_qu_qi, du_qu_kong_xian_chao_shi, liu_kong_zhi_qi)
        if (xia_yi_kuai.done) {
          liu_yi_wan_jie = true
          break
        }
        const huan_chong_kuai = Buffer.from(xia_yi_kuai.value)
        if (huan_chong_kuai.length > 0) {
          shou_pi_kuai.push(huan_chong_kuai)
          yi_du_zi_jie += huan_chong_kuai.length
        }
      }
    } catch (cuo_wu) {
      du_qu_qi.releaseLock()
      qing_li_shi_bai()
      throw cuo_wu
    }

    if (yi_du_zi_jie < 1) {
      du_qu_qi.releaseLock()
      qing_li_shi_bai()
      throw new Error('上游未返回音频数据')
    }

    const jiao_yan_qian_zhui = jie_qu_huan_chong_qu_jian(shou_pi_kuai, 0, Math.min(yi_du_zi_jie, 64 * 1024))
    const mo_shu_jian_ce = jian_ce_yin_pin_mo_shu(jiao_yan_qian_zhui)
    if (mo_shu_jian_ce.rejectedReason) {
      void du_qu_qi.cancel().catch(() => undefined)
      du_qu_qi.releaseLock()
      qing_li_shi_bai()
      throw new Error(mo_shu_jian_ce.rejectedReason)
    }
    if (shi_fou_fan_hua_lei_xing(yuan_shi_nei_rong_lei_xing) && !mo_shu_jian_ce.supportedMime) {
      void du_qu_qi.cancel().catch(() => undefined)
      du_qu_qi.releaseLock()
      qing_li_shi_bai()
      throw new Error(`上游返回无法识别的二进制流（${yuan_shi_nei_rong_lei_xing || 'unknown'}）`)
    }

    // 校验通过前再次确认未被竞速取消，杜绝已 aborted 的死流进入活跃表
    if (liu_kong_zhi_qi.signal.aborted || wai_bu_xin_hao?.aborted) {
      void du_qu_qi.cancel().catch(() => undefined)
      du_qu_qi.releaseLock()
      qing_li_shi_bai()
      const cuo_wu = new Error('流式校验已取消')
      cuo_wu.name = 'AbortError'
      throw cuo_wu
    }
    // 校验通过！从此刻起脱离竞速取消信号，避免竞速收尾误杀胜者的共享流
    if (wai_bu_xin_hao) wai_bu_xin_hao.removeEventListener('abort', xiang_ying_wai_bu_qu_xiao)

    const nei_rong_lei_xing = gui_fan_yin_pin_nei_rong_lei_xing(yuan_shi_nei_rong_lei_xing, mo_shu_jian_ce.supportedMime)
    const jiao_yan_hao_miao = Math.max(0, Math.round(performance.now() - kai_shi_shi_ke))

    // 初始化 L2 磁盘写流（仅当启用了磁盘缓存且响应总长明确有效）
    let ci_pan_xie_ru_qi: AudioDiskCacheWriter | null = null
    if (huan_cun_shang_xia_wen && zong_zi_jie_shu > 0 && this.yin_pin_ci_pan_huan_cun?.isEnabled()) {
      const yuan_shu_ju: AudioDiskCacheWriteMeta = {
        ...huan_cun_shang_xia_wen,
        contentType: nei_rong_lei_xing,
      }
      ci_pan_xie_ru_qi = this.yin_pin_ci_pan_huan_cun.createWriter(yuan_shu_ju)
      if (ci_pan_xie_ru_qi) {
        for (const kuai of shou_pi_kuai) ci_pan_xie_ru_qi.write(kuai)
      }
    }

    const huo_yue_liu: HuoYueYinPinLiu = {
      url: yuan_shi_di_zhi,
      contentType: nei_rong_lei_xing,
      totalSize: zong_zi_jie_shu,
      chunks: shou_pi_kuai,
      bufferedBytes: yi_du_zi_jie,
      receivedBytes: yi_du_zi_jie,
      memoryCapped: false,
      ended: liu_yi_wan_jie,
      error: null,
      controller: liu_kong_zhi_qi,
      subscribers: new Set(),
      idleTimer: null,
      diskWriter: ci_pan_xie_ru_qi,
      cacheContext: huan_cun_shang_xia_wen,
      hasConsumer: false,
      abortedByIdle: false,
    }

    // 替换同 URL 的旧活跃流（若存在）
    const jiu_liu = this.huo_yue_liu_biao.get(yuan_shi_di_zhi)
    if (jiu_liu) this.guan_bi_huo_yue_liu(jiu_liu, false)
    this.huo_yue_liu_biao.set(yuan_shi_di_zhi, huo_yue_liu)

    if (liu_yi_wan_jie) {
      du_qu_qi.releaseLock()
      this.chen_dian_huo_yue_liu_dao_l1(huo_yue_liu)
      const xie_ru_qi = huo_yue_liu.diskWriter
      huo_yue_liu.diskWriter = null
      if (xie_ru_qi) void xie_ru_qi.commit(zong_zi_jie_shu > 0 ? zong_zi_jie_shu : yi_du_zi_jie)
      this.huo_yue_liu_biao.delete(yuan_shi_di_zhi)
    } else {
      // 若 6 秒内无人消费（例如上层已切歌），自动回收并仅保留前段 L1
      this.diao_du_huo_yue_liu_kong_xian_hui_shou(huo_yue_liu, 6000)
      void this.beng_song_huo_yue_liu(huo_yue_liu, du_qu_qi, Math.max(15_000, du_qu_kong_xian_chao_shi))
    }

    return {
      contentType: nei_rong_lei_xing,
      totalSize: zong_zi_jie_shu,
      cachedBytes: yi_du_zi_jie,
      cacheHit: false,
      firstByteMs: shou_bao_hao_miao,
      verifyMs: jiao_yan_hao_miao,
    }
  }

  private async beng_song_huo_yue_liu(
    huo_yue_liu: HuoYueYinPinLiu,
    du_qu_qi: ReadableStreamDefaultReader<Uint8Array>,
    du_qu_kong_xian_chao_shi: number,
  ): Promise<void> {
    let yi_chen_dian_l1 = false
    try {
      while (!huo_yue_liu.ended && !huo_yue_liu.controller.signal.aborted) {
        const xia_yi_kuai = await dai_chao_shi_du_qu(du_qu_qi, du_qu_kong_xian_chao_shi, huo_yue_liu.controller)
        if (xia_yi_kuai.done) break
        const kuai = Buffer.from(xia_yi_kuai.value)
        if (!kuai.length) continue
        const kuai_qi_shi = huo_yue_liu.receivedBytes
        huo_yue_liu.receivedBytes += kuai.length

        // 1. 维护前 1 MiB 连续内存缓冲
        if (!huo_yue_liu.memoryCapped) {
          const sheng_yu_nei_cun = huo_yue_liu_nei_cun_shang_xian - huo_yue_liu.bufferedBytes
          if (sheng_yu_nei_cun > 0) {
            const bao_liu_kuai = kuai.length <= sheng_yu_nei_cun ? kuai : kuai.subarray(0, sheng_yu_nei_cun)
            huo_yue_liu.chunks.push(bao_liu_kuai)
            huo_yue_liu.bufferedBytes += bao_liu_kuai.length
            if (kuai.length > sheng_yu_nei_cun) huo_yue_liu.memoryCapped = true
          } else {
            huo_yue_liu.memoryCapped = true
          }
          if (!yi_chen_dian_l1 && huo_yue_liu.bufferedBytes >= mo_ren_yu_re_zi_jie) {
            yi_chen_dian_l1 = true
            this.chen_dian_huo_yue_liu_dao_l1(huo_yue_liu)
          }
        }

        // 2. 异步顺序写入 L2 音频磁盘临时文件
        huo_yue_liu.diskWriter?.write(kuai)

        // 3. 实时广播给所有正在收听的 <audio> 订阅者（隔离单订阅者异常，并对单订阅者响应背压）
        let dai_deng_drain_res: ServerResponse | null = null
        for (const ding_yue_zhe of [...huo_yue_liu.subscribers]) {
          if (ding_yue_zhe.res.destroyed || ding_yue_zhe.res.writableEnded) {
            ding_yue_zhe.cleanup()
            continue
          }
          const kuai_jie_shu_bu_han = kuai_qi_shi + kuai.length
          if (kuai_jie_shu_bu_han <= ding_yue_zhe.sentOffset) continue
          const nei_bu_qi_shi = Math.max(0, ding_yue_zhe.sentOffset - kuai_qi_shi)
          const nei_bu_jie_shu = ding_yue_zhe.maxEnd >= 0
            ? Math.min(kuai.length, ding_yue_zhe.maxEnd - kuai_qi_shi + 1)
            : kuai.length
          try {
            if (nei_bu_jie_shu > nei_bu_qi_shi) {
              const dai_fa = kuai.subarray(nei_bu_qi_shi, nei_bu_jie_shu)
              ding_yue_zhe.sentOffset += dai_fa.length
              const ke_ji_xu = ding_yue_zhe.res.write(dai_fa)
              if (!ke_ji_xu && huo_yue_liu.subscribers.size === 1) {
                dai_deng_drain_res = ding_yue_zhe.res
              }
            }
            if (ding_yue_zhe.maxEnd >= 0 && ding_yue_zhe.sentOffset > ding_yue_zhe.maxEnd) {
              ding_yue_zhe.res.end()
              ding_yue_zhe.cleanup()
            }
          } catch {
            ding_yue_zhe.cleanup()
          }
        }
        if (dai_deng_drain_res && !dai_deng_drain_res.destroyed && !dai_deng_drain_res.writableEnded) {
          await new Promise<void>(wan_cheng => {
            const xian_shi = setTimeout(wan_cheng, 10_000)
            const jie_shu = (): void => {
              clearTimeout(xian_shi)
              dai_deng_drain_res!.off('drain', jie_shu)
              dai_deng_drain_res!.off('close', jie_shu)
              dai_deng_drain_res!.off('error', jie_shu)
              wan_cheng()
            }
            dai_deng_drain_res!.once('drain', jie_shu)
            dai_deng_drain_res!.once('close', jie_shu)
            dai_deng_drain_res!.once('error', jie_shu)
          })
        }
      }

      if (!huo_yue_liu.abortedByIdle) {
        huo_yue_liu.ended = true
        const shi_wan_zheng_liu = huo_yue_liu.totalSize <= 0 || huo_yue_liu.receivedBytes >= huo_yue_liu.totalSize
        if (shi_wan_zheng_liu) {
          if (!yi_chen_dian_l1) this.chen_dian_huo_yue_liu_dao_l1(huo_yue_liu)
          const xie_ru_qi = huo_yue_liu.diskWriter
          huo_yue_liu.diskWriter = null
          if (xie_ru_qi) {
            const mu_biao_da_xiao = huo_yue_liu.totalSize > 0 ? huo_yue_liu.totalSize : huo_yue_liu.receivedBytes
            void xie_ru_qi.commit(mu_biao_da_xiao)
          }
          for (const ding_yue_zhe of [...huo_yue_liu.subscribers]) {
            if (!ding_yue_zhe.res.destroyed && !ding_yue_zhe.res.writableEnded) ding_yue_zhe.res.end()
            ding_yue_zhe.cleanup()
          }
        } else {
          // 上游 TCP 提前 FIN 截断：拒绝提交残损缓存，并显式断开订阅者避免 Chromium 误判完整流
          huo_yue_liu.error = new Error('上游音频流提前中断')
          huo_yue_liu.diskWriter?.abort()
          huo_yue_liu.diskWriter = null
          for (const ding_yue_zhe of [...huo_yue_liu.subscribers]) {
            if (!ding_yue_zhe.res.destroyed) ding_yue_zhe.res.destroy(huo_yue_liu.error)
            ding_yue_zhe.cleanup()
          }
        }
      }
    } catch (cuo_wu) {
      if (!huo_yue_liu.abortedByIdle) {
        huo_yue_liu.error = cuo_wu instanceof Error ? cuo_wu : new Error(String(cuo_wu))
        huo_yue_liu.ended = true
        huo_yue_liu.diskWriter?.abort()
        huo_yue_liu.diskWriter = null
        for (const ding_yue_zhe of [...huo_yue_liu.subscribers]) {
          if (!ding_yue_zhe.res.destroyed && !ding_yue_zhe.res.writableEnded) ding_yue_zhe.res.end()
          ding_yue_zhe.cleanup()
        }
      }
    } finally {
      if (huo_yue_liu.idleTimer) {
        clearTimeout(huo_yue_liu.idleTimer)
        huo_yue_liu.idleTimer = null
      }
      if (this.huo_yue_liu_biao.get(huo_yue_liu.url) === huo_yue_liu) {
        this.huo_yue_liu_biao.delete(huo_yue_liu.url)
      }
      void du_qu_qi.cancel().catch(() => undefined)
      try {
        du_qu_qi.releaseLock()
      } catch {
        // 忽略已释放的 reader lock
      }
    }
  }

  private async yu_re_yuan_cheng_yin_pin(
    yuan_shi_di_zhi: string,
    yu_re_zi_jie_shu: number,
    chao_shi_hao_miao: number,
    du_qu_kong_xian_chao_shi: number,
    wai_bu_xin_hao?: AbortSignal,
    huan_cun_shang_xia_wen?: PrefetchCacheContext,
  ): Promise<PrefetchVerifyResult> {
    if (wai_bu_xin_hao?.aborted) {
      const cuo_wu = new Error('音频预热已取消')
      cuo_wu.name = 'AbortError'
      throw cuo_wu
    }
    let jie_xi_di_zhi: URL
    try {
      jie_xi_di_zhi = new URL(yuan_shi_di_zhi)
    } catch {
      throw new Error('音频地址无效')
    }
    if (!shi_yun_xu_yuan_cheng_di_zhi(jie_xi_di_zhi)) throw new Error('音频地址被安全策略拒绝')
    const kai_shi_shi_ke = performance.now()
    const kong_zhi_qi = new AbortController()
    const chao_shi_ding_shi_qi = setTimeout(() => kong_zhi_qi.abort(new Error('上游音频连接超时')), chao_shi_hao_miao)
    const xiang_ying_wai_bu = (): void => {
      clearTimeout(chao_shi_ding_shi_qi)
      if (!kong_zhi_qi.signal.aborted) {
        const cuo_wu = new Error('音频预热已取消')
        cuo_wu.name = 'AbortError'
        kong_zhi_qi.abort(cuo_wu)
      }
    }
    if (wai_bu_xin_hao) {
      if (wai_bu_xin_hao.aborted) xiang_ying_wai_bu()
      else wai_bu_xin_hao.addEventListener('abort', xiang_ying_wai_bu, { once: true })
    }
    let shang_you_xiang_ying: Response
    try {
      shang_you_xiang_ying = await fetch(jie_xi_di_zhi, {
        method: 'GET',
        headers: { ...platformHeaders(jie_xi_di_zhi.hostname), range: `bytes=0-${yu_re_zi_jie_shu - 1}` },
        redirect: 'follow',
        signal: kong_zhi_qi.signal,
      })
    } finally {
      clearTimeout(chao_shi_ding_shi_qi)
    }
    const shou_bao_hao_miao = Math.max(0, Math.round(performance.now() - kai_shi_shi_ke))
    const jie_bang_wai_bu = (): void => {
      if (wai_bu_xin_hao) wai_bu_xin_hao.removeEventListener('abort', xiang_ying_wai_bu)
    }
    if (shang_you_xiang_ying.url && !shi_yun_xu_yuan_cheng_di_zhi(new URL(shang_you_xiang_ying.url))) {
      jie_bang_wai_bu()
      void shang_you_xiang_ying.body?.cancel().catch(() => undefined)
      throw new Error('上游重定向到内网地址，已拒绝')
    }
    const yuan_shi_nei_rong_lei_xing = shang_you_xiang_ying.headers.get('content-type')?.toLowerCase() ?? ''
    if (
      (shang_you_xiang_ying.status !== 200 && shang_you_xiang_ying.status !== 206) ||
      shi_fou_ju_jue_nei_rong_lei_xing(yuan_shi_nei_rong_lei_xing)
    ) {
      jie_bang_wai_bu()
      void shang_you_xiang_ying.body?.cancel().catch(() => undefined)
      throw new Error(`上游音频响应无效（HTTP ${shang_you_xiang_ying.status}，${yuan_shi_nei_rong_lei_xing || 'unknown'}）`)
    }
    const nei_rong_fan_wei = shang_you_xiang_ying.headers.get('content-range') ?? ''
    if (shang_you_xiang_ying.status === 206 && nei_rong_fan_wei && !/^bytes\s+0-/i.test(nei_rong_fan_wei.trim())) {
      jie_bang_wai_bu()
      void shang_you_xiang_ying.body?.cancel().catch(() => undefined)
      throw new Error(`上游音频 206 起始字节错位（${nei_rong_fan_wei}）`)
    }
    const zong_zi_jie_shu = Number(/\/(\d+)$/.exec(nei_rong_fan_wei)?.[1] ?? shang_you_xiang_ying.headers.get('content-length') ?? 0)
    if (zong_zi_jie_shu > 0 && zong_zi_jie_shu < 40960) {
      jie_bang_wai_bu()
      void shang_you_xiang_ying.body?.cancel().catch(() => undefined)
      throw new Error('上游返回过短占位流')
    }
    const shu_ju_kuai_lie_biao: Buffer[] = []
    let yi_du_zi_jie = 0
    try {
      if (shang_you_xiang_ying.body) {
        const du_qu_qi = shang_you_xiang_ying.body.getReader()
        try {
          while (yi_du_zi_jie < yu_re_zi_jie_shu) {
            const xia_yi_kuai = await dai_chao_shi_du_qu(du_qu_qi, du_qu_kong_xian_chao_shi, kong_zhi_qi)
            if (xia_yi_kuai.done) break
            const huan_chong_kuai = Buffer.from(xia_yi_kuai.value)
            const jie_qu_chang_du = Math.min(huan_chong_kuai.length, yu_re_zi_jie_shu - yi_du_zi_jie)
            if (jie_qu_chang_du > 0) {
              shu_ju_kuai_lie_biao.push(huan_chong_kuai.subarray(0, jie_qu_chang_du))
              yi_du_zi_jie += jie_qu_chang_du
            }
            if (yi_du_zi_jie >= yu_re_zi_jie_shu) {
              await du_qu_qi.cancel().catch(() => undefined)
              break
            }
          }
        } finally {
          du_qu_qi.releaseLock()
        }
      }
    } finally {
      jie_bang_wai_bu()
    }
    if (yi_du_zi_jie < 1) throw new Error('上游未返回音频数据')
    const he_bing_huan_chong = Buffer.concat(shu_ju_kuai_lie_biao, yi_du_zi_jie)
    const mo_shu_jian_ce = jian_ce_yin_pin_mo_shu(he_bing_huan_chong)
    if (mo_shu_jian_ce.rejectedReason) throw new Error(mo_shu_jian_ce.rejectedReason)
    if (shi_fou_fan_hua_lei_xing(yuan_shi_nei_rong_lei_xing) && !mo_shu_jian_ce.supportedMime) {
      throw new Error(`上游返回无法识别的二进制流（${yuan_shi_nei_rong_lei_xing || 'unknown'}）`)
    }
    const nei_rong_lei_xing = gui_fan_yin_pin_nei_rong_lei_xing(yuan_shi_nei_rong_lei_xing, mo_shu_jian_ce.supportedMime)
    this.yu_re_huan_cun_biao.set(yuan_shi_di_zhi, {
      buffer: he_bing_huan_chong,
      contentType: nei_rong_lei_xing,
      totalSize: zong_zi_jie_shu,
      expiresAt: Date.now() + yu_re_huan_cun_bian_liang_ttl_hao_miao,
      lastUsedAt: Date.now(),
      cacheContext: huan_cun_shang_xia_wen,
    })
    this.tao_tai_yu_re_huan_cun()
    return {
      contentType: nei_rong_lei_xing,
      totalSize: zong_zi_jie_shu,
      cachedBytes: he_bing_huan_chong.length,
      cacheHit: false,
      firstByteMs: shou_bao_hao_miao,
      verifyMs: Math.max(0, Math.round(performance.now() - kai_shi_shi_ke)),
    }
  }

  private tao_tai_yu_re_huan_cun(): void {
    let zong_zi_jie = [...this.yu_re_huan_cun_biao.values()].reduce((lei_ji, xiang) => lei_ji + xiang.buffer.length, 0)
    while (this.yu_re_huan_cun_biao.size > yu_re_zui_da_tiao_mu || zong_zi_jie > yu_re_zui_da_zi_jie) {
      const zui_jiu_xiang = [...this.yu_re_huan_cun_biao.entries()].sort((jia, yi) => jia[1].lastUsedAt - yi[1].lastUsedAt)[0]
      if (!zui_jiu_xiang) break
      zong_zi_jie -= zui_jiu_xiang[1].buffer.length
      this.yu_re_huan_cun_biao.delete(zui_jiu_xiang[0])
    }
  }

  private async zhuan_fa_yuan_cheng_yin_pin(
    qing_qiu: IncomingMessage,
    xiang_ying: ServerResponse,
    jie_xi_di_zhi: URL,
    fan_wei_tou: string | undefined,
    tiao_guo_zi_jie_shu = 0,
    hui_tui_lei_xing = 'audio/mpeg',
    zui_da_xie_ru_zi_jie_shu?: number,
    ci_pan_xie_ru_qi?: AudioDiskCacheWriter,
    yu_qi_zong_zi_jie = 0,
  ): Promise<void> {
    const qing_qiu_tou = platformHeaders(jie_xi_di_zhi.hostname)
    if (fan_wei_tou) qing_qiu_tou.range = fan_wei_tou
    const kong_zhi_qi = new AbortController()
    const lian_jie_chao_shi_qi = setTimeout(() => kong_zhi_qi.abort(new Error('上游音频连接超时')), 20000)
    const ke_hu_duan_guan_bi_zhong_zhi = (): void => {
      clearTimeout(lian_jie_chao_shi_qi)
      if (!kong_zhi_qi.signal.aborted) kong_zhi_qi.abort()
    }
    qing_qiu.once('close', ke_hu_duan_guan_bi_zhong_zhi)
    let shang_you_xiang_ying: Response
    try {
      shang_you_xiang_ying = await fetch(jie_xi_di_zhi, { headers: qing_qiu_tou, redirect: 'follow', signal: kong_zhi_qi.signal })
    } finally {
      clearTimeout(lian_jie_chao_shi_qi)
      qing_qiu.off('close', ke_hu_duan_guan_bi_zhong_zhi)
    }
    if (shang_you_xiang_ying.url && !shi_yun_xu_yuan_cheng_di_zhi(new URL(shang_you_xiang_ying.url))) {
      ci_pan_xie_ru_qi?.abort()
      void shang_you_xiang_ying.body?.cancel().catch(() => undefined)
      if (!xiang_ying.headersSent) shu_chu_json_cuo_wu(xiang_ying, 502, '上游重定向到内网地址，已拒绝')
      return
    }
    const yuan_shi_nei_rong_lei_xing = shang_you_xiang_ying.headers.get('content-type')?.toLowerCase() ?? ''
    const nei_rong_lei_xing = gui_fan_yin_pin_nei_rong_lei_xing(yuan_shi_nei_rong_lei_xing || hui_tui_lei_xing)
    if (
      (shang_you_xiang_ying.status !== 200 && shang_you_xiang_ying.status !== 206) ||
      shi_fou_ju_jue_nei_rong_lei_xing(yuan_shi_nei_rong_lei_xing)
    ) {
      ci_pan_xie_ru_qi?.abort()
      void shang_you_xiang_ying.body?.cancel().catch(() => undefined)
      if (!xiang_ying.headersSent) shu_chu_json_cuo_wu(xiang_ying, 502, `上游音频响应无效（HTTP ${shang_you_xiang_ying.status}，${yuan_shi_nei_rong_lei_xing || nei_rong_lei_xing}）`)
      else if (!xiang_ying.writableEnded) xiang_ying.end()
      return
    }
    if (shang_you_xiang_ying.status === 206 && tiao_guo_zi_jie_shu > 0) {
      const fan_wei_xiang_ying = shang_you_xiang_ying.headers.get('content-range')?.trim() ?? ''
      if (fan_wei_xiang_ying && !fan_wei_xiang_ying.toLowerCase().startsWith(`bytes ${tiao_guo_zi_jie_shu}-`)) {
        ci_pan_xie_ru_qi?.abort()
        void shang_you_xiang_ying.body?.cancel().catch(() => undefined)
        if (!xiang_ying.headersSent) shu_chu_json_cuo_wu(xiang_ying, 502, `上游音频续传偏移错位（${fan_wei_xiang_ying}）`)
        else if (!xiang_ying.destroyed) xiang_ying.destroy(new Error('上游音频续传偏移错位'))
        return
      }
    }
    if (!xiang_ying.headersSent) {
      const xiang_ying_tou: Record<string, string> = {
        'content-type': nei_rong_lei_xing,
        'accept-ranges': shang_you_xiang_ying.headers.get('accept-ranges') ?? 'bytes',
      }
      for (const tou_ming_cheng of ['content-length', 'content-range', 'etag', 'last-modified']) {
        const tou_zhi = shang_you_xiang_ying.headers.get(tou_ming_cheng)
        if (tou_zhi) xiang_ying_tou[tou_ming_cheng] = tou_zhi
      }
      xiang_ying.writeHead(shang_you_xiang_ying.status === 206 ? 206 : 200, xiang_ying_tou)
    }
    if (!shang_you_xiang_ying.body) {
      ci_pan_xie_ru_qi?.abort()
      if (!xiang_ying.writableEnded) xiang_ying.end()
      return
    }
    const ke_du_liu = Readable.fromWeb(shang_you_xiang_ying.body as any)
    let sheng_yu_tiao_guo = shang_you_xiang_ying.status === 200 && tiao_guo_zi_jie_shu > 0 ? tiao_guo_zi_jie_shu : 0
    let sheng_yu_xie_ru = typeof zui_da_xie_ru_zi_jie_shu === 'number' ? Math.max(0, zui_da_xie_ru_zi_jie_shu) : Number.POSITIVE_INFINITY
    let yi_qing_li = false
    let yi_wan_cheng_ci_pan = false
    const guan_bi_liu = (zi_ran_jie_shu = false): void => {
      if (yi_qing_li) return
      yi_qing_li = true
      qing_qiu.off('close', guan_bi_liu_zhong_duan)
      xiang_ying.off('close', guan_bi_liu_zhong_duan)
      if (!zi_ran_jie_shu && ci_pan_xie_ru_qi && !yi_wan_cheng_ci_pan) {
        ci_pan_xie_ru_qi.abort()
      }
      if (!ke_du_liu.destroyed) ke_du_liu.destroy()
      if (!kong_zhi_qi.signal.aborted) kong_zhi_qi.abort()
    }
    const guan_bi_liu_zhong_duan = (): void => guan_bi_liu(false)
    const xie_ru_shu_ju_kuai = (shu_ju_kuai: Buffer): void => {
      if (xiang_ying.destroyed || xiang_ying.writableEnded) return
      if (sheng_yu_xie_ru <= 0) {
        guan_bi_liu(true)
        if (!xiang_ying.destroyed && !xiang_ying.writableEnded) xiang_ying.end()
        return
      }
      const dai_xie_ru = shu_ju_kuai.length > sheng_yu_xie_ru ? shu_ju_kuai.subarray(0, sheng_yu_xie_ru) : shu_ju_kuai
      if (Number.isFinite(sheng_yu_xie_ru)) sheng_yu_xie_ru -= dai_xie_ru.length
      ci_pan_xie_ru_qi?.write(dai_xie_ru)
      if (!xiang_ying.write(dai_xie_ru)) {
        ke_du_liu.pause()
        xiang_ying.once('drain', () => {
          if (!yi_qing_li && !ke_du_liu.destroyed) ke_du_liu.resume()
        })
      }
      if (sheng_yu_xie_ru <= 0) {
        if (ci_pan_xie_ru_qi && yu_qi_zong_zi_jie > 0) {
          yi_wan_cheng_ci_pan = true
          void ci_pan_xie_ru_qi.commit(yu_qi_zong_zi_jie)
        }
        guan_bi_liu(true)
        if (!xiang_ying.destroyed && !xiang_ying.writableEnded) xiang_ying.end()
      }
    }
    ke_du_liu.on('data', (shu_ju_kuai: Buffer) => {
      if (xiang_ying.destroyed || xiang_ying.writableEnded) return
      if (sheng_yu_tiao_guo > 0) {
        if (shu_ju_kuai.length <= sheng_yu_tiao_guo) {
          sheng_yu_tiao_guo -= shu_ju_kuai.length
          return
        }
        const pian_yi_liang = sheng_yu_tiao_guo
        sheng_yu_tiao_guo = 0
        xie_ru_shu_ju_kuai(shu_ju_kuai.subarray(pian_yi_liang))
        return
      }
      xie_ru_shu_ju_kuai(shu_ju_kuai)
    })
    ke_du_liu.on('error', () => {
      guan_bi_liu(false)
      if (!xiang_ying.destroyed && !xiang_ying.writableEnded) xiang_ying.end()
    })
    xiang_ying.once('error', guan_bi_liu_zhong_duan)
    qing_qiu.once('close', guan_bi_liu_zhong_duan)
    xiang_ying.once('close', guan_bi_liu_zhong_duan)
    ke_du_liu.once('end', () => {
      if (ci_pan_xie_ru_qi && !yi_wan_cheng_ci_pan && yu_qi_zong_zi_jie > 0) {
        yi_wan_cheng_ci_pan = true
        void ci_pan_xie_ru_qi.commit(yu_qi_zong_zi_jie)
      }
      qing_qiu.off('close', guan_bi_liu_zhong_duan)
      xiang_ying.off('close', guan_bi_liu_zhong_duan)
      if (!xiang_ying.writableEnded && !xiang_ying.destroyed) xiang_ying.end()
    })
  }

  private async chu_li_tu_pian_qing_qiu(xiang_ying: ServerResponse, mu_biao_di_zhi: string | null): Promise<void> {
    if (!mu_biao_di_zhi) return shu_chu_json_cuo_wu(xiang_ying, 400, '缺少图片地址')
    let jie_xi_di_zhi: URL
    try {
      jie_xi_di_zhi = new URL(mu_biao_di_zhi)
    } catch {
      return shu_chu_json_cuo_wu(xiang_ying, 400, '图片地址无效')
    }
    if (!shi_yun_xu_yuan_cheng_di_zhi(jie_xi_di_zhi)) {
      return shu_chu_json_cuo_wu(xiang_ying, 400, '图片地址被安全策略拒绝')
    }
    const nei_cun_huan_cun = this.huo_qu_tu_pian_nei_cun_huan_cun(mu_biao_di_zhi)
    if (nei_cun_huan_cun) return this.fa_song_tu_pian(xiang_ying, nei_cun_huan_cun)
    let jia_zai_ren_wu = this.jin_xing_zhong_tu_pian_biao.get(mu_biao_di_zhi)
    if (!jia_zai_ren_wu) {
      jia_zai_ren_wu = this.la_qu_yuan_cheng_tu_pian(mu_biao_di_zhi, jie_xi_di_zhi)
      this.jin_xing_zhong_tu_pian_biao.set(mu_biao_di_zhi, jia_zai_ren_wu)
    }
    try {
      const tu_pian_xiang = await jia_zai_ren_wu
      this.xie_ru_tu_pian_nei_cun_huan_cun(mu_biao_di_zhi, tu_pian_xiang)
      this.fa_song_tu_pian(xiang_ying, tu_pian_xiang)
    } catch (cuo_wu) {
      const cuo_wu_xiao_xi = cuo_wu instanceof Error ? cuo_wu.message : '图片加载失败'
      const zhuang_tai_ma = cuo_wu_xiao_xi.includes('安全策略') || cuo_wu_xiao_xi.includes('已拒绝') ? 400 : 404
      shu_chu_json_cuo_wu(xiang_ying, zhuang_tai_ma, cuo_wu_xiao_xi)
    } finally {
      if (this.jin_xing_zhong_tu_pian_biao.get(mu_biao_di_zhi) === jia_zai_ren_wu) {
        this.jin_xing_zhong_tu_pian_biao.delete(mu_biao_di_zhi)
      }
    }
  }

  private async la_qu_yuan_cheng_tu_pian(mu_biao_di_zhi: string, jie_xi_di_zhi: URL): Promise<TuPianHuanCunTiaoMu> {
    if (!shi_yun_xu_yuan_cheng_di_zhi(jie_xi_di_zhi)) {
      throw new Error('图片地址被安全策略拒绝')
    }
    const ci_pan_huan_cun = await this.du_qu_tu_pian_ci_pan_huan_cun(mu_biao_di_zhi)
    if (ci_pan_huan_cun) return ci_pan_huan_cun
    const shang_you_xiang_ying = await fetch(jie_xi_di_zhi, {
      headers: platformHeaders(jie_xi_di_zhi.hostname),
      redirect: 'follow',
      signal: AbortSignal.timeout(15000),
    })
    if (shang_you_xiang_ying.url && !shi_yun_xu_yuan_cheng_di_zhi(new URL(shang_you_xiang_ying.url))) {
      void shang_you_xiang_ying.body?.cancel().catch(() => undefined)
      throw new Error('图片重定向到内网地址，已拒绝')
    }
    const nei_rong_lei_xing = shang_you_xiang_ying.headers.get('content-type')?.toLowerCase() ?? ''
    if (!shang_you_xiang_ying.ok || !nei_rong_lei_xing.startsWith('image/')) {
      void shang_you_xiang_ying.body?.cancel().catch(() => undefined)
      throw new Error('图片加载失败')
    }
    const tu_pian_xiang: TuPianHuanCunTiaoMu = {
      buffer: Buffer.from(await shang_you_xiang_ying.arrayBuffer()),
      contentType: nei_rong_lei_xing,
      lastUsedAt: Date.now(),
    }
    void this.xie_ru_tu_pian_ci_pan_huan_cun(mu_biao_di_zhi, tu_pian_xiang).catch(() => undefined)
    return tu_pian_xiang
  }

  private huo_qu_tu_pian_nei_cun_huan_cun(yuan_shi_di_zhi: string): TuPianHuanCunTiaoMu | null {
    const huan_cun_xiang = this.tu_pian_huan_cun_biao.get(yuan_shi_di_zhi)
    if (!huan_cun_xiang) return null
    huan_cun_xiang.lastUsedAt = Date.now()
    this.tu_pian_huan_cun_biao.delete(yuan_shi_di_zhi)
    this.tu_pian_huan_cun_biao.set(yuan_shi_di_zhi, huan_cun_xiang)
    return huan_cun_xiang
  }

  private xie_ru_tu_pian_nei_cun_huan_cun(yuan_shi_di_zhi: string, tu_pian_xiang: TuPianHuanCunTiaoMu): void {
    const jiu_tiao_mu = this.tu_pian_huan_cun_biao.get(yuan_shi_di_zhi)
    if (jiu_tiao_mu) this.tu_pian_huan_cun_zi_jie_shu -= jiu_tiao_mu.buffer.length
    const xin_tiao_mu = { ...tu_pian_xiang, lastUsedAt: Date.now() }
    this.tu_pian_huan_cun_biao.delete(yuan_shi_di_zhi)
    this.tu_pian_huan_cun_biao.set(yuan_shi_di_zhi, xin_tiao_mu)
    this.tu_pian_huan_cun_zi_jie_shu += xin_tiao_mu.buffer.length
    while (this.tu_pian_huan_cun_biao.size > tu_pian_chang_du_1_zui_da_tiao_mu || this.tu_pian_huan_cun_zi_jie_shu > tu_pian_chang_du_1_zui_da_zi_jie) {
      const zui_jiu_xiang = this.tu_pian_huan_cun_biao.entries().next().value as [string, TuPianHuanCunTiaoMu] | undefined
      if (!zui_jiu_xiang) break
      this.tu_pian_huan_cun_biao.delete(zui_jiu_xiang[0])
      this.tu_pian_huan_cun_zi_jie_shu -= zui_jiu_xiang[1].buffer.length
    }
  }

  private fa_song_tu_pian(xiang_ying: ServerResponse, tu_pian_xiang: TuPianHuanCunTiaoMu): void {
    if (xiang_ying.headersSent || xiang_ying.destroyed) return
    xiang_ying.writeHead(200, {
      'content-type': tu_pian_xiang.contentType,
      'content-length': tu_pian_xiang.buffer.length,
      'cache-control': tu_pian_huan_cun_kong_zhi,
    })
    xiang_ying.end(tu_pian_xiang.buffer)
  }

  private ji_suan_tu_pian_ha_xi(yuan_shi_di_zhi: string): string {
    return createHash('sha256').update(yuan_shi_di_zhi).digest('hex')
  }

  private async du_qu_tu_pian_ci_pan_huan_cun(yuan_shi_di_zhi: string): Promise<TuPianHuanCunTiaoMu | null> {
    if (!this.tu_pian_huan_cun_mu_lu) return null
    const ha_xi_zhi = this.ji_suan_tu_pian_ha_xi(yuan_shi_di_zhi)
    try {
      const yuan_shu_ju_lu_jing = join(this.tu_pian_huan_cun_mu_lu, `${ha_xi_zhi}.meta.json`)
      const yuan_shu_ju = JSON.parse(await readFile(yuan_shu_ju_lu_jing, 'utf8')) as TuPianCiPanYuanShuJu
      if (!yuan_shu_ju || yuan_shu_ju.url !== yuan_shi_di_zhi || !yuan_shu_ju.fileName) return null
      const shu_ju_huan_chong = await readFile(join(this.tu_pian_huan_cun_mu_lu, yuan_shu_ju.fileName))
      const tu_pian_xiang = { buffer: shu_ju_huan_chong, contentType: yuan_shu_ju.contentType, lastUsedAt: Date.now() }
      void utimes(yuan_shu_ju_lu_jing, new Date(), new Date()).catch(() => undefined)
      return tu_pian_xiang
    } catch {
      return null
    }
  }

  private async xie_ru_tu_pian_ci_pan_huan_cun(yuan_shi_di_zhi: string, tu_pian_xiang: TuPianHuanCunTiaoMu): Promise<void> {
    if (!this.tu_pian_huan_cun_mu_lu) return
    await mkdir(this.tu_pian_huan_cun_mu_lu, { recursive: true })
    const ha_xi_zhi = this.ji_suan_tu_pian_ha_xi(yuan_shi_di_zhi)
    const kuo_zhan_ming = tu_pian_xiang.contentType.split('/')[1]?.replace(/[^a-z0-9]+/gi, '').slice(0, 8) || 'img'
    const wen_jian_ming = `${ha_xi_zhi}.${kuo_zhan_ming}`
    const yuan_shu_ju_lu_jing = join(this.tu_pian_huan_cun_mu_lu, `${ha_xi_zhi}.meta.json`)
    const shu_ju_lu_jing = join(this.tu_pian_huan_cun_mu_lu, wen_jian_ming)
    const yuan_shu_ju: TuPianCiPanYuanShuJu = {
      url: yuan_shi_di_zhi,
      contentType: tu_pian_xiang.contentType,
      fileName: wen_jian_ming,
      size: tu_pian_xiang.buffer.length,
      lastUsedAt: Date.now(),
    }
    await writeFile(shu_ju_lu_jing, tu_pian_xiang.buffer)
    await writeFile(yuan_shu_ju_lu_jing, JSON.stringify(yuan_shu_ju), 'utf8')
    void this.tao_tai_tu_pian_ci_pan_huan_cun().catch(() => undefined)
  }

  private async tao_tai_tu_pian_ci_pan_huan_cun(): Promise<void> {
    if (!this.tu_pian_huan_cun_mu_lu) return
    const wen_jian_ming_lie_biao = await readdir(this.tu_pian_huan_cun_mu_lu)
    const ci_pan_tiao_mu_lie_biao: Array<{ yuan_shu_ju_lu_jing: string; shu_ju_lu_jing: string; da_xiao: number; zui_jin_shi_yong: number }> = []
    for (const wen_jian_ming of wen_jian_ming_lie_biao) {
      if (!wen_jian_ming.endsWith('.meta.json')) continue
      try {
        const yuan_shu_ju_lu_jing = join(this.tu_pian_huan_cun_mu_lu, wen_jian_ming)
        const yuan_shu_ju = JSON.parse(await readFile(yuan_shu_ju_lu_jing, 'utf8')) as TuPianCiPanYuanShuJu
        const shu_ju_lu_jing = join(this.tu_pian_huan_cun_mu_lu, yuan_shu_ju.fileName)
        const wen_jian_xin_xi = await stat(shu_ju_lu_jing)
        ci_pan_tiao_mu_lie_biao.push({
          yuan_shu_ju_lu_jing,
          shu_ju_lu_jing,
          da_xiao: wen_jian_xin_xi.size,
          zui_jin_shi_yong: Math.max(Number(yuan_shu_ju.lastUsedAt) || 0, wen_jian_xin_xi.mtimeMs),
        })
      } catch {
        // 清理损坏元数据时忽略单个文件读取失败。
      }
    }
    let zong_zi_jie = ci_pan_tiao_mu_lie_biao.reduce((lei_ji, xiang) => lei_ji + xiang.da_xiao, 0)
    for (const tiao_mu of ci_pan_tiao_mu_lie_biao.sort((jia, yi) => jia.zui_jin_shi_yong - yi.zui_jin_shi_yong)) {
      if (zong_zi_jie <= tu_pian_chang_du_2_zui_da_zi_jie) break
      await unlink(tiao_mu.shu_ju_lu_jing).catch(() => undefined)
      await unlink(tiao_mu.yuan_shu_ju_lu_jing).catch(() => undefined)
      zong_zi_jie -= tiao_mu.da_xiao
    }
  }
}

export const audioFileName = (wen_jian_lu_jing: string): string => basename(wen_jian_lu_jing, extname(wen_jian_lu_jing))

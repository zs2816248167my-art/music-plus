import { AsyncLocalStorage } from 'node:async_hooks'
import vm from 'node:vm'
import { createCipheriv, createHash, publicEncrypt, randomBytes } from 'node:crypto'
import { deflate, inflate } from 'node:zlib'
import { promisify } from 'node:util'
import type { Track, UserApiRecord, UserApiRuntimeStatus, UserApiSourceCapability } from '../shared/ipcTypes'

declare const require: NodeRequire

const {
  BUILTIN_USER_API_ID: nei_zhi_yong_hu_jie_kou_biao_shi,
  BUILTIN_USER_APIS: nei_zhi_yong_hu_jie_kou_zu,
  BUILTIN_USER_API: nei_zhi_yong_hu_jie_kou,
  BUILTIN_USER_API_IDS: nei_zhi_yin_yuan_biao_shi_lie_biao,
  isBuiltinUserApiId: bian_liang_kun_bang_bao_pan,
} = require('./sdkBundle.cjs') as {
  BUILTIN_USER_API_ID: string
  BUILTIN_USER_APIS: UserApiRecord[]
  BUILTIN_USER_API: UserApiRecord
  BUILTIN_USER_API_IDS: readonly string[]
  isBuiltinUserApiId: (id?: string | null) => boolean
}

export { nei_zhi_yong_hu_jie_kou_biao_shi as BUILTIN_USER_API_ID, nei_zhi_yong_hu_jie_kou_zu as BUILTIN_USER_APIS, nei_zhi_yong_hu_jie_kou as BUILTIN_USER_API }
export const isBuiltinUserApiId = (yin_yuan_biao_shi_3?: string | null): boolean => bian_liang_kun_bang_bao_pan(yin_yuan_biao_shi_3)

const yi_bu_jie_ya_inflate = promisify(inflate)
const yi_bu_ya_suo_deflate = promisify(deflate)
const zhi_chi_ping_tai_lie_biao = ['kw', 'kg', 'tx', 'wy', 'mg'] as const
const zhi_chi_yin_zhi_lie_biao = ['128k', '320k', 'flac', 'flac24bit'] as const

type sha_xiang_yun_xing_zhuang_tai = {
  yin_yuan_ji_lu: UserApiRecord
  sha_xiang_shang_xia_wen: vm.Context
  qing_qiu_chu_li_qi: ((qing_qiu_zai_he: unknown) => unknown) | null
  ping_tai_neng_li_ying_she: Record<string, UserApiSourceCapability>
  yun_xing_zhuang_tai: UserApiRuntimeStatus['status']
  zhuang_tai_xiao_xi: string
  chu_shi_hua_cheng_nuo: Promise<void>
  chu_shi_hua_wan_cheng: () => void
  chu_shi_hua_shi_bai: (cuo_wu: Error) => void
  yi_chu_shi_hua: boolean
}

const ti_qu_chun_wen_ben = (yuan_shi_zhi: unknown): string =>
  typeof yuan_shi_zhi === 'string' ? yuan_shi_zhi.trim() : ''

export function parseScriptMetadata(jiao_ben_nei_rong: string): UserApiRecord {
  const yuan_shu_ju_ying_she: Record<string, string> = {}
  const kuai_zhu_shi_zheng_ze = /\/\*[\s\S]*?\*\//g
  const kuai_zhu_shi_wen_ben = jiao_ben_nei_rong.match(kuai_zhu_shi_zheng_ze)?.join('\n') ?? ''
  const du_qu_biao_qian = (biao_qian_ming: string): string => {
    const kuai_biao_qian_zheng_ze = new RegExp(
      `(?:^|\\n)\\s*(?:\\/\\*+!?\\s*)?(?:\\*\\s*)?@${biao_qian_ming}\\s+(.+?)(?:\\s*\\*\\/)?\\s*(?=\\n|$)`,
      'i',
    )
    const hang_biao_qian_zheng_ze = new RegExp(`^\\s*//\\s*@${biao_qian_ming}\\s+(.+)$`, 'mi')
    return (
      ti_qu_chun_wen_ben(kuai_biao_qian_zheng_ze.exec(kuai_zhu_shi_wen_ben)?.[1]) ||
      ti_qu_chun_wen_ben(hang_biao_qian_zheng_ze.exec(jiao_ben_nei_rong)?.[1])
    )
  }
  for (const biao_qian_ming of ['name', 'description', 'version', 'author', 'homepage']) {
    yuan_shu_ju_ying_she[biao_qian_ming] = du_qu_biao_qian(biao_qian_ming)
  }
  return {
    id: randomBytes(16).toString('hex'),
    name: yuan_shu_ju_ying_she.name || '未命名音源',
    description: yuan_shu_ju_ying_she.description,
    version: yuan_shu_ju_ying_she.version,
    author: yuan_shu_ju_ying_she.author,
    homepage: yuan_shu_ju_ying_she.homepage,
    script: jiao_ben_nei_rong,
    enabled: true,
  }
}

export const metadata = parseScriptMetadata

// 判断四段 IPv4 字节是否属于私网、回环、链路本地或未指定地址段
const shi_fou_si_wang_ipv4_zi_jie = (
  di_yi_duan: number,
  di_er_duan: number,
  di_san_duan: number,
  di_si_duan: number,
): boolean => {
  if (
    !Number.isInteger(di_yi_duan) ||
    !Number.isInteger(di_er_duan) ||
    !Number.isInteger(di_san_duan) ||
    !Number.isInteger(di_si_duan) ||
    di_yi_duan < 0 ||
    di_yi_duan > 255 ||
    di_er_duan < 0 ||
    di_er_duan > 255 ||
    di_san_duan < 0 ||
    di_san_duan > 255 ||
    di_si_duan < 0 ||
    di_si_duan > 255
  ) {
    return true
  }
  return (
    di_yi_duan === 0 ||
    di_yi_duan === 10 ||
    di_yi_duan === 127 ||
    (di_yi_duan === 169 && di_er_duan === 254) ||
    (di_yi_duan === 172 && di_er_duan >= 16 && di_er_duan <= 31) ||
    (di_yi_duan === 192 && di_er_duan === 168) ||
    (di_yi_duan === 100 && di_er_duan >= 64 && di_er_duan <= 127)
  )
}

// 将压缩、完整或内嵌 IPv4 的 IPv6 字面量解析为 8 个 16 位无符号整数段
const jie_xi_ipv6_ba_duan = (bian_liang_ipv6_wen_ben: string): number[] | null => {
  let gui_fan_wen_ben = bian_liang_ipv6_wen_ben.trim().toLowerCase()
  if (!gui_fan_wen_ben) return null
  const nei_qian_ipv4_pi_pei = gui_fan_wen_ben.match(/^(.*:)(\d+)\.(\d+)\.(\d+)\.(\d+)$/)
  if (nei_qian_ipv4_pi_pei) {
    const bian_liang_ipv4_duan_lie_biao = nei_qian_ipv4_pi_pei.slice(2, 6).map(Number)
    if (bian_liang_ipv4_duan_lie_biao.some(duan_zhi => !Number.isInteger(duan_zhi) || duan_zhi < 0 || duan_zhi > 255)) {
      return null
    }
    const gao_shi_liu_wei = ((bian_liang_ipv4_duan_lie_biao[0] << 8) | bian_liang_ipv4_duan_lie_biao[1]).toString(16)
    const di_shi_liu_wei = ((bian_liang_ipv4_duan_lie_biao[2] << 8) | bian_liang_ipv4_duan_lie_biao[3]).toString(16)
    gui_fan_wen_ben = `${nei_qian_ipv4_pi_pei[1]}${gao_shi_liu_wei}:${di_shi_liu_wei}`
  }

  let shi_liu_jin_zhi_zu: string[]
  if (gui_fan_wen_ben.includes('::')) {
    const shuang_mao_hao_fen_duan = gui_fan_wen_ben.split('::')
    if (shuang_mao_hao_fen_duan.length !== 2) return null
    const zuo_ce_zu = shuang_mao_hao_fen_duan[0] ? shuang_mao_hao_fen_duan[0].split(':') : []
    const you_ce_zu = shuang_mao_hao_fen_duan[1] ? shuang_mao_hao_fen_duan[1].split(':') : []
    const que_shi_zu_shu = 8 - zuo_ce_zu.length - you_ce_zu.length
    if (que_shi_zu_shu < 1) return null
    shi_liu_jin_zhi_zu = [...zuo_ce_zu, ...Array.from({ length: que_shi_zu_shu }, () => '0'), ...you_ce_zu]
  } else {
    shi_liu_jin_zhi_zu = gui_fan_wen_ben.split(':')
    if (shi_liu_jin_zhi_zu.length !== 8) return null
  }

  const jie_xi_jie_guo: number[] = []
  for (const dan_zu_wen_ben of shi_liu_jin_zhi_zu) {
    if (!/^[0-9a-f]{1,4}$/.test(dan_zu_wen_ben)) return null
    jie_xi_jie_guo.push(parseInt(dan_zu_wen_ben, 16))
  }
  return jie_xi_jie_guo
}

// 校验请求 URL 是否命中本地、私网或受限 IPv4/IPv6 地址（防 SSRF）
const shi_fou_bei_lan_jie_di_zhi = (qing_qiu_di_zhi: string): boolean => {
  let jie_xi_di_zhi: URL
  try {
    jie_xi_di_zhi = new URL(qing_qiu_di_zhi)
  } catch {
    return true
  }
  if (jie_xi_di_zhi.protocol !== 'http:' && jie_xi_di_zhi.protocol !== 'https:') return true
  const qu_kuo_hao_zhu_ji = jie_xi_di_zhi.hostname.trim().toLowerCase().replace(/^\[|\]$/g, '')
  const wu_qu_yu_zhu_ji = qu_kuo_hao_zhu_ji.split('%')[0]
  if (
    !wu_qu_yu_zhu_ji ||
    wu_qu_yu_zhu_ji === 'localhost' ||
    wu_qu_yu_zhu_ji.endsWith('.localhost') ||
    wu_qu_yu_zhu_ji.endsWith('.local')
  ) {
    return true
  }

  const bian_liang_ipv4_pi_pei = wu_qu_yu_zhu_ji.match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)$/)
  if (bian_liang_ipv4_pi_pei) {
    const [di_yi_duan, di_er_duan, di_san_duan, di_si_duan] = bian_liang_ipv4_pi_pei.slice(1, 5).map(Number)
    return shi_fou_si_wang_ipv4_zi_jie(di_yi_duan, di_er_duan, di_san_duan, di_si_duan)
  }

  if (wu_qu_yu_zhu_ji.includes(':')) {
    const bian_liang_ipv6_bian_liang_ba_duan = jie_xi_ipv6_ba_duan(wu_qu_yu_zhu_ji)
    if (!bian_liang_ipv6_bian_liang_ba_duan) return true
    const qian_wu_duan_quan_ling =
      bian_liang_ipv6_bian_liang_ba_duan[0] === 0 &&
      bian_liang_ipv6_bian_liang_ba_duan[1] === 0 &&
      bian_liang_ipv6_bian_liang_ba_duan[2] === 0 &&
      bian_liang_ipv6_bian_liang_ba_duan[3] === 0 &&
      bian_liang_ipv6_bian_liang_ba_duan[4] === 0
    // 拦截 IPv6 未指定地址 (:: / 0:0:0:0:0:0:0:0) 与回环地址 (::1 / 0:0:0:0:0:0:0:1)
    if (
      qian_wu_duan_quan_ling &&
      bian_liang_ipv6_bian_liang_ba_duan[5] === 0 &&
      bian_liang_ipv6_bian_liang_ba_duan[6] === 0 &&
      (bian_liang_ipv6_bian_liang_ba_duan[7] === 0 || bian_liang_ipv6_bian_liang_ba_duan[7] === 1)
    ) {
      return true
    }
    // 拦截 IPv4-mapped IPv6 地址 (::ffff:...)
    if (qian_wu_duan_quan_ling && bian_liang_ipv6_bian_liang_ba_duan[5] === 0xffff) {
      return true
    }
    // 拦截旧式 IPv4 兼容 IPv6 中的私网段 (::w.x.y.z)
    if (qian_wu_duan_quan_ling && bian_liang_ipv6_bian_liang_ba_duan[5] === 0) {
      return shi_fou_si_wang_ipv4_zi_jie(
        (bian_liang_ipv6_bian_liang_ba_duan[6] >> 8) & 0xff,
        bian_liang_ipv6_bian_liang_ba_duan[6] & 0xff,
        (bian_liang_ipv6_bian_liang_ba_duan[7] >> 8) & 0xff,
        bian_liang_ipv6_bian_liang_ba_duan[7] & 0xff,
      )
    }
    // 拦截 IPv6 链路本地地址 (fe80::/10) 与唯一本地地址 (fc00::/7)
    if ((bian_liang_ipv6_bian_liang_ba_duan[0] & 0xffc0) === 0xfe80 || (bian_liang_ipv6_bian_liang_ba_duan[0] & 0xfe00) === 0xfc00) {
      return true
    }
  }

  return false
}

const gui_fan_hua_qing_qiu_tou = (yuan_shi_qing_qiu_tou: unknown): Record<string, string> => {
  if (!yuan_shi_qing_qiu_tou || typeof yuan_shi_qing_qiu_tou !== 'object') return {}
  return Object.fromEntries(
    Object.entries(yuan_shi_qing_qiu_tou as Record<string, unknown>).map(([tou_jian, tou_zhi]) => [
      tou_jian.toLowerCase(),
      String(tou_zhi),
    ]),
  )
}

const gui_fan_hua_biao_dan_zi_duan = (yuan_shi_zi_duan: unknown): Record<string, string> => {
  if (!yuan_shi_zi_duan || typeof yuan_shi_zi_duan !== 'object') return {}
  return Object.fromEntries(
    Object.entries(yuan_shi_zi_duan as Record<string, unknown>).map(([zi_duan_jian, zi_duan_zhi]) => [
      zi_duan_jian,
      String(zi_duan_zhi),
    ]),
  )
}

const sha_xiang_qing_qiu_xin_hao_cun_chu = new AsyncLocalStorage<AbortSignal>()

const he_bing_zhong_zhi_xin_hao = (
  chao_shi_hao_miao: number,
  wai_bu_xin_hao?: AbortSignal,
): { signal: AbortSignal; cleanup: () => void } => {
  const kong_zhi_qi = new AbortController()
  const chao_shi_ding_shi_qi = setTimeout(() => {
    if (!kong_zhi_qi.signal.aborted) kong_zhi_qi.abort(new Error('请求超时'))
  }, chao_shi_hao_miao)
  const xiang_ying_wai_bu = (): void => {
    clearTimeout(chao_shi_ding_shi_qi)
    if (!kong_zhi_qi.signal.aborted) {
      const yuan_yin = wai_bu_xin_hao?.reason ?? Object.assign(new Error('请求已取消'), { name: 'AbortError' })
      kong_zhi_qi.abort(yuan_yin)
    }
  }
  if (wai_bu_xin_hao) {
    if (wai_bu_xin_hao.aborted) xiang_ying_wai_bu()
    else wai_bu_xin_hao.addEventListener('abort', xiang_ying_wai_bu, { once: true })
  }
  return {
    signal: kong_zhi_qi.signal,
    cleanup: () => {
      clearTimeout(chao_shi_ding_shi_qi)
      if (wai_bu_xin_hao) wai_bu_xin_hao.removeEventListener('abort', xiang_ying_wai_bu)
    },
  }
}

export const requestFromSandbox = async (
  qing_qiu_di_zhi: string,
  qing_qiu_xuan_xiang: Record<string, unknown> = {},
  wai_bu_xin_hao?: AbortSignal,
): Promise<{ statusCode: number; statusMessage: string; headers: Record<string, string>; body: unknown }> => {
  if (wai_bu_xin_hao?.aborted) {
    const cuo_wu = new Error('请求已取消')
    cuo_wu.name = 'AbortError'
    throw cuo_wu
  }
  if (shi_fou_bei_lan_jie_di_zhi(qing_qiu_di_zhi)) throw new Error('请求地址被安全策略拒绝')
  const qing_qiu_fang_fa = String(qing_qiu_xuan_xiang.method ?? 'GET').toUpperCase()
  const qing_qiu_tou = gui_fan_hua_qing_qiu_tou(qing_qiu_xuan_xiang.headers)
  let qing_qiu_ti: string | Uint8Array | undefined
  const yi_you_nei_rong_lei_xing = Object.keys(qing_qiu_tou).some(tou_jian => tou_jian.toLowerCase() === 'content-type')
  if (qing_qiu_xuan_xiang.body != null) {
    if (typeof qing_qiu_xuan_xiang.body === 'string' || qing_qiu_xuan_xiang.body instanceof Uint8Array) {
      qing_qiu_ti = qing_qiu_xuan_xiang.body as string | Uint8Array
    } else {
      qing_qiu_ti = JSON.stringify(qing_qiu_xuan_xiang.body)
      if (!yi_you_nei_rong_lei_xing) qing_qiu_tou['content-type'] = 'application/json'
    }
  } else if (qing_qiu_xuan_xiang.form != null) {
    qing_qiu_ti = new URLSearchParams(gui_fan_hua_biao_dan_zi_duan(qing_qiu_xuan_xiang.form)).toString()
    if (!yi_you_nei_rong_lei_xing) qing_qiu_tou['content-type'] = 'application/x-www-form-urlencoded'
  } else if (qing_qiu_xuan_xiang.formData != null) {
    qing_qiu_ti = JSON.stringify(qing_qiu_xuan_xiang.formData)
    if (!yi_you_nei_rong_lei_xing) qing_qiu_tou['content-type'] = 'application/json'
  }
  if (!Object.keys(qing_qiu_tou).some(tou_jian => tou_jian.toLowerCase() === 'user-agent')) {
    qing_qiu_tou['user-agent'] =
      'Mozilla/5.0 (Windows NT 10.0; WOW64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/86.0.4240.198 Safari/537.36'
  }
  const chao_shi_hao_miao = Math.min(Math.max(Number(qing_qiu_xuan_xiang.timeout) || 12000, 1), 15000)
  const yun_xu_zui_da_tiao_shu =
    qing_qiu_xuan_xiang.follow_max === undefined
      ? 5
      : Math.min(Math.max(Math.trunc(Number(qing_qiu_xuan_xiang.follow_max) || 0), 0), 5)
  const jie_zhi_shi_ke = Date.now() + chao_shi_hao_miao
  let dang_qian_di_zhi = qing_qiu_di_zhi
  let dang_qian_fang_fa = qing_qiu_fang_fa
  let dang_qian_qing_qiu_tou = { ...qing_qiu_tou }
  let dang_qian_qing_qiu_ti = qing_qiu_ti
  let yuan_shi_xiang_ying: Response | null = null

  let zui_zhong_qing_li_xin_hao: (() => void) | null = null
  for (let yi_tiao_ci_shu = 0; yi_tiao_ci_shu <= yun_xu_zui_da_tiao_shu; yi_tiao_ci_shu += 1) {
    if (wai_bu_xin_hao?.aborted) {
      const cuo_wu = new Error('请求已取消')
      cuo_wu.name = 'AbortError'
      throw cuo_wu
    }
    if (shi_fou_bei_lan_jie_di_zhi(dang_qian_di_zhi)) throw new Error('请求地址被安全策略拒绝')
    const sheng_yu_chao_shi = Math.max(1, jie_zhi_shi_ke - Date.now())
    const { signal: ben_ci_xin_hao, cleanup: qing_li_xin_hao } = he_bing_zhong_zhi_xin_hao(sheng_yu_chao_shi, wai_bu_xin_hao)
    let ben_ci_xiang_ying: Response
    try {
      ben_ci_xiang_ying = await fetch(dang_qian_di_zhi, {
        method: dang_qian_fang_fa,
        headers: dang_qian_qing_qiu_tou,
        body: dang_qian_fang_fa === 'GET' || dang_qian_fang_fa === 'HEAD' ? undefined : (dang_qian_qing_qiu_ti as any),
        redirect: 'manual',
        signal: ben_ci_xin_hao,
      })
    } catch (cuo_wu) {
      qing_li_xin_hao()
      throw cuo_wu
    }
    const chong_ding_xiang_di_zhi = ben_ci_xiang_ying.headers.get('location')
    const shi_chong_ding_xiang =
      ben_ci_xiang_ying.status >= 300 &&
      ben_ci_xiang_ying.status < 400 &&
      Boolean(chong_ding_xiang_di_zhi)
    if (!shi_chong_ding_xiang || yun_xu_zui_da_tiao_shu === 0) {
      yuan_shi_xiang_ying = ben_ci_xiang_ying
      zui_zhong_qing_li_xin_hao = qing_li_xin_hao
      break
    }
    qing_li_xin_hao()
    void ben_ci_xiang_ying.body?.cancel().catch(() => undefined)
    if (yi_tiao_ci_shu >= yun_xu_zui_da_tiao_shu) {
      throw new Error('请求重定向次数超过安全限制')
    }
    let xia_yi_di_zhi: URL
    let dang_qian_jie_xi_di_zhi: URL
    try {
      dang_qian_jie_xi_di_zhi = new URL(dang_qian_di_zhi)
      xia_yi_di_zhi = new URL(chong_ding_xiang_di_zhi!, dang_qian_jie_xi_di_zhi)
    } catch {
      throw new Error('重定向地址无效')
    }
    if (shi_fou_bei_lan_jie_di_zhi(xia_yi_di_zhi.toString())) {
      throw new Error('重定向地址被安全策略拒绝')
    }
    if (xia_yi_di_zhi.origin !== dang_qian_jie_xi_di_zhi.origin) {
      const guo_lv_tou: Record<string, string> = {}
      for (const [tou_jian, tou_zhi] of Object.entries(dang_qian_qing_qiu_tou)) {
        if (tou_jian === 'authorization' || tou_jian === 'cookie' || tou_jian === 'proxy-authorization') continue
        guo_lv_tou[tou_jian] = tou_zhi
      }
      dang_qian_qing_qiu_tou = guo_lv_tou
    }
    if (
      ben_ci_xiang_ying.status === 303 ||
      ((ben_ci_xiang_ying.status === 301 || ben_ci_xiang_ying.status === 302) && dang_qian_fang_fa === 'POST')
    ) {
      dang_qian_fang_fa = 'GET'
      dang_qian_qing_qiu_ti = undefined
      delete dang_qian_qing_qiu_tou['content-type']
      delete dang_qian_qing_qiu_tou['content-length']
    }
    dang_qian_di_zhi = xia_yi_di_zhi.toString()
  }

  if (!yuan_shi_xiang_ying) {
    zui_zhong_qing_li_xin_hao?.()
    throw new Error('请求未获得有效响应')
  }
  let yuan_shi_nei_rong: string | Buffer
  try {
    yuan_shi_nei_rong =
      qing_qiu_xuan_xiang.binary === true
        ? Buffer.from(await yuan_shi_xiang_ying.arrayBuffer())
        : await yuan_shi_xiang_ying.text()
  } finally {
    zui_zhong_qing_li_xin_hao?.()
  }
  let jie_xi_hou_nei_rong: unknown = yuan_shi_nei_rong
  if (typeof yuan_shi_nei_rong === 'string') {
    try {
      jie_xi_hou_nei_rong = JSON.parse(yuan_shi_nei_rong)
    } catch {
      jie_xi_hou_nei_rong = yuan_shi_nei_rong
    }
  }
  return {
    statusCode: yuan_shi_xiang_ying.status,
    statusMessage: yuan_shi_xiang_ying.statusText,
    headers: Object.fromEntries(yuan_shi_xiang_ying.headers.entries()),
    body: jie_xi_hou_nei_rong,
  }
}

const sha_xiang_aes_jia_mi = (
  shu_ru_shu_ju: unknown,
  jia_mi_mo_shi: string,
  mi_yao_shu_ju: unknown,
  chu_shi_xiang_liang?: unknown,
): Uint8Array => {
  const zhuan_wei_huan_chong = (yuan_zhi: unknown): Buffer =>
    typeof yuan_zhi === 'string' ? Buffer.from(yuan_zhi) : Buffer.from(yuan_zhi as ArrayLike<number>)
  const mi_yao_huan_chong = zhuan_wei_huan_chong(mi_yao_shu_ju).subarray(0, 16)
  const jia_mi_qi = createCipheriv(
    jia_mi_mo_shi.includes('ecb') ? 'aes-128-ecb' : 'aes-128-cbc',
    mi_yao_huan_chong,
    jia_mi_mo_shi.includes('ecb') ? null : zhuan_wei_huan_chong(chu_shi_xiang_liang ?? '').subarray(0, 16),
  )
  return new Uint8Array(Buffer.concat([jia_mi_qi.update(zhuan_wei_huan_chong(shu_ru_shu_ju)), jia_mi_qi.final()]))
}

const sha_xiang_rsa_jia_mi = (shu_ru_shu_ju: unknown, gong_yao_wen_ben: string): Uint8Array =>
  new Uint8Array(publicEncrypt(gong_yao_wen_ben as any, Buffer.from(shu_ru_shu_ju as ArrayLike<number>)))

const sha_xiang_huan_chong_gong_ju = {
  from(shu_ru_shu_ju: unknown, bian_ma_fang_shi?: BufferEncoding): Uint8Array {
    if (typeof shu_ru_shu_ju === 'string') {
      return new Uint8Array(Buffer.from(shu_ru_shu_ju, bian_ma_fang_shi === 'binary' ? 'latin1' : bian_ma_fang_shi))
    }
    if (Array.isArray(shu_ru_shu_ju) || ArrayBuffer.isView(shu_ru_shu_ju)) {
      return new Uint8Array(shu_ru_shu_ju as ArrayLike<number>)
    }
    throw new TypeError('不支持的 buffer 输入')
  },
  bufToString(shu_ru_shu_ju: unknown, bian_ma_fang_shi = 'utf8'): string | Uint8Array {
    const huan_chong_dui_xiang = Buffer.from(shu_ru_shu_ju as ArrayLike<number>)
    if (bian_ma_fang_shi === 'binary') return new Uint8Array(huan_chong_dui_xiang)
    return huan_chong_dui_xiang.toString(bian_ma_fang_shi === 'utf-8' ? 'utf8' : (bian_ma_fang_shi as BufferEncoding))
  },
}

const chuang_jian_sha_xiang_yun_xing_shi = (yin_yuan_ji_lu: UserApiRecord): sha_xiang_yun_xing_zhuang_tai => {
  let chu_shi_hua_wan_cheng!: () => void
  let chu_shi_hua_shi_bai!: (cuo_wu: Error) => void
  const chu_shi_hua_cheng_nuo = new Promise<void>((wan_cheng_hui_diao, shi_bai_hui_diao) => {
    chu_shi_hua_wan_cheng = wan_cheng_hui_diao
    chu_shi_hua_shi_bai = shi_bai_hui_diao
  })
  void chu_shi_hua_cheng_nuo.catch(() => undefined)
  const yun_xing_shi: sha_xiang_yun_xing_zhuang_tai = {
    yin_yuan_ji_lu,
    sha_xiang_shang_xia_wen: undefined as unknown as vm.Context,
    qing_qiu_chu_li_qi: null,
    ping_tai_neng_li_ying_she: {},
    yun_xing_zhuang_tai: 'initing',
    zhuang_tai_xiao_xi: '',
    chu_shi_hua_cheng_nuo,
    chu_shi_hua_wan_cheng,
    chu_shi_hua_shi_bai,
    yi_chu_shi_hua: false,
  }

  // 注入给第三方 LX 音源脚本的全局协议契约（键名与结构必须 100% 保持兼容）
  const lx_xie_yi_dui_xiang = {
    EVENT_NAMES: { request: 'request', inited: 'inited', updateAlert: 'updateAlert' },
    version: '2.0.0',
    env: 'desktop',
    currentScriptInfo: {
      name: yin_yuan_ji_lu.name,
      description: yin_yuan_ji_lu.description ?? '',
      version: yin_yuan_ji_lu.version ?? '',
      author: yin_yuan_ji_lu.author ?? '',
      homepage: yin_yuan_ji_lu.homepage ?? '',
      rawScript: yin_yuan_ji_lu.script ?? '',
    },
    on: async (shi_jian_ming: string, chu_li_han_shu: (qing_qiu_zai_he: unknown) => unknown) => {
      if (shi_jian_ming !== 'request' || typeof chu_li_han_shu !== 'function') throw new Error('不支持的事件')
      yun_xing_shi.qing_qiu_chu_li_qi = chu_li_han_shu
    },
    send: async (shi_jian_ming: string, shi_jian_shu_ju: unknown) => {
      if (shi_jian_ming !== 'inited') return
      if (yun_xing_shi.yi_chu_shi_hua) throw new Error('脚本已初始化')
      const sheng_ming_yuan_ying_she =
        (shi_jian_shu_ju as { sources?: Record<string, { type?: string; actions?: unknown; qualitys?: unknown }> })
          ?.sources ?? {}
      yun_xing_shi.ping_tai_neng_li_ying_she = {}
      for (const ping_tai_yuan of zhi_chi_ping_tai_lie_biao) {
        const ping_tai_pei_zhi = sheng_ming_yuan_ying_she[ping_tai_yuan]
        if (!ping_tai_pei_zhi || ping_tai_pei_zhi.type !== 'music') continue
        const zhi_chi_dong_zuo = Array.isArray(ping_tai_pei_zhi.actions)
          ? Array.from(ping_tai_pei_zhi.actions, String).filter(
              dong_zuo_ming => dong_zuo_ming === 'musicUrl' || dong_zuo_ming === 'lyric' || dong_zuo_ming === 'pic',
            )
          : []
        const zhi_chi_yin_zhi = Array.isArray(ping_tai_pei_zhi.qualitys)
          ? Array.from(ping_tai_pei_zhi.qualitys, String).filter(yin_zhi_ming =>
              (zhi_chi_yin_zhi_lie_biao as readonly string[]).includes(yin_zhi_ming),
            )
          : []
        yun_xing_shi.ping_tai_neng_li_ying_she[ping_tai_yuan] = {
          type: 'music',
          actions: zhi_chi_dong_zuo,
          qualitys: zhi_chi_yin_zhi,
        }
      }
      yun_xing_shi.yi_chu_shi_hua = true
      yun_xing_shi.yun_xing_zhuang_tai = 'ready'
      yun_xing_shi.zhuang_tai_xiao_xi = ''
      yun_xing_shi.chu_shi_hua_wan_cheng()
    },
    request: (
      qing_qiu_di_zhi: string,
      xuan_xiang_huo_hui_diao:
        | Record<string, unknown>
        | ((cuo_wu: Error | null, xiang_ying: unknown, xiang_ying_ti: unknown) => void),
      hui_diao_han_shu?: (cuo_wu: Error | null, xiang_ying: unknown, xiang_ying_ti: unknown) => void,
    ) => {
      const zui_zhong_hui_diao = typeof xuan_xiang_huo_hui_diao === 'function' ? xuan_xiang_huo_hui_diao : hui_diao_han_shu
      const qing_qiu_can_shu =
        typeof xuan_xiang_huo_hui_diao === 'function' ? {} : (xuan_xiang_huo_hui_diao ?? {})
      if (!zui_zhong_hui_diao) throw new Error('request callback required')
      let yi_qu_xiao = false
      const ben_di_kong_zhi_qi = new AbortController()
      const shang_you_xin_hao = sha_xiang_qing_qiu_xin_hao_cun_chu.getStore()
      const xiang_ying_shang_you = (): void => {
        yi_qu_xiao = true
        if (!ben_di_kong_zhi_qi.signal.aborted) {
          ben_di_kong_zhi_qi.abort(shang_you_xin_hao?.reason ?? Object.assign(new Error('请求已取消'), { name: 'AbortError' }))
        }
      }
      if (shang_you_xin_hao) {
        if (shang_you_xin_hao.aborted) xiang_ying_shang_you()
        else shang_you_xin_hao.addEventListener('abort', xiang_ying_shang_you, { once: true })
      }
      void requestFromSandbox(String(qing_qiu_di_zhi), qing_qiu_can_shu, ben_di_kong_zhi_qi.signal)
        .then(xiang_ying_jie_guo => {
          if (!yi_qu_xiao) zui_zhong_hui_diao(null, xiang_ying_jie_guo, xiang_ying_jie_guo.body)
        })
        .catch(cuo_wu => {
          if (!yi_qu_xiao) {
            zui_zhong_hui_diao(cuo_wu instanceof Error ? cuo_wu : new Error(String(cuo_wu)), null, null)
          }
        })
        .finally(() => {
          if (shang_you_xin_hao) shang_you_xin_hao.removeEventListener('abort', xiang_ying_shang_you)
        })
      return () => {
        yi_qu_xiao = true
        if (!ben_di_kong_zhi_qi.signal.aborted) {
          ben_di_kong_zhi_qi.abort(Object.assign(new Error('请求已取消'), { name: 'AbortError' }))
        }
      }
    },
    utils: {
      crypto: {
        aesEncrypt: sha_xiang_aes_jia_mi,
        rsaEncrypt: sha_xiang_rsa_jia_mi,
        randomBytes: (zi_jie_chang_du: number) =>
          new Uint8Array(randomBytes(Math.max(0, Math.min(1024 * 1024, zi_jie_chang_du)))),
        md5: (yuan_shi_wen_ben: string) => createHash('md5').update(yuan_shi_wen_ben).digest('hex'),
      },
      buffer: sha_xiang_huan_chong_gong_ju,
      zlib: {
        inflate: (ya_suo_zi_jie: Uint8Array) => yi_bu_jie_ya_inflate(Buffer.from(ya_suo_zi_jie)),
        deflate: (yuan_shi_zi_jie: Uint8Array) => yi_bu_ya_suo_deflate(Buffer.from(yuan_shi_zi_jie)),
      },
    },
  }

  const sha_xiang_kong_zhi_tai = {
    log: (...ri_zhi_can_shu: unknown[]) => console.log('[user-api]', ...ri_zhi_can_shu),
    info: (...ri_zhi_can_shu: unknown[]) => console.info('[user-api]', ...ri_zhi_can_shu),
    debug: (...ri_zhi_can_shu: unknown[]) => console.debug('[user-api]', ...ri_zhi_can_shu),
    warn: (...ri_zhi_can_shu: unknown[]) => console.warn('[user-api]', ...ri_zhi_can_shu),
    error: (...ri_zhi_can_shu: unknown[]) => console.error('[user-api]', ...ri_zhi_can_shu),
    group: (...ri_zhi_can_shu: unknown[]) => console.group('[user-api]', ...ri_zhi_can_shu),
    groupCollapsed: (...ri_zhi_can_shu: unknown[]) => console.groupCollapsed('[user-api]', ...ri_zhi_can_shu),
    groupEnd: () => console.groupEnd(),
  }

  const sha_xiang_quan_ju_dui_xiang = {
    lx: lx_xie_yi_dui_xiang,
    globalThis: undefined,
    console: sha_xiang_kong_zhi_tai,
    // 脱离单次 requestMusicUrl 的 ALS 取消信号，避免脚本内部延迟续签/后台任务被误中止
    setTimeout: (hui_diao: (...can_shu: unknown[]) => void, yan_chi?: number, ...can_shu: unknown[]) =>
      setTimeout(() => sha_xiang_qing_qiu_xin_hao_cun_chu.exit(() => hui_diao(...can_shu)), yan_chi),
    clearTimeout,
    Buffer,
    URL,
    URLSearchParams,
    TextEncoder,
    TextDecoder,
    Uint8Array,
    Uint16Array,
    Uint32Array,
    Int8Array,
    Int16Array,
    Int32Array,
    Float32Array,
    Float64Array,
    DataView,
    ArrayBuffer,
    crypto: {
      getRandomValues: (sui_ji_shu_zu: Uint8Array) => {
        randomBytes(sui_ji_shu_zu.length).copy(
          Buffer.from(sui_ji_shu_zu.buffer, sui_ji_shu_zu.byteOffset, sui_ji_shu_zu.byteLength),
        )
        return sui_ji_shu_zu
      },
    },
  }
  yun_xing_shi.sha_xiang_shang_xia_wen = vm.createContext(sha_xiang_quan_ju_dui_xiang)
  ;(yun_xing_shi.sha_xiang_shang_xia_wen as unknown as Record<string, unknown>).globalThis =
    yun_xing_shi.sha_xiang_shang_xia_wen
  return yun_xing_shi
}

export class UserApiManager {
  private readonly yun_xing_shi_ying_she = new Map<string, sha_xiang_yun_xing_zhuang_tai>()

  getRuntimeList(zi_ding_yi_yin_yuan_lie_biao: UserApiRecord[], nei_zhi_kong_zhi: string[] | boolean = true): UserApiRecord[] {
    const jin_yong_nei_zhi_biao_shi_ji_he = Array.isArray(nei_zhi_kong_zhi)
      ? new Set(nei_zhi_kong_zhi)
      : new Set(nei_zhi_kong_zhi === false ? nei_zhi_yin_yuan_biao_shi_lie_biao : [])
    const nei_zhi_yin_yuan_lie_biao = nei_zhi_yong_hu_jie_kou_zu.map(yin_yuan_ji_lu => ({
      ...yin_yuan_ji_lu,
      enabled: !jin_yong_nei_zhi_biao_shi_ji_he.has(yin_yuan_ji_lu.id),
      builtin: true,
    }))
    const guo_lv_hou_zi_ding_yi = zi_ding_yi_yin_yuan_lie_biao.filter(
      yin_yuan_xiang => !isBuiltinUserApiId(yin_yuan_xiang.id) && yin_yuan_xiang.builtin !== true,
    )
    return [...nei_zhi_yin_yuan_lie_biao, ...guo_lv_hou_zi_ding_yi].map(yin_yuan_ji_lu => {
      const yun_xing_shi = this.yun_xing_shi_ying_she.get(yin_yuan_ji_lu.id)
      return {
        ...yin_yuan_ji_lu,
        runtime: yun_xing_shi
          ? {
              id: yin_yuan_ji_lu.id,
              status: yun_xing_shi.yun_xing_zhuang_tai,
              message: yun_xing_shi.zhuang_tai_xiao_xi,
              sources: yun_xing_shi.ping_tai_neng_li_ying_she,
            }
          : { id: yin_yuan_ji_lu.id, status: 'idle', message: '', sources: {} },
      }
    })
  }

  async ensureLoaded(yin_yuan_ji_lu: UserApiRecord): Promise<UserApiRecord> {
    const yi_you_yun_xing_shi = this.yun_xing_shi_ying_she.get(yin_yuan_ji_lu.id)
    if (yi_you_yun_xing_shi) {
      await this.deng_dai_chu_shi_hua(yi_you_yun_xing_shi)
      return this. zu_zhuang_yun_xing_shi_ji_lu(yi_you_yun_xing_shi)
    }
    if (!yin_yuan_ji_lu.script) throw new Error('音源脚本为空')
    const xin_yun_xing_shi = chuang_jian_sha_xiang_yun_xing_shi(yin_yuan_ji_lu)
    this.yun_xing_shi_ying_she.set(yin_yuan_ji_lu.id, xin_yun_xing_shi)
    try {
      new vm.Script(`"use strict";\n${yin_yuan_ji_lu.script}`, { filename: `user-api-${yin_yuan_ji_lu.id}.js` }).runInContext(
        xin_yun_xing_shi.sha_xiang_shang_xia_wen,
        { timeout: 3000 },
      )
      await this.deng_dai_chu_shi_hua(xin_yun_xing_shi)
      return this.zu_zhuang_yun_xing_shi_ji_lu(xin_yun_xing_shi)
    } catch (cuo_wu) {
      xin_yun_xing_shi.yun_xing_zhuang_tai = 'error'
      xin_yun_xing_shi.zhuang_tai_xiao_xi = cuo_wu instanceof Error ? cuo_wu.message : String(cuo_wu)
      xin_yun_xing_shi.chu_shi_hua_shi_bai(cuo_wu instanceof Error ? cuo_wu : new Error(xin_yun_xing_shi.zhuang_tai_xiao_xi))
      throw new Error(xin_yun_xing_shi.zhuang_tai_xiao_xi)
    }
  }

  unload(yin_yuan_biao_shi_2: string): void {
    this.yun_xing_shi_ying_she.delete(yin_yuan_biao_shi_2)
  }

  async requestMusicUrl(
    yin_yuan_biao_shi: string,
    ping_tai_yuan: string,
    ge_qu_xin_xi: Track,
    yin_zhi: string,
    chao_shi_huo_xuan_xiang: number | { timeoutMs?: number; signal?: AbortSignal } = 10000,
  ): Promise<string> {
    const chao_shi_hao_miao = typeof chao_shi_huo_xuan_xiang === 'number'
      ? chao_shi_huo_xuan_xiang
      : (chao_shi_huo_xuan_xiang?.timeoutMs ?? 10000)
    const wai_bu_xin_hao = typeof chao_shi_huo_xuan_xiang === 'object' ? chao_shi_huo_xuan_xiang?.signal : undefined
    if (wai_bu_xin_hao?.aborted) {
      const cuo_wu = new Error('音源请求已取消')
      cuo_wu.name = 'AbortError'
      throw cuo_wu
    }
    const yin_yuan_ji_lu =
      this.yun_xing_shi_ying_she.get(yin_yuan_biao_shi)?.yin_yuan_ji_lu ??
      nei_zhi_yong_hu_jie_kou_zu.find(nei_zhi_xiang => nei_zhi_xiang.id === yin_yuan_biao_shi)
    if (!yin_yuan_ji_lu) throw new Error('音源不存在')
    await this.ensureLoaded(yin_yuan_ji_lu)
    if (wai_bu_xin_hao?.aborted) {
      const cuo_wu = new Error('音源请求已取消')
      cuo_wu.name = 'AbortError'
      throw cuo_wu
    }
    const yun_xing_shi = this.yun_xing_shi_ying_she.get(yin_yuan_biao_shi)
    if (!yun_xing_shi || yun_xing_shi.yun_xing_zhuang_tai !== 'ready') throw new Error('音源尚未就绪')
    const ping_tai_neng_li = yun_xing_shi.ping_tai_neng_li_ying_she[ping_tai_yuan]
    if (!ping_tai_neng_li?.actions.includes('musicUrl')) throw new Error(`音源不支持 ${ping_tai_yuan} 播放地址`)
    if (ping_tai_neng_li.qualitys.length > 0 && !ping_tai_neng_li.qualitys.includes(yin_zhi)) {
      throw new Error(`音源不支持 ${yin_zhi}`)
    }
    if (!yun_xing_shi.qing_qiu_chu_li_qi) throw new Error('音源未注册 request 处理器')

    const ge_qu_mid = ge_qu_xin_xi.songmid ?? ge_qu_xin_xi.meta?.songId ?? ge_qu_xin_xi.id
    const lx_ge_qu_zi_liao: Record<string, unknown> = {
      name: ge_qu_xin_xi.name,
      singer: ge_qu_xin_xi.singer,
      source: ge_qu_xin_xi.source,
      songmid: ge_qu_mid,
      interval: ge_qu_xin_xi.interval ?? '',
      albumName: ge_qu_xin_xi.albumName ?? ge_qu_xin_xi.meta?.albumName ?? '',
      albumId: ge_qu_xin_xi.albumId ?? ge_qu_xin_xi.meta?.albumId ?? '',
      img: ge_qu_xin_xi.img ?? ge_qu_xin_xi.meta?.picUrl ?? '',
      types: ge_qu_xin_xi.types ?? ge_qu_xin_xi.meta?.qualitys ?? [],
      _types: ge_qu_xin_xi._types ?? ge_qu_xin_xi.meta?._qualitys ?? {},
      typeUrl: {},
    }
    const wen_jian_ha_xi = ge_qu_xin_xi.hash ?? ge_qu_xin_xi.meta?.hash
    if (wen_jian_ha_xi) lx_ge_qu_zi_liao.hash = wen_jian_ha_xi
    const mei_ti_mid = ge_qu_xin_xi.strMediaMid ?? ge_qu_xin_xi.meta?.strMediaMid
    if (mei_ti_mid) lx_ge_qu_zi_liao.strMediaMid = mei_ti_mid
    const zhuan_ji_mid = ge_qu_xin_xi.albumMid ?? ge_qu_xin_xi.meta?.albumMid
    if (zhuan_ji_mid) lx_ge_qu_zi_liao.albumMid = zhuan_ji_mid
    const ping_tai_ge_qu_biao_shi = ge_qu_xin_xi.songId ?? ge_qu_xin_xi.meta?.id
    if (ping_tai_ge_qu_biao_shi != null && ping_tai_ge_qu_biao_shi !== '') lx_ge_qu_zi_liao.songId = ping_tai_ge_qu_biao_shi
    const ban_quan_biao_shi = ge_qu_xin_xi.copyrightId ?? ge_qu_xin_xi.meta?.copyrightId
    if (ban_quan_biao_shi) lx_ge_qu_zi_liao.copyrightId = ban_quan_biao_shi

    const qing_qiu_xin_xi = {
      type: yin_zhi,
      musicInfo: lx_ge_qu_zi_liao,
    }
    const xian_zhi_chao_shi = Math.min(Math.max(Number(chao_shi_hao_miao) || 10000, 1), 15000)
    const ben_ci_kong_zhi_qi = new AbortController()
    let chao_shi_ding_shi_qi: ReturnType<typeof setTimeout> | undefined
    const xiang_ying_wai_bu = (): void => {
      if (!ben_ci_kong_zhi_qi.signal.aborted) {
        const cuo_wu = new Error('音源请求已取消')
        cuo_wu.name = 'AbortError'
        ben_ci_kong_zhi_qi.abort(cuo_wu)
      }
    }
    if (wai_bu_xin_hao) {
      if (wai_bu_xin_hao.aborted) xiang_ying_wai_bu()
      else wai_bu_xin_hao.addEventListener('abort', xiang_ying_wai_bu, { once: true })
    }
    let chu_li_jie_guo: unknown
    let yi_zheng_chang_wan_cheng = false
    try {
      chu_li_jie_guo = await new Promise<unknown>((wan_cheng_hui_diao, shi_bai_hui_diao) => {
        const yi_qu_xiao_hui_diao = (): void => {
          const yuan_yin = ben_ci_kong_zhi_qi.signal.reason
          if (yuan_yin instanceof Error) shi_bai_hui_diao(yuan_yin)
          else {
            const cuo_wu = new Error('音源请求已取消')
            cuo_wu.name = 'AbortError'
            shi_bai_hui_diao(cuo_wu)
          }
        }
        if (ben_ci_kong_zhi_qi.signal.aborted) {
          yi_qu_xiao_hui_diao()
          return
        }
        ben_ci_kong_zhi_qi.signal.addEventListener('abort', yi_qu_xiao_hui_diao, { once: true })
        chao_shi_ding_shi_qi = setTimeout(() => {
          if (!ben_ci_kong_zhi_qi.signal.aborted) {
            ben_ci_kong_zhi_qi.abort(new Error('音源请求超时'))
          }
        }, xian_zhi_chao_shi)
        const ren_wu = sha_xiang_qing_qiu_xin_hao_cun_chu.run(ben_ci_kong_zhi_qi.signal, () =>
          Promise.resolve(yun_xing_shi.qing_qiu_chu_li_qi!({ source: ping_tai_yuan, action: 'musicUrl', info: qing_qiu_xin_xi })),
        )
        ren_wu.then(
          jie_guo => {
            yi_zheng_chang_wan_cheng = true
            ben_ci_kong_zhi_qi.signal.removeEventListener('abort', yi_qu_xiao_hui_diao)
            wan_cheng_hui_diao(jie_guo)
          },
          cuo_wu => {
            ben_ci_kong_zhi_qi.signal.removeEventListener('abort', yi_qu_xiao_hui_diao)
            shi_bai_hui_diao(cuo_wu)
          },
        )
      })
    } finally {
      if (chao_shi_ding_shi_qi) clearTimeout(chao_shi_ding_shi_qi)
      if (wai_bu_xin_hao) wai_bu_xin_hao.removeEventListener('abort', xiang_ying_wai_bu)
      if (!yi_zheng_chang_wan_cheng && !ben_ci_kong_zhi_qi.signal.aborted) ben_ci_kong_zhi_qi.abort()
    }
    const bo_fang_di_zhi = typeof chu_li_jie_guo === 'string' ? chu_li_jie_guo : (chu_li_jie_guo as { url?: unknown })?.url
    if (typeof bo_fang_di_zhi !== 'string' || !/^https?:\/\/[^\s]+$/i.test(bo_fang_di_zhi)) {
      throw new Error('音源返回了无效播放地址')
    }
    return bo_fang_di_zhi
  }

  async testApi(yin_yuan_ji_lu: UserApiRecord): Promise<{ ok: boolean; message: string; source?: string; url?: string }> {
    const yi_jia_zai_ji_lu = await this.ensureLoaded(yin_yuan_ji_lu)
    const ce_shi_yong_li_lie_biao: Array<{ ping_tai_yuan: string; ce_shi_ge_qu: Track }> = [
      {
        ping_tai_yuan: 'tx',
        ce_shi_ge_qu: { id: '0039MnYb0qxYhV', songmid: '0039MnYb0qxYhV', strMediaMid: '0039MnYb0qxYhV', source: 'tx', name: '晴天', singer: '周杰伦' },
      },
      {
        ping_tai_yuan: 'wy',
        ce_shi_ge_qu: { id: '186016', songmid: 186016, songId: 186016, source: 'wy', name: '晴天', singer: '周杰伦' },
      },
      {
        ping_tai_yuan: 'kw',
        ce_shi_ge_qu: { id: '228908', songmid: '228908', source: 'kw', name: '晴天', singer: '周杰伦' },
      },
      {
        ping_tai_yuan: 'kg',
        ce_shi_ge_qu: { id: '20505418', songmid: '20505418', hash: 'B3A52A7A958BF0AED0EBFBA2E9A818B7', source: 'kg', name: '晴天', singer: '周杰伦' },
      },
      {
        ping_tai_yuan: 'mg',
        ce_shi_ge_qu: { id: '3790007', songmid: '3790007', copyrightId: '60054701923', source: 'mg', name: '晴天', singer: '周杰伦' },
      },
    ]
    for (const ce_shi_yong_li of ce_shi_yong_li_lie_biao) {
      if (!yi_jia_zai_ji_lu.runtime?.sources?.[ce_shi_yong_li.ping_tai_yuan]?.actions.includes('musicUrl')) continue
      const ke_yong_yin_zhi_lie_biao = yi_jia_zai_ji_lu.runtime.sources[ce_shi_yong_li.ping_tai_yuan].qualitys
      for (const hou_xuan_yin_zhi of ke_yong_yin_zhi_lie_biao.length ? ke_yong_yin_zhi_lie_biao : ['320k']) {
        try {
          const bo_fang_di_zhi = await this.requestMusicUrl(
            yin_yuan_ji_lu.id,
            ce_shi_yong_li.ping_tai_yuan,
            ce_shi_yong_li.ce_shi_ge_qu,
            hou_xuan_yin_zhi,
          )
          try {
            const lai_yuan_referer =
              ce_shi_yong_li.ping_tai_yuan === 'tx'
                ? 'https://y.qq.com/'
                : ce_shi_yong_li.ping_tai_yuan === 'wy'
                  ? 'https://music.163.com/'
                  : ce_shi_yong_li.ping_tai_yuan === 'kw'
                    ? 'https://www.kuwo.cn/'
                    : ce_shi_yong_li.ping_tai_yuan === 'kg'
                      ? 'https://www.kugou.com/'
                      : 'https://music.migu.cn/'
            const tan_ce_xiang_ying = await fetch(bo_fang_di_zhi, {
              method: 'GET',
              headers: { range: 'bytes=0-1', referer: lai_yuan_referer, 'user-agent': 'Mozilla/5.0' },
              redirect: 'follow',
              signal: AbortSignal.timeout(5000),
            })
            const nei_rong_lei_xing = tan_ce_xiang_ying.headers.get('content-type')?.toLowerCase() ?? ''
            void tan_ce_xiang_ying.body?.cancel().catch(() => undefined)
            if (
              tan_ce_xiang_ying.status >= 200 &&
              tan_ce_xiang_ying.status <= 206 &&
              !nei_rong_lei_xing.includes('text/html') &&
              !nei_rong_lei_xing.includes('application/json')
            ) {
              return {
                ok: true,
                message: `音源测试成功（${ce_shi_yong_li.ping_tai_yuan} · ${hou_xuan_yin_zhi}，音频流可达）`,
                source: ce_shi_yong_li.ping_tai_yuan,
                url: bo_fang_di_zhi,
              }
            }
          } catch {
            // 音频流不可达时继续尝试其他平台与音质
          }
        } catch {
          // 依次尝试声明的音质与平台
        }
      }
    }
    return { ok: false, message: '未能从该音源获取测试歌曲播放地址' }
  }

  private async deng_dai_chu_shi_hua(yun_xing_shi: sha_xiang_yun_xing_zhuang_tai): Promise<void> {
    if (yun_xing_shi.yi_chu_shi_hua) return
    await Promise.race([
      yun_xing_shi.chu_shi_hua_cheng_nuo,
      new Promise<never>((_, shi_bai_hui_diao) =>
        setTimeout(() => shi_bai_hui_diao(new Error('音源初始化超时（8 秒）')), 8000),
      ),
    ])
  }

  private zu_zhuang_yun_xing_shi_ji_lu(yun_xing_shi: sha_xiang_yun_xing_zhuang_tai): UserApiRecord {
    return {
      ...yun_xing_shi.yin_yuan_ji_lu,
      runtime: {
        id: yun_xing_shi.yin_yuan_ji_lu.id,
        status: yun_xing_shi.yun_xing_zhuang_tai,
        message: yun_xing_shi.zhuang_tai_xiao_xi,
        sources: yun_xing_shi.ping_tai_neng_li_ying_she,
      },
    }
  }
}

export async function runScript(jiao_ben_nei_rong: string, shi_jian_ming: string, shi_jian_shu_ju: unknown): Promise<unknown> {
  const yin_yuan_guan_li_qi = new UserApiManager()
  const yin_yuan_ji_lu = parseScriptMetadata(jiao_ben_nei_rong)
  await yin_yuan_guan_li_qi.ensureLoaded(yin_yuan_ji_lu)
  if (shi_jian_ming === 'request') {
    return yin_yuan_guan_li_qi.requestMusicUrl(
      yin_yuan_ji_lu.id,
      String((shi_jian_shu_ju as { source?: string })?.source ?? 'tx'),
      shi_jian_shu_ju as Track,
      String((shi_jian_shu_ju as { quality?: string })?.quality ?? '320k'),
    )
  }
  return undefined
}

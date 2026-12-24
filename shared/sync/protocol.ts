import type { SyncDomain } from './types'

// 支持的全部同步数据域列表
export const ALL_SYNC_DOMAINS: readonly SyncDomain[] = [
  'playlists',
  'recentTracks',
  'preferences',
  'userApis',
  'settings',
]

// 规范化同步服务器 URL，仅允许 http/https 并去除末尾斜杠
export function normalizeServerUrl(fu_wu_qi_di_zhi: string): string {
  const qu_kong_ge_di_zhi = fu_wu_qi_di_zhi.trim()
  let jie_xi_di_zhi: URL
  try {
    jie_xi_di_zhi = new URL(qu_kong_ge_di_zhi)
  } catch {
    throw new TypeError('服务器地址必须是有效的 http 或 https URL')
  }
  if (jie_xi_di_zhi.protocol !== 'http:' && jie_xi_di_zhi.protocol !== 'https:') {
    throw new TypeError('服务器地址只支持 http 或 https')
  }
  return qu_kong_ge_di_zhi.replace(/\/+$/, '')
}

// 清洗待同步的设置对象，剔除与设备强绑定的本地文件路径字段
export function sanitizeSettingsForSync(yuan_shi_she_zhi: Record<string, unknown>): Record<string, unknown> {
  const shi_fou_ben_di_lu_jing = (dai_jian_cha_zhi: unknown): boolean =>
    typeof dai_jian_cha_zhi === 'string' && /^(?:file:\/\/|[a-z]:[\\/]|\\\\|\/(?:storage|data|users|private|var|mnt)\/)/i.test(dai_jian_cha_zhi)

  const shen_kao_bei_zhi = (dang_qian_zhi: unknown): unknown => {
    if (Array.isArray(dang_qian_zhi)) return dang_qian_zhi.map(shen_kao_bei_zhi)
    if (dang_qian_zhi != null && typeof dang_qian_zhi === 'object') {
      const kao_bei_jie_guo: Record<string, unknown> = {}
      for (const [zi_duan_ming, zi_xiang_zhi] of Object.entries(dang_qian_zhi)) {
        kao_bei_jie_guo[zi_duan_ming] = shen_kao_bei_zhi(zi_xiang_zhi)
      }
      return kao_bei_jie_guo
    }
    return dang_qian_zhi
  }

  const yi_chu_lu_jing_zi_duan = (dang_qian_zhi: unknown, fu_ji_lu_jing = ''): void => {
    if (dang_qian_zhi == null || typeof dang_qian_zhi !== 'object' || Array.isArray(dang_qian_zhi)) return
    for (const [zi_duan_ming, zi_xiang_zhi] of Object.entries(dang_qian_zhi)) {
      const wan_zheng_lu_jing = `${fu_ji_lu_jing}.${zi_duan_ming}`
      const shi_fou_bi_zhi_fen_zhi = /wallpaper/i.test(wan_zheng_lu_jing)
      const shi_fou_lu_jing_zi_duan = /(?:path|file|uri)$/i.test(zi_duan_ming)
      const shi_fou_zhi_jie_bi_zhi_lu_jing = /(?:^|\.)(?:theme\.wallpaper|player\.lockScreenWallpaper)$/i.test(wan_zheng_lu_jing) && shi_fou_ben_di_lu_jing(zi_xiang_zhi)
      if ((shi_fou_bi_zhi_fen_zhi && shi_fou_lu_jing_zi_duan) || shi_fou_zhi_jie_bi_zhi_lu_jing || (shi_fou_bi_zhi_fen_zhi && shi_fou_ben_di_lu_jing(zi_xiang_zhi))) {
        delete (dang_qian_zhi as Record<string, unknown>)[zi_duan_ming]
      } else {
        yi_chu_lu_jing_zi_duan(zi_xiang_zhi, wan_zheng_lu_jing)
      }
    }
  }

  const qing_xi_hou_she_zhi = shen_kao_bei_zhi(yuan_shi_she_zhi) as Record<string, unknown>
  yi_chu_lu_jing_zi_duan(qing_xi_hou_she_zhi)
  return qing_xi_hou_she_zhi
}

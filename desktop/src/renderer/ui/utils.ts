import type { LyricResult, OnlineMusicSource, Track } from '../../shared/ipcTypes'

export const sources: Array<{ id: OnlineMusicSource; name: string }> = [
  { id: 'kw', name: '酷我' },
  { id: 'kg', name: '酷狗' },
  { id: 'tx', name: 'QQ 音乐' },
  { id: 'wy', name: '网易云' },
  { id: 'mg', name: '咪咕' },
]

export const sourceName = (yin_yuan_bian_shi?: string) =>
  sources.find((yin_yuan_xiang) => yin_yuan_xiang.id === yin_yuan_bian_shi)?.name ?? yin_yuan_bian_shi ?? '未知音源'

export const qualityNames = (yin_zhi_lie_biao?: string[]) =>
  yin_zhi_lie_biao?.length ? yin_zhi_lie_biao.join(' / ') : '未声明音质'

export const cleanError = (cuo_wu_dui_xiang: unknown) => {
  const yuan_shi_xiao_xi = cuo_wu_dui_xiang instanceof Error ? cuo_wu_dui_xiang.message : String(cuo_wu_dui_xiang ?? '未知错误')
  return (
    yuan_shi_xiao_xi
      .replace(/^Error invoking remote method '[^']+':\s*Error:\s*/i, '')
      .replace(/^Error:\s*/i, '')
      .trim() || '操作失败，请稍后重试'
  )
}

export const isAbortPlaybackError = (cuo_wu_dui_xiang: unknown): boolean => {
  const ming_cheng = cuo_wu_dui_xiang && typeof cuo_wu_dui_xiang === 'object' ? String((cuo_wu_dui_xiang as { name?: unknown }).name ?? '') : ''
  const xiao_xi = cleanError(cuo_wu_dui_xiang).toLowerCase()
  return ming_cheng === 'AbortError' || xiao_xi.includes('play() request was interrupted')
}

export const isUnsupportedMediaError = (cuo_wu_dui_xiang: unknown): boolean => {
  const ming_cheng = cuo_wu_dui_xiang && typeof cuo_wu_dui_xiang === 'object' ? String((cuo_wu_dui_xiang as { name?: unknown }).name ?? '') : ''
  const xiao_xi = cleanError(cuo_wu_dui_xiang).toLowerCase()
  return (
    ming_cheng === 'NotSupportedError' ||
    xiao_xi.includes('no supported sources') ||
    xiao_xi.includes('media_err_src_not_supported') ||
    xiao_xi.includes('media_err_decode')
  )
}

export const formatPlaybackError = (cuo_wu_dui_xiang: unknown, shi_ben_di = false): string => {
  if (isUnsupportedMediaError(cuo_wu_dui_xiang)) {
    return shi_ben_di
      ? '本地音频文件损坏、缺失或格式不受支持，无法播放'
      : '音频流已失效或格式不受支持，可尝试重新播放或切换音源'
  }
  return cleanError(cuo_wu_dui_xiang)
}

export const fmt = (zong_miao_shu: number | null | undefined) => {
  const shu_zhi = Number(zong_miao_shu)
  if (!Number.isFinite(shu_zhi) || shu_zhi < 0) return '0:00'
  const fen_zhong = Math.floor(shu_zhi / 60)
  const sheng_yu_miao = Math.floor(shu_zhi % 60)
  return `${fen_zhong}:${String(sheng_yu_miao).padStart(2, '0')}`
}

export interface ParsedLyricLine {
  time: number
  text: string
  translation?: string
}

// 解析 LRC 文本中的时间戳歌词行并按时间升序排列
const jie_xi_ge_ci_hang = (ge_ci_wen_ben?: string) => {
  if (!ge_ci_wen_ben) return [] as Array<{ time: number; text: string }>
  return ge_ci_wen_ben
    .split(/\r?\n/)
    .flatMap((dan_hang_wen_ben) => {
      const pi_pei_lie_biao = [...dan_hang_wen_ben.matchAll(/\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\](.*)/g)]
      return pi_pei_lie_biao.map((pi_pei_xiang) => ({
        time: Number(pi_pei_xiang[1]) * 60 + Number(pi_pei_xiang[2]) + Number(`0.${pi_pei_xiang[3] ?? '0'}`),
        text: pi_pei_xiang[4].trim(),
      }))
    })
    .filter((ge_ci_xiang) => ge_ci_xiang.text.length > 0)
    .sort((qian_xiang, hou_xiang) => qian_xiang.time - hou_xiang.time)
}

export const mergeLyrics = (ge_ci_jie_guo: LyricResult | null | undefined): ParsedLyricLine[] => {
  const zhu_ge_ci_lie_biao = jie_xi_ge_ci_hang(ge_ci_jie_guo?.lyric)
  const yi_wen_lie_biao = jie_xi_ge_ci_hang(ge_ci_jie_guo?.tlyric)
  return zhu_ge_ci_lie_biao.map((zhu_ge_ci_hang) => ({
    ...zhu_ge_ci_hang,
    translation: yi_wen_lie_biao.find((yi_wen_hang) => Math.abs(yi_wen_hang.time - zhu_ge_ci_hang.time) < 0.35)?.text,
  }))
}

export const activeLyricIndex = (ge_ci_hang_lie_biao: ParsedLyricLine[], dang_qian_shi_jian: number) => {
  let ming_zhong_suo_yin = -1
  for (let suo_yin = 0; suo_yin < ge_ci_hang_lie_biao.length; suo_yin += 1) {
    if (ge_ci_hang_lie_biao[suo_yin].time <= dang_qian_shi_jian) ming_zhong_suo_yin = suo_yin
    else break
  }
  return ming_zhong_suo_yin
}

export const trackKey = (qu_mu: Track) => `${qu_mu.source}:${qu_mu.id}`

export const dayKey = () => new Date().toISOString().slice(0, 10)

export interface PrefetchCache {
  has: (huan_cun_jian: string, dang_qian_shi_jian?: number) => boolean
  mark: (huan_cun_jian: string, dang_qian_shi_jian?: number) => void
  delete: (huan_cun_jian: string) => void
  size: (dang_qian_shi_jian?: number) => number
}

// 创建带容量上限与过期自动淘汰的轻量预热键缓存，避免长时间运行内存无限增长
export const createPrefetchCache = (
  zui_da_tiao_mu = 300,
  guo_qi_hao_miao = 12 * 60 * 1000,
  huo_qu_shi_jian: () => number = () => Date.now(),
): PrefetchCache => {
  const huan_cun_ying_she = new Map<string, number>()

  const qing_li_guo_qi_tiao_mu = (dang_qian_shi_jian: number) => {
    for (const [yi_cun_jian, xie_ru_shi_jian] of huan_cun_ying_she.entries()) {
      if (guo_qi_hao_miao <= 0 || dang_qian_shi_jian - xie_ru_shi_jian >= guo_qi_hao_miao) {
        huan_cun_ying_she.delete(yi_cun_jian)
      }
    }
  }

  return {
    has: (huan_cun_jian: string, dang_qian_shi_jian = huo_qu_shi_jian()) => {
      const xie_ru_shi_jian = huan_cun_ying_she.get(huan_cun_jian)
      if (xie_ru_shi_jian === undefined) return false
      if (guo_qi_hao_miao <= 0 || dang_qian_shi_jian - xie_ru_shi_jian >= guo_qi_hao_miao) {
        huan_cun_ying_she.delete(huan_cun_jian)
        return false
      }
      return true
    },
    mark: (huan_cun_jian: string, dang_qian_shi_jian = huo_qu_shi_jian()) => {
      if (zui_da_tiao_mu <= 0 || guo_qi_hao_miao <= 0) {
        huan_cun_ying_she.clear()
        return
      }
      qing_li_guo_qi_tiao_mu(dang_qian_shi_jian)
      if (huan_cun_ying_she.has(huan_cun_jian)) {
        huan_cun_ying_she.delete(huan_cun_jian)
      }
      while (huan_cun_ying_she.size >= zui_da_tiao_mu) {
        const zui_zao_jian = huan_cun_ying_she.keys().next().value
        if (zui_zao_jian === undefined) break
        huan_cun_ying_she.delete(zui_zao_jian)
      }
      huan_cun_ying_she.set(huan_cun_jian, dang_qian_shi_jian)
    },
    delete: (huan_cun_jian: string) => {
      huan_cun_ying_she.delete(huan_cun_jian)
    },
    size: (dang_qian_shi_jian = huo_qu_shi_jian()) => {
      qing_li_guo_qi_tiao_mu(dang_qian_shi_jian)
      return huan_cun_ying_she.size
    },
  }
}

export interface RequestGuard {
  next: () => number
  isLatest: (xu_hao: number) => boolean
  current: () => number
}

// 创建轻量异步请求序号守卫，拦截慢请求返回覆盖最新用户状态
export const createRequestGuard = (): RequestGuard => {
  let dang_qian_xu_hao = 0
  return {
    next: () => {
      dang_qian_xu_hao += 1
      return dang_qian_xu_hao
    },
    isLatest: (xu_hao: number) => xu_hao > 0 && xu_hao === dang_qian_xu_hao,
    current: () => dang_qian_xu_hao,
  }
}

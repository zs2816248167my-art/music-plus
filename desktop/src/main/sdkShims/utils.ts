import he from 'he'

// 将小于 10 的数字补齐前导零
const bu_qi_liang_wei_shu_zi = (shu_zhi: number): string => (shu_zhi < 10 ? `0${shu_zhi}` : String(shu_zhi))

export const formatPlayTime = (miao_shu: number): string => {
  if (!Number.isFinite(miao_shu) || miao_shu <= 0) return '--/--'
  const fen_zhong = Math.trunc(miao_shu / 60)
  const sheng_yu_miao_shu = Math.trunc(miao_shu % 60)
  return fen_zhong === 0 && sheng_yu_miao_shu === 0
    ? '--/--'
    : `${bu_qi_liang_wei_shu_zi(fen_zhong)}:${bu_qi_liang_wei_shu_zi(sheng_yu_miao_shu)}`
}

export const formatPlayTime2 = (miao_shu: number): string => {
  if (!Number.isFinite(miao_shu) || miao_shu <= 0) return '00:00'
  const fen_zhong = Math.trunc(miao_shu / 60)
  const sheng_yu_miao_shu = Math.trunc(miao_shu % 60)
  return `${bu_qi_liang_wei_shu_zi(fen_zhong)}:${bu_qi_liang_wei_shu_zi(sheng_yu_miao_shu)}`
}

export const sizeFormate = (zi_jie_shu: number): string => {
  if (!zi_jie_shu) return '0 B'
  const dan_wei_lie_biao = ['B', 'KiB', 'MiB', 'GiB', 'TiB']
  const dan_wei_zhi_shu = Math.floor(Math.log(zi_jie_shu) / Math.log(1024))
  return `${(zi_jie_shu / Math.pow(1024, dan_wei_zhi_shu)).toFixed(2)} ${dan_wei_lie_biao[dan_wei_zhi_shu]}`
}

export const dateFormat = (shu_ru_ri_qi: number | string | Date, ge_shi_mo_ban = 'Y-M-D h:m:s'): string => {
  if (!shu_ru_ri_qi) return ''
  const ri_qi_dui_xiang = shu_ru_ri_qi instanceof Date
    ? shu_ru_ri_qi
    : new Date(
        typeof shu_ru_ri_qi === 'string' && !shu_ru_ri_qi.includes('T')
          ? shu_ru_ri_qi.split('.')[0].replace(/-/g, '/')
          : shu_ru_ri_qi,
      )
  if (Number.isNaN(ri_qi_dui_xiang.getTime())) return ''
  return ge_shi_mo_ban
    .replace('Y', String(ri_qi_dui_xiang.getFullYear()))
    .replace('M', bu_qi_liang_wei_shu_zi(ri_qi_dui_xiang.getMonth() + 1))
    .replace('D', bu_qi_liang_wei_shu_zi(ri_qi_dui_xiang.getDate()))
    .replace('h', bu_qi_liang_wei_shu_zi(ri_qi_dui_xiang.getHours()))
    .replace('m', bu_qi_liang_wei_shu_zi(ri_qi_dui_xiang.getMinutes()))
    .replace('s', bu_qi_liang_wei_shu_zi(ri_qi_dui_xiang.getSeconds()))
}

export const dateFormat2 = (shi_jian_chuo: number): string => {
  const xiang_cha_miao_shu = Math.trunc((Date.now() - shi_jian_chuo) / 1000)
  if (xiang_cha_miao_shu < 60) return `${xiang_cha_miao_shu}秒前`
  if (xiang_cha_miao_shu < 3600) return `${Math.trunc(xiang_cha_miao_shu / 60)}分钟前`
  if (xiang_cha_miao_shu < 86400) return `${Math.trunc(xiang_cha_miao_shu / 3600)}小时前`
  return dateFormat(shi_jian_chuo)
}

export const formatPlayCount = (bo_fang_ci_shu: number): string => {
  if (!Number.isFinite(bo_fang_ci_shu)) return String(bo_fang_ci_shu ?? '')
  if (bo_fang_ci_shu > 100000000) return `${Math.trunc(bo_fang_ci_shu / 10000000) / 10}亿`
  if (bo_fang_ci_shu > 10000) return `${Math.trunc(bo_fang_ci_shu / 1000) / 10}万`
  return String(bo_fang_ci_shu)
}

export const decodeName = (yuan_shi_ming_cheng: string | null = ''): string => {
  if (!yuan_shi_ming_cheng) return ''
  return he.decode(String(yuan_shi_ming_cheng))
}

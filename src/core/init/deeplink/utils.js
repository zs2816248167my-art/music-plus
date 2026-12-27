import { tipDialog } from '@/utils/tools'

export const errorDialog = xiao_xi => {
  tipDialog({
    message: `${global.i18n.t('deep_link__handle_error_tip', { message: xiao_xi })}`,
    btnText: global.i18n.t('ok'),
  })
}

export const sources = ['kw', 'kg', 'tx', 'wy', 'mg']
export const sourceVerify = lai_yuan_2 => {
  if (!sources.includes(lai_yuan_2)) throw new Error('Source no match')
}

export const qualitys = ['128k', '320k', 'flac', 'flac24bit']
export const qualityFilter = (lai_yuan, lei_xing_zu) => {
  lei_xing_zu = lei_xing_zu.filter(({ type: lei_xing_2 }) => qualitys.includes(lei_xing_2)).map(({ type: lei_xing, size: da_xiao, hash: ha_xi }) => {
    if (da_xiao != null && typeof da_xiao != 'string') throw new Error(lei_xing + ' size type no match')
    if (lai_yuan == 'kg' && typeof ha_xi != 'string') throw new Error(lei_xing + ' hash type no match')
    return ha_xi == null ? { type: lei_xing, size: da_xiao } : { type: lei_xing, size: da_xiao, hash: ha_xi }
  })
  if (!lei_xing_zu.length) throw new Error('quality no match')
  return lei_xing_zu
}

export const dataVerify = (gui_ze_zu, shu_ju) => {
  const xin_shu_ju = {}
  for (const gui_ze of gui_ze_zu) {
    const shu_zhi = shu_ju[gui_ze.key]
    if (gui_ze.required && shu_zhi == null) throw new Error(gui_ze.key + ' missing')
    if (shu_zhi != null) {
      if (gui_ze.types && !gui_ze.types.includes(typeof shu_zhi)) throw new Error(gui_ze.key + ' type no match')
      if (gui_ze.max && String(shu_zhi).length > gui_ze.max) throw new Error(gui_ze.key + ' max length no match')
      if (gui_ze.min && String(shu_zhi).length > gui_ze.min) throw new Error(gui_ze.key + ' min length no match')
    }
    xin_shu_ju[gui_ze.key] = shu_zhi
  }
  return xin_shu_ju
}

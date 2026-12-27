import { createContext, useContext, useMemo, type ReactNode } from 'react'
import { useSettingValue } from '@/store/setting/hook'
import { PAGE_FONTS, normalizePageFont, normalizePageColor } from '@/utils/pageAppearance'

const Context = createContext<{ fontFamily?: string, color: string }>({ color: '' })
export const usePageTypography = () => useContext(Context)
export default ({ children: zi_jie_dian }: { children: ReactNode }) => {
  const zi_ti = useSettingValue('theme.pageFontFamily')
  const yan_se = useSettingValue('theme.pageFontColor')
  const shu_zhi = useMemo(() => ({
    fontFamily: PAGE_FONTS.find(tiao_mu => tiao_mu.id == normalizePageFont(zi_ti))?.family,
    color: normalizePageColor(yan_se),
  }), [zi_ti, yan_se])
  return <Context.Provider value={shu_zhi}>{zi_jie_dian}</Context.Provider>
}

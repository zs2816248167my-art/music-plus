import { memo, useEffect, useState } from 'react'

import themeState, { ThemeContext } from '../theme/state'
import PageTypography from './PageTypography'


export default memo(({ children: zi_jie_dian }: {
  children: React.ReactNode
}) => {
  const [zhu_ti_2, ji_he_zhu_ti] = useState(themeState.theme)

  useEffect(() => {
    const chu_li_geng_xin_zhu_ti = (zhu_ti: LX.ActiveTheme) => {
      requestAnimationFrame(() => {
        ji_he_zhu_ti(zhu_ti)
      })
    }
    global.state_event.on('themeUpdated', chu_li_geng_xin_zhu_ti)
    return () => {
      global.state_event.off('themeUpdated', chu_li_geng_xin_zhu_ti)
    }
  }, [])

  return (
    <ThemeContext.Provider value={zhu_ti_2}>
      <PageTypography>{zi_jie_dian}</PageTypography>
    </ThemeContext.Provider>
  )
})

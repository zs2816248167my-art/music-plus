import { buildActiveThemeColors } from '@/theme/themes'
import state from './state'


export default {
  setTheme(zhu_ti: LX.Theme) {
    state.theme = buildActiveThemeColors(zhu_ti)
    // ThemeContext.displayName
    global.state_event.themeUpdated(state.theme)
  },
  setShouldUseDarkColors(ying_gai_shi_yong_shen_se_yan_se_zu: boolean) {
    if (state.shouldUseDarkColors == ying_gai_shi_yong_shen_se_yan_se_zu) return
    state.shouldUseDarkColors = ying_gai_shi_yong_shen_se_yan_se_zu
  },
}


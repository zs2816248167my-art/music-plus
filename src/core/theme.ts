import themeActions from '@/store/theme/action'
import { getTheme } from '@/theme/themes'
import { updateSetting } from './common'
import themeState from '@/store/theme/state'

export const setShouldUseDarkColors = (ying_gai_shi_yong_shen_se_yan_se_zu: boolean) => {
  themeActions.setShouldUseDarkColors(ying_gai_shi_yong_shen_se_yan_se_zu)
}

export const applyTheme = (zhu_ti_2: LX.Theme) => {
  themeActions.setTheme(zhu_ti_2)
}

export const setTheme = (biao_shi: string) => {
  updateSetting({ 'theme.id': biao_shi == 'white' ? 'white' : 'mineradio', 'common.isAutoTheme': false })
  void getTheme().then(zhu_ti => {
    if (zhu_ti.id == themeState.theme.id) return
    applyTheme(zhu_ti)
  })
}

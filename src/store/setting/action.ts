import { updateSetting as mergeSetting } from '@/config/setting'
import state from './state'


export default {
  // mergeSetting(newSetting: Partial<LX.AppSetting>) {
  //   for (const [key, value] of Object.entries(newSetting)) {
  //     // @ts-expect-error
  //     state[key] = value
  //   }
  // },
  initSetting(xin_she_zhi_2: LX.AppSetting) {
    state.setting = xin_she_zhi_2
  },
  updateSetting(xin_she_zhi: Partial<LX.AppSetting>) {
    const jie_guo = mergeSetting(xin_she_zhi)
    state.setting = jie_guo.setting
    global.state_event.configUpdated(jie_guo.updatedSettingKeys, jie_guo.updatedSetting)
  },
}


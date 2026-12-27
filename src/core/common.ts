import { hideDesktopLyric } from './desktopLyric'
import { exitApp as utilExitApp } from '@/utils/nativeModules/utils'
import { destroy as destroyPlayer } from '@/plugins/player/utils'
import { initSetting as initAppSetting } from '@/config/setting'
import { setLanguage as applyLanguage } from '@/lang/i18n'

import settingActions from '@/store/setting/action'
import settingState from '@/store/setting/state'
import commonActions from '@/store/common/action'
import commonState, { type InitState as CommonStateType } from '@/store/common/state'

import { storageDataPrefix } from '@/config/constant'
import { saveData } from '@/plugins/storage'
import { throttle } from '@/utils/common'
import { getSelectedManagedFolder, saveFontSize, saveViewPrevState, setSelectedManagedFolder } from '@/utils/data'
import { hideDesktopLyricView } from '@/utils/nativeModules/lyricDesktop'
import { getPersistedUriList, selectManagedFolder } from '@/utils/fs'


const jie_liu_bao_cun_she_zhi = throttle(() => {
  void saveData(storageDataPrefix.setting, settingState.setting)
})

/**
 * 初始化设置
 */
export const initSetting = async() => {
  const she_zhi_2 = (await initAppSetting()).setting
  settingActions.updateSetting(she_zhi_2)
  return she_zhi_2
}

/**
 * 更新设置
 * @param she_zhi 新设置
 */
export const updateSetting = (she_zhi: Partial<LX.AppSetting>) => {
  settingActions.updateSetting(she_zhi)
  jie_liu_bao_cun_she_zhi()
}

export const setLanguage = (di_qu: Parameters<typeof applyLanguage>[0]) => {
  updateSetting({ 'common.langId': di_qu })
  global.state_event.languageChanged(di_qu)
  requestAnimationFrame(() => {
    applyLanguage(di_qu)
  })
}


let shi_fou_bian_liang_destroying = false
export const exitApp = (yuan_yin: string) => {
  console.log('Handle Exit App, Reason: ' + yuan_yin)
  if (shi_fou_bian_liang_destroying) return
  shi_fou_bian_liang_destroying = true
  void Promise.all([
    hideDesktopLyric(),
    destroyPlayer(),
    hideDesktopLyricView(),
  ]).finally(() => {
    shi_fou_bian_liang_destroying = false
    utilExitApp()
  })
}

export const setFontSize = (da_xiao_2: number) => {
  commonActions.setFontSize(da_xiao_2)
  void saveFontSize(da_xiao_2)
}

export const setStatusbarHeight = (da_xiao: number) => {
  commonActions.setStatusbarHeight(da_xiao)
}

export const setComponentId = (ming_cheng_2: keyof CommonStateType['componentIds'], biao_shi_2: string) => {
  commonActions.setComponentId(ming_cheng_2, biao_shi_2)
}
export const removeComponentId = (ming_cheng: string) => {
  commonActions.removeComponentId(ming_cheng)
}

export const setNavActiveId = (biao_shi: Parameters<typeof commonActions.setNavActiveId>['0']) => {
  if (biao_shi == commonState.navActiveId) return
  commonActions.setNavActiveId(biao_shi)
  if (biao_shi != 'nav_setting') {
    commonActions.setLastNavActiveId(biao_shi)
    saveViewPrevState({ id: biao_shi })
  }
}

export const checkStoragePermissions = async() => {
  const xuan_zhong_bian_liang_managed_wen_jian_jia = await getSelectedManagedFolder()
  if (xuan_zhong_bian_liang_managed_wen_jian_jia) return (await getPersistedUriList()).some(zi_yuan_zhi_2 => xuan_zhong_bian_liang_managed_wen_jian_jia.startsWith(zi_yuan_zhi_2))
  return false
}

export const requestStoragePermission = async() => {
  const shi_fou_bian_liang_granted = await checkStoragePermissions()
  if (shi_fou_bian_liang_granted) return shi_fou_bian_liang_granted

  const zi_yuan_zhi = await selectManagedFolder()
  if (!zi_yuan_zhi.isDirectory) return false
  await setSelectedManagedFolder(zi_yuan_zhi.path)
  return true
}

export const setBgPic = (tu_pian: string | null) => {
  commonActions.setBgPic(tu_pian)
}

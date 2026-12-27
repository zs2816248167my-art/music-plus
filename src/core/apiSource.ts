// import { setUserApi as setUserApiAction } from '@renderer/utils/ipc'
import musicSdk from '@/utils/musicSdk'
// import apiSourceInfo from '@renderer/utils/musicSdk/api-source-info'
import { updateSetting } from './common'
import settingState from '@/store/setting/state'
import { destroyUserApi, setUserApi } from './userApi'
import apiSourceInfo from '@/utils/musicSdk/api-source-info'


export const setApiSource = (jie_kou_biao_shi: string) => {
  const shang_yi_cheng_nuo = global.lx.apiInitPromise
  if (!shang_yi_cheng_nuo[1]) shang_yi_cheng_nuo[2](false)
  let jie_xi_chu_shi_hua: (result: boolean) => void = () => {}
  const xia_yi_cheng_nuo = new Promise<boolean>(resolve => { jie_xi_chu_shi_hua = resolve })
  const xia_yi_jie_kou_chu_shi_hua_cheng_nuo = global.lx.apiInitPromise
  xia_yi_jie_kou_chu_shi_hua_cheng_nuo[0] = xia_yi_cheng_nuo
  xia_yi_jie_kou_chu_shi_hua_cheng_nuo[1] = false
  xia_yi_jie_kou_chu_shi_hua_cheng_nuo[2] = (jie_guo: boolean) => {
    if (xia_yi_jie_kou_chu_shi_hua_cheng_nuo[1]) return
    xia_yi_jie_kou_chu_shi_hua_cheng_nuo[1] = true
    jie_xi_chu_shi_hua(jie_guo)
  }
  if (/^user_api/.test(jie_kou_biao_shi)) {
    setUserApi(jie_kou_biao_shi).catch(cuo_wu => {
      if (!global.lx.apiInitPromise[1]) global.lx.apiInitPromise[2](false)
      console.log(cuo_wu)
      let jie_kou_2 = apiSourceInfo.find(jie_kou => !jie_kou.disabled)
      if (!jie_kou_2) return
      if (jie_kou_2.id != settingState.setting['common.apiSource']) setApiSource(jie_kou_2.id)
    })
  } else {
    // @ts-expect-error
    global.lx.qualityList = musicSdk.supportQuality[jie_kou_biao_shi] ?? {}
    destroyUserApi()
    if (!global.lx.apiInitPromise[1]) global.lx.apiInitPromise[2](true)
    // apiSource.value = apiId
    // void setUserApiAction(apiId)
  }

  if (jie_kou_biao_shi != settingState.setting['common.apiSource']) {
    updateSetting({ 'common.apiSource': jie_kou_biao_shi })
    requestAnimationFrame(() => {
      global.state_event.apiSourceUpdated(jie_kou_biao_shi)
    })
  }
}


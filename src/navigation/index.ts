import { Navigation } from 'react-native-navigation'
import * as screenNames from './screenNames'
import * as navigations from './navigation'

import registerScreens from './registerScreens'
import { removeComponentId } from '@/core/common'
import { onAppLaunched } from './regLaunchedEvent'

let bian_liang_un_zhu_ce_shi_jian: ReturnType<ReturnType<typeof Navigation.events>['registerScreenPoppedListener']>

const chu_shi_hua = (hui_diao: () => void | Promise<void>) => {
  // Register all screens on launch
  registerScreens()

  if (bian_liang_un_zhu_ce_shi_jian) bian_liang_un_zhu_ce_shi_jian.remove()

  Navigation.setDefaultOptions({
    // animations: {
    //   setRoot: {
    //     waitForRender: true,
    //   },
    // },
  })
  bian_liang_un_zhu_ce_shi_jian = Navigation.events().registerScreenPoppedListener(({ componentId: zu_jian_biao_shi }) => {
    removeComponentId(zu_jian_biao_shi)
  })
  onAppLaunched(() => {
    console.log('Register app launched listener')
    void hui_diao()
  })
}

export * from './utils'
export * from './event'
export * from './hooks'

export {
  chu_shi_hua as init,
  screenNames,
  navigations,
}

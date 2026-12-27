import { type EmitterSubscription } from 'react-native'
import { Navigation } from 'react-native-navigation'


export const onModalDismissed = (biao_shi: string, chu_li_qi: () => void) => {
  let dan_chuang_bian_liang_dismissed_jian_ting_qi: EmitterSubscription | null = Navigation.events().registerModalDismissedListener(({ componentId: zu_jian_biao_shi, modalsDismissed: dan_chuang_zu_bian_liang_dismissed }) => {
    if (zu_jian_biao_shi != biao_shi || !dan_chuang_bian_liang_dismissed_jian_ting_qi) return
    chu_li_qi()
    dan_chuang_bian_liang_dismissed_jian_ting_qi.remove()
    dan_chuang_bian_liang_dismissed_jian_ting_qi = null
  })
  return () => {
    if (!dan_chuang_bian_liang_dismissed_jian_ting_qi) return
    dan_chuang_bian_liang_dismissed_jian_ting_qi.remove()
    dan_chuang_bian_liang_dismissed_jian_ting_qi = null
  }
}

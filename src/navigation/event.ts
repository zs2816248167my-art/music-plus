import { type EmitterSubscription } from 'react-native'
import { Navigation } from 'react-native-navigation'


export const onModalDismissed = (biao_shi: string, chu_li_qi: () => void) => {
  let yi_chu_fa = false
  let dan_chuang_bian_liang_dismissed_jian_ting_qi: EmitterSubscription | null = null
  let chong_qi_jian_ting_qi: EmitterSubscription | null = null

  const qing_li = () => {
    dan_chuang_bian_liang_dismissed_jian_ting_qi?.remove()
    dan_chuang_bian_liang_dismissed_jian_ting_qi = null
    chong_qi_jian_ting_qi?.remove()
    chong_qi_jian_ting_qi = null
  }

  const chu_fa = () => {
    if (yi_chu_fa) return
    yi_chu_fa = true
    qing_li()
    chu_li_qi()
  }

  dan_chuang_bian_liang_dismissed_jian_ting_qi = Navigation.events().registerModalDismissedListener(({ componentId: zu_jian_biao_shi }) => {
    if (zu_jian_biao_shi != biao_shi) return
    chu_fa()
  })
  // Activity 销毁重建后旧弹层已随旧宿主消失且不会补发 modalDismissed，此处兜底关闭监听
  chong_qi_jian_ting_qi = Navigation.events().registerAppLaunchedListener(() => {
    chu_fa()
  })

  return qing_li
}

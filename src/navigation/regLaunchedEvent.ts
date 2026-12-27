import { Navigation } from 'react-native-navigation'

let bian_liang_launched = false
const chu_li_qi_zu: Array<() => void> = []


export const listenLaunchEvent = () => {
  Navigation.events().registerAppLaunchedListener(() => {
    // console.log('Register app launched listener', launched)
    bian_liang_launched = true
    setImmediate(() => {
      for (const chu_li_qi_2 of chu_li_qi_zu) chu_li_qi_2()
    })
  })
}

export const onAppLaunched = (chu_li_qi: () => void) => {
  chu_li_qi_zu.push(chu_li_qi)
  if (bian_liang_launched) {
    setImmediate(() => {
      chu_li_qi()
    })
  }
}

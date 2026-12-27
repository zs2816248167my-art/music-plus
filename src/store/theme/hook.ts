import { useContext, useEffect, useState } from 'react'
import { ThemeContext } from './state'
import settingState from '@/store/setting/state'

// export const useSetting = () => {
//   const [setting, updateSetting] = useState(state.setting)

//   useEffect(() => {
//     const handleUpdate = () => {
//       updateSetting(state.setting)
//     }
//     global.state_event.on('configUpdated', handleUpdate)
//     return () => {
//       global.state_event.off('configUpdated', handleUpdate)
//     }
//   }, [])

//   return setting
// }

// export const useSettingValue = <T extends keyof LX.AppSetting>(key: T): LX.AppSetting[T] => {
//   const [value, update] = useState(state.setting[key])

//   useEffect(() => {
//     const handleUpdate = (keys: Array<keyof LX.AppSetting>) => {
//       if (!keys.includes(key)) return
//       update(state.setting[key])
//     }
//     global.state_event.on('configUpdated', handleUpdate)
//     return () => {
//       global.state_event.off('configUpdated', handleUpdate)
//     }
//   }, [key])

//   return value
// }

export const useTheme = () => useContext(ThemeContext)

export const useTextShadow = () => {
  const [shu_zhi, geng_xin] = useState(settingState.setting['theme.fontShadow'])

  useEffect(() => {
    const chu_li_geng_xin = (jian_ming_zu: Array<keyof LX.AppSetting>, she_zhi: Partial<LX.AppSetting>) => {
      if (!jian_ming_zu.includes('theme.fontShadow')) return
      requestAnimationFrame(() => {
        geng_xin(she_zhi['theme.fontShadow']!)
      })
    }
    global.state_event.on('configUpdated', chu_li_geng_xin)
    return () => {
      global.state_event.off('configUpdated', chu_li_geng_xin)
    }
  }, [])

  return shu_zhi
}

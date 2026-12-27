import { useEffect, useState } from 'react'
import state from './state'

export const useSetting = () => {
  const [she_zhi, geng_xin_she_zhi] = useState(state.setting)

  useEffect(() => {
    const chu_li_geng_xin_2 = () => {
      geng_xin_she_zhi(state.setting)
    }
    global.state_event.on('configUpdated', chu_li_geng_xin_2)
    return () => {
      global.state_event.off('configUpdated', chu_li_geng_xin_2)
    }
  }, [])

  return she_zhi
}

export const useSettingValue = <T extends keyof LX.AppSetting>(jian_ming: T): LX.AppSetting[T] => {
  const [shu_zhi, geng_xin] = useState(state.setting[jian_ming])

  useEffect(() => {
    const chu_li_geng_xin = (jian_ming_zu: Array<keyof LX.AppSetting>) => {
      if (!jian_ming_zu.includes(jian_ming)) return
      geng_xin(state.setting[jian_ming])
    }
    global.state_event.on('configUpdated', chu_li_geng_xin)
    return () => {
      global.state_event.off('configUpdated', chu_li_geng_xin)
    }
  }, [jian_ming])

  return shu_zhi
}

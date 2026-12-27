import { useEffect, useState } from 'react'
import { Keyboard } from 'react-native'

export default () => {
  const [bian_liang_shown, ji_he_bian_liang_shown] = useState(false)
  const [bian_liang_keyboard_gao_du, ji_he_bian_liang_keyboard_gao_du] = useState(0)

  const chu_li_bian_liang_keyboard_yi_xian_shi = shi_jian => {
    // const isShow = e.endCoordinates.height > 115
    // setShown(isShow)
    // setKeyboardHeight(isShow ? e.endCoordinates.height : 0)
    ji_he_bian_liang_shown(true)
    ji_he_bian_liang_keyboard_gao_du(shi_jian.endCoordinates.height)
  }

  const chu_li_bian_liang_keyboard_yi_yin_cang = () => {
    ji_he_bian_liang_shown(false)
    ji_he_bian_liang_keyboard_gao_du(0)
  }

  useEffect(() => {
    const bian_liang_keyboard_yi_xian_shi = Keyboard.addListener('keyboardDidShow', chu_li_bian_liang_keyboard_yi_xian_shi)
    const bian_liang_keyboard_yi_yin_cang = Keyboard.addListener('keyboardDidHide', chu_li_bian_liang_keyboard_yi_yin_cang)

    return () => {
      bian_liang_keyboard_yi_xian_shi.remove()
      bian_liang_keyboard_yi_yin_cang.remove()
    }
  }, [])

  return {
    keyboardShown: bian_liang_shown,
    keyboardHeight: bian_liang_keyboard_gao_du,
  }
}

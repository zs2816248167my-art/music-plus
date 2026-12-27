import { memo, useState, useEffect, useRef } from 'react'

import { StyleSheet, View, Keyboard } from 'react-native'
import type { InputType, InputProps } from '@/components/common/Input'
import Input from '@/components/common/Input'
import { useTheme } from '@/store/theme/hook'
import Text from '@/components/common/Text'


export interface InputItemProps extends InputProps {
  value: string
  label: string
  onChanged: (text: string, callback: (vlaue: string) => void) => void
}

export default memo(({ value: shu_zhi_3, label: biao_qian, onChanged: xiang_ying_yi_bian_geng, ...shu_xing }: InputItemProps) => {
  const [wen_ben_2, ji_he_wen_ben] = useState(shu_zhi_3)
  const wen_ben_yin_yong = useRef(shu_zhi_3)
  const shi_fou_gua_zai_yin_yong = useRef(false)
  const shu_ru_yin_yong = useRef<InputType>(null)
  const zhu_ti = useTheme()
  const bao_cun_shu_zhi = () => {
    xiang_ying_yi_bian_geng?.(wen_ben_2, (shu_zhi_2: string) => {
      if (!shi_fou_gua_zai_yin_yong.current) return
      const xin_shu_zhi_3 = String(shu_zhi_2)
      ji_he_wen_ben(xin_shu_zhi_3)
      wen_ben_yin_yong.current = xin_shu_zhi_3
    })
  }
  useEffect(() => {
    shi_fou_gua_zai_yin_yong.current = true
    return () => {
      shi_fou_gua_zai_yin_yong.current = false
    }
  }, [])
  useEffect(() => {
    const chu_li_bian_liang_keyboard_yi_yin_cang = () => {
      if (!shu_ru_yin_yong.current?.isFocused()) return
      xiang_ying_yi_bian_geng?.(wen_ben_yin_yong.current, shu_zhi => {
        if (!shi_fou_gua_zai_yin_yong.current) return
        const xin_shu_zhi_2 = String(shu_zhi)
        ji_he_wen_ben(xin_shu_zhi_2)
        wen_ben_yin_yong.current = xin_shu_zhi_2
      })
    }
    const bian_liang_keyboard_yi_yin_cang = Keyboard.addListener('keyboardDidHide', chu_li_bian_liang_keyboard_yi_yin_cang)

    return () => {
      bian_liang_keyboard_yi_yin_cang.remove()
    }
  }, [xiang_ying_yi_bian_geng])
  useEffect(() => {
    if (shu_zhi_3 != wen_ben_2) {
      const xin_shu_zhi = String(shu_zhi_3)
      ji_he_wen_ben(xin_shu_zhi)
      wen_ben_yin_yong.current = xin_shu_zhi
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shu_zhi_3])
  const chu_li_ji_he_xuan_ze_mo_shi = (wen_ben: string) => {
    ji_he_wen_ben(wen_ben)
    wen_ben_yin_yong.current = wen_ben
  }
  return (
    <View style={yang_shi.container}>
      <Text style={yang_shi.label} size={14}>{biao_qian}</Text>
      <Input
        value={wen_ben_2}
        ref={shu_ru_yin_yong}
        onChangeText={chu_li_ji_he_xuan_ze_mo_shi}
        style={{ ...yang_shi.input, backgroundColor: zhu_ti['c-primary-input-background'] }}
        {...shu_xing}
        onBlur={bao_cun_shu_zhi}
       />
    </View>
  )
})

const yang_shi = StyleSheet.create({
  container: {
    paddingLeft: 25,
    marginBottom: 15,
  },
  label: {
    marginBottom: 2,
  },
  input: {
    backgroundColor: 'rgba(0,0,0,0.2)',
    flexGrow: 1,
    flexShrink: 1,
    borderRadius: 4,
    // paddingTop: 3,
    // paddingBottom: 3,
    maxWidth: 300,
  },
})

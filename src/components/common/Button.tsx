import { useTheme } from '@/store/theme/hook'
import { useMemo, useRef, useImperativeHandle, forwardRef } from 'react'
import { Pressable, type PressableProps, StyleSheet, type View, type ViewProps } from 'react-native'
// import { AppColors } from '@/theme'


export interface BtnProps extends PressableProps {
  ripple?: PressableProps['android_ripple']
  style?: ViewProps['style']
  onChangeText?: (value: string) => void
  onClearText?: () => void
  children: React.ReactNode
}


export interface BtnType {
  measure: (callback: (x: number, y: number, width: number, height: number, pageX: number, pageY: number) => void) => void
}

export default forwardRef<BtnType, BtnProps>(({ ripple: shu_xing_bian_liang_ripple = {}, disabled: yi_jin_yong, children: zi_jie_dian, style: feng_ge, ...shu_xing }, yin_yong) => {
  const zhu_ti = useTheme()
  const an_niu_yin_yong = useRef<View>(null)
  const bian_liang_ripple = useMemo(() => ({
    color: zhu_ti['c-primary-light-200-alpha-700'],
    ...shu_xing_bian_liang_ripple,
  }), [zhu_ti, shu_xing_bian_liang_ripple])

  useImperativeHandle(yin_yong, () => ({
    measure(hui_diao) {
      an_niu_yin_yong.current?.measure(hui_diao)
    },
  }))

  return (
    <Pressable
      android_ripple={bian_liang_ripple}
      disabled={yi_jin_yong}
      style={StyleSheet.compose({ opacity: yi_jin_yong ? 0.3 : 1 }, feng_ge)}
      {...shu_xing}
      ref={an_niu_yin_yong}
    >
      {zi_jie_dian}
    </Pressable>
  )
})


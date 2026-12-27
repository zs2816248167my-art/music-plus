import { memo, type ComponentProps } from 'react'
import { Text, type TextProps as _TextProps, StyleSheet, Animated, type ColorValue, type TextStyle } from 'react-native'
import { useTextShadow, useTheme } from '@/store/theme/hook'
import { setSpText } from '@/utils/pixelRatio'
import { useAnimateColor } from '@/utils/hooks/useAnimateColor'
import { DEFAULT_DURATION, useAnimateNumber } from '@/utils/hooks/useAnimateNumber'
import { usePageTypography } from '@/store/Provider/PageTypography'
import { resolvePageTextColor } from '@/utils/pageAppearance'
// import { AppColors } from '@/theme'

export interface TextProps extends _TextProps {
  appearance?: 'page' | 'fixed'
  /**
   * 字体大小
   */
  size?: number
  /**
   * 字体颜色
   */
  color?: ColorValue
}

// const warpText = <P extends TextProps>(Component: ComponentType<TextProps>) => {
//   return ({ style, size = 15, color, children, ...props }: P) => {
//     const theme = useTheme()
//     return (
//       <Component
//         style={StyleSheet.compose({ fontFamily: 'System', fontSize: setSpText(size), color: color ?? theme['c-font'] }, style)}
//         {...props}
//       >{children}</Component>
//     )
//   }
// }

export default memo(({ style: feng_ge_3, size: da_xiao_3 = 15, color: yan_se_3, appearance: bian_liang_appearance_3 = 'page', children: zi_jie_dian_3, ...shu_xing_3 }: TextProps) => {
  const zhu_ti_3 = useTheme()
  const bian_liang_typography_3 = usePageTypography()
  const bian_liang_resolved_yan_se_2 = bian_liang_appearance_3 == 'fixed' ? StyleSheet.flatten(feng_ge_3)?.color ?? yan_se_3 ?? zhu_ti_3['c-font'] : resolvePageTextColor(StyleSheet.flatten(feng_ge_3)?.color ?? yan_se_3 ?? zhu_ti_3['c-font'], bian_liang_typography_3.color, zhu_ti_3)
  const wen_ben_yin_ying_3 = useTextShadow()
  feng_ge_3 = StyleSheet.compose(wen_ben_yin_ying_3 ? {
    fontFamily: bian_liang_appearance_3 == 'page' ? bian_liang_typography_3.fontFamily : undefined,
    textShadowColor: zhu_ti_3['c-primary-dark-300-alpha-800'],
    textShadowOffset: { width: 0.2, height: 0.2 },
    textShadowRadius: 2,
    fontSize: setSpText(da_xiao_3),
    color: yan_se_3 ?? zhu_ti_3['c-font'],
  } : {
    fontFamily: bian_liang_appearance_3 == 'page' ? bian_liang_typography_3.fontFamily : undefined,
    fontSize: setSpText(da_xiao_3),
    color: yan_se_3 ?? zhu_ti_3['c-font'],
  }, feng_ge_3)

  return (
    <Text
      style={[feng_ge_3, { color: bian_liang_resolved_yan_se_2 }]}
      {...shu_xing_3}
    >{zi_jie_dian_3}</Text>
  )
})

export interface AnimatedTextProps extends _AnimatedTextProps {
  appearance?: 'page' | 'fixed'
  /**
   * 字体大小
   */
  size?: number
  /**
   * 字体颜色
   */
  color?: ColorValue
}
export const AnimatedText = ({ style: feng_ge_2, size: da_xiao_2 = 15, color: yan_se_2, appearance: bian_liang_appearance_2 = 'page', children: zi_jie_dian_2, ...shu_xing_2 }: AnimatedTextProps) => {
  const zhu_ti_2 = useTheme()
  const bian_liang_typography_2 = usePageTypography()
  const bian_liang_resolved_yan_se = bian_liang_appearance_2 == 'fixed' ? yan_se_2 ?? zhu_ti_2['c-font'] : resolvePageTextColor(yan_se_2 ?? zhu_ti_2['c-font'], bian_liang_typography_2.color, zhu_ti_2)
  const wen_ben_yin_ying_2 = useTextShadow()
  feng_ge_2 = StyleSheet.compose(wen_ben_yin_ying_2 ? {
    fontFamily: bian_liang_appearance_2 == 'page' ? bian_liang_typography_2.fontFamily : undefined,
    textShadowColor: zhu_ti_2['c-primary-dark-300-alpha-800'],
    textShadowOffset: { width: 0.2, height: 0.2 },
    textShadowRadius: 2,
    fontSize: setSpText(da_xiao_2),
    color: bian_liang_resolved_yan_se,
  } : {
    fontFamily: bian_liang_appearance_2 == 'page' ? bian_liang_typography_2.fontFamily : undefined,
    fontSize: setSpText(da_xiao_2),
    color: bian_liang_resolved_yan_se,
  }, feng_ge_2 as TextStyle)

  return <Animated.Text style={feng_ge_2} {...shu_xing_2}>{zi_jie_dian_2}</Animated.Text>
}


type _AnimatedTextProps = ComponentProps<(typeof Animated)['Text']>
export interface AnimatedColorTextProps extends _AnimatedTextProps {
  appearance?: 'page' | 'fixed'
  /**
   * 字体大小
   */
  size?: number
  /**
   * 字体颜色
   */
  color?: string
  /**
   * 字体透明度
   */
  opacity?: number
}
export const AnimatedColorText = ({ style: feng_ge, size: da_xiao = 15, opacity: nei_bu_tou_ming_du, color: nei_bu_yan_se, appearance: bian_liang_appearance = 'page', children: zi_jie_dian, ...shu_xing }: AnimatedColorTextProps) => {
  const zhu_ti = useTheme()
  const bian_liang_typography = usePageTypography()
  const wen_ben_yin_ying = useTextShadow()

  const mu_biao_yan_se = bian_liang_appearance == 'fixed' ? nei_bu_yan_se ?? zhu_ti['c-font'] : String(resolvePageTextColor(nei_bu_yan_se ?? zhu_ti['c-font'], bian_liang_typography.color, zhu_ti))
  const [yan_se] = useAnimateColor(mu_biao_yan_se)
  const [tou_ming_du] = useAnimateNumber(nei_bu_tou_ming_du ?? 1, DEFAULT_DURATION, false)

  feng_ge = StyleSheet.compose(wen_ben_yin_ying ? {
    fontFamily: bian_liang_appearance == 'page' ? bian_liang_typography.fontFamily : undefined,
    textShadowColor: zhu_ti['c-primary-dark-300-alpha-800'],
    textShadowOffset: { width: 0.2, height: 0.2 },
    textShadowRadius: 2,
    fontSize: setSpText(da_xiao),
    color: yan_se as unknown as ColorValue,
    opacity: tou_ming_du,
  } : {
    fontFamily: bian_liang_appearance == 'page' ? bian_liang_typography.fontFamily : undefined,
    fontSize: setSpText(da_xiao),
    color: yan_se as unknown as ColorValue,
    opacity: tou_ming_du,
  }, feng_ge as TextStyle)

  return <Animated.Text style={feng_ge} {...shu_xing}>{zi_jie_dian}</Animated.Text>
}

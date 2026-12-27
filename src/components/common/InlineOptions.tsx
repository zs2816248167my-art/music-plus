import { useEffect, useRef } from 'react'
import { Animated, LayoutAnimation, Platform, ScrollView, TouchableOpacity, UIManager, View, type ViewStyle } from 'react-native'
import Text from './Text'
import { useTheme } from '@/store/theme/hook'

if (Platform.OS == 'android') UIManager.setLayoutAnimationEnabledExperimental?.(true)
export const animateLayoutChange = () => { LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut) }
export const OFFICIAL_PLATFORMS = [{ value: 'tx', label: 'QQ音乐' }, { value: 'wy', label: '网易云音乐' }] as const
const Option = ({ label: biao_qian, active: ji_huo, onPress: xiang_ying_an_xia, size: da_xiao_2 }: { label: string, active: boolean, onPress: () => void, size: number }) => {
  const zhu_ti = useTheme()
  const tou_ming_du = useRef(new Animated.Value(ji_huo ? 1 : 0)).current
  useEffect(() => { Animated.timing(tou_ming_du, { toValue: ji_huo ? 1 : 0, duration: 170, useNativeDriver: true }).start() }, [ji_huo, tou_ming_du])
  return <TouchableOpacity accessibilityRole="tab" accessibilityState={{ selected: ji_huo }} onPress={xiang_ying_an_xia} activeOpacity={0.65} style={{ minHeight: 48, paddingHorizontal: 9, justifyContent: 'center' }}>
    <Text size={da_xiao_2} color={ji_huo ? zhu_ti['c-font'] : zhu_ti['c-font-label']} numberOfLines={1}>{biao_qian}</Text>
    <Animated.View style={{ position: 'absolute', bottom: 3, left: 9, right: 9, height: 2, backgroundColor: zhu_ti['c-font'], opacity: tou_ming_du }} />
  </TouchableOpacity>
}
export default <T extends string>({ value: shu_zhi, options: xuan_xiang, onChange: xiang_ying_bian_geng, style: feng_ge, size: da_xiao = 13 }: { value: T, options: ReadonlyArray<{ value: T, label: string }>, onChange: (value: T) => void, style?: ViewStyle, size?: number }) => (
  <View style={[{ flexShrink: 1 }, feng_ge]}><ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ alignItems: 'center' }}>
    {xuan_xiang.map(tiao_mu => <Option key={tiao_mu.value} label={tiao_mu.label} active={shu_zhi == tiao_mu.value} size={da_xiao} onPress={() => { if (shu_zhi != tiao_mu.value) xiang_ying_bian_geng(tiao_mu.value) }} />)}
  </ScrollView></View>
)

import { memo } from 'react'
import { View, TouchableOpacity } from 'react-native'
import { setTheme } from '@/core/theme'
import { useSettingValue } from '@/store/setting/hook'
import { useTheme } from '@/store/theme/hook'
import SubTitle from '../../components/SubTitle'
import Text from '@/components/common/Text'

const xuan_xiang = [
  { id: 'mineradio', name: '黑胶深色', background: '#0D0D12', foreground: '#F3F3F5' },
  { id: 'white', name: '白色', background: '#FAFAFC', foreground: '#1B1B20' },
] as const
export default memo(() => {
  const ji_huo = useSettingValue('theme.id')
  const zhu_ti = useTheme()
  return <SubTitle title="页面主题">
    <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', gap: 12, marginTop: 6 }}>
      {xuan_xiang.map(tiao_mu => <TouchableOpacity key={tiao_mu.id} accessibilityRole="radio" accessibilityLabel={`页面主题：${tiao_mu.name}`} accessibilityState={{ checked: ji_huo == tiao_mu.id }}
        onPress={() => { setTheme(tiao_mu.id) }} style={{ flex: 1, maxWidth: 190, padding: 12, borderRadius: 10, minHeight: 90, borderWidth: 2, borderColor: ji_huo == tiao_mu.id ? zhu_ti['c-font'] : zhu_ti['c-border-background'], backgroundColor: tiao_mu.background }}>
        <Text appearance="fixed" size={18} color={tiao_mu.foreground}>Aa 音乐</Text>
        <Text appearance="fixed" size={13} color={tiao_mu.foreground} style={{ marginTop: 10 }}>{tiao_mu.name}{ji_huo == tiao_mu.id ? ' ✓' : ''}</Text>
      </TouchableOpacity>)}
    </View>
  </SubTitle>
})

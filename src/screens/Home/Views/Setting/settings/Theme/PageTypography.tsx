import { memo } from 'react'
import { TouchableOpacity, View } from 'react-native'
import SubTitle from '../../components/SubTitle'
import Text from '@/components/common/Text'
import Button from '@/components/common/Button'
import ColorPickerButton from '@/components/common/ColorPickerButton'
import { useTheme } from '@/store/theme/hook'
import { useSettingValue } from '@/store/setting/hook'
import { updateSetting } from '@/core/common'
import { PAGE_FONTS, normalizePageFont, normalizePageColor } from '@/utils/pageAppearance'

const yan_se_zu = ['#F3F3F5', '#1B1B20', '#A8F6FF', '#FFD38A', '#FFB6D5']
export default memo(() => {
  const zhu_ti = useTheme()
  const zi_ti = normalizePageFont(useSettingValue('theme.pageFontFamily'))
  const yan_se = normalizePageColor(useSettingValue('theme.pageFontColor'))
  return <>
    <SubTitle title="页面字体">
      <Text size={12} color={zhu_ti['c-font-label']}>更改页面文字，不影响歌词；歌词字体在播放器中设置。</Text>
      <View accessibilityRole="radiogroup" style={{ gap: 8, marginTop: 10 }}>
        {PAGE_FONTS.map(tiao_mu => <TouchableOpacity key={tiao_mu.id} accessibilityRole="radio" accessibilityLabel={`页面字体：${tiao_mu.name}`} accessibilityState={{ checked: zi_ti == tiao_mu.id }}
          onPress={() => { updateSetting({ 'theme.pageFontFamily': tiao_mu.id }) }} style={{ padding: 12, borderRadius: 8, borderWidth: 1, borderColor: zi_ti == tiao_mu.id ? zhu_ti['c-font'] : zhu_ti['c-border-background'] }}>
          <Text size={14}>{tiao_mu.name}{zi_ti == tiao_mu.id ? ' · 已选择' : ''}</Text>
          <Text size={20} style={{ fontFamily: tiao_mu.family, marginTop: 5 }}>音乐与生活 Music 123</Text>
        </TouchableOpacity>)}
      </View>
    </SubTitle>
    <SubTitle title="页面文字颜色">
      <Text size={12} color={zhu_ti['c-font-label']}>点击预设或打开色盘选择，歌词颜色保持独立。</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: 12 }}>
        {yan_se_zu.map(shu_zhi_2 => <TouchableOpacity key={shu_zhi_2} accessibilityRole="radio" accessibilityLabel={`页面文字颜色 ${shu_zhi_2}`} accessibilityState={{ checked: yan_se == shu_zhi_2 }}
          onPress={() => { updateSetting({ 'theme.pageFontColor': shu_zhi_2 }) }} style={{ width: 44, height: 44, borderRadius: 22, padding: 7, borderWidth: 2, borderColor: yan_se == shu_zhi_2 ? zhu_ti['c-font'] : zhu_ti['c-border-background'] }}>
          <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: shu_zhi_2 }} />
        </TouchableOpacity>)}
        <ColorPickerButton label="页面文字色盘" value={yan_se || zhu_ti['c-font']} onChange={shu_zhi => { updateSetting({ 'theme.pageFontColor': shu_zhi }) }} />
      </View>
      <Text size={16}>页面文字预览 · Music 123</Text>
      <Button onPress={() => { updateSetting({ 'theme.pageFontColor': '' }) }} style={{ marginTop: 10, alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center' }}><Text appearance="fixed" color={zhu_ti['c-font']} size={13}>恢复跟随主题颜色</Text></Button>
    </SubTitle>
  </>
})

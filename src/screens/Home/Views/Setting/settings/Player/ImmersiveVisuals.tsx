import { memo } from 'react'
import { StyleSheet, View, TouchableOpacity } from 'react-native'
import CheckBox from '@/components/common/CheckBox'
import { updateSetting } from '@/core/common'
import { useI18n } from '@/lang'
import { useSettingValue } from '@/store/setting/hook'
import CheckBoxItem from '../../components/CheckBoxItem'
import SubTitle from '../../components/SubTitle'
import ColorPickerButton from '@/components/common/ColorPickerButton'
import ReactiveVisualControls from './ReactiveVisualControls'

const ge_ci_yan_se_zu = [
  { color: '#A8F6FF', label: 'setting_play_lyric_color_0' },
  { color: '#FFFFFF', label: 'setting_play_lyric_color_1' },
  { color: '#FFE7A6', label: 'setting_play_lyric_color_2' },
  { color: '#FF9FCF', label: 'setting_play_lyric_color_3' },
  { color: '#9CFFDF', label: 'setting_play_lyric_color_4' },
] as const

// One named, checked accessibility node per control, using the existing checkbox visuals.
const Control = ({ label: biao_qian_3, checked: yi_gou_xuan, disabled: yi_jin_yong_2 = false, radio: dian_tai = false, onChange: xiang_ying_bian_geng, children: zi_jie_dian }: {
  label: string
  checked: boolean
  disabled?: boolean
  radio?: boolean
  onChange: () => void
  children: React.ReactNode
}) => <View accessible accessibilityRole={dian_tai ? 'radio' : 'checkbox'} accessibilityLabel={biao_qian_3}
  accessibilityState={{ checked: yi_gou_xuan, disabled: yi_jin_yong_2 }} accessibilityActions={yi_jin_yong_2 ? [] : [{ name: 'activate' }]}
  onAccessibilityAction={({ nativeEvent: bian_liang_native_shi_jian }) => { if (!yi_jin_yong_2 && bian_liang_native_shi_jian.actionName == 'activate') xiang_ying_bian_geng() }}>
  <View importantForAccessibility="no-hide-descendants">{zi_jie_dian}</View>
</View>

export default memo(() => {
  const fan_yi = useI18n()
  const yi_qi_yong = useSettingValue('player.immersiveVisualsEnabled')
  const ge_ci_dong_xiao = useSettingValue('player.lyricMotionEnabled')
  const ge_ci_bian_liang_pulse = useSettingValue('player.lyricPulseEnabled')
  const xing_chen_bian_liang_pulse = useSettingValue('player.starPulseEnabled')
  const bei_jing_dong_xiao = useSettingValue('player.backgroundMotion')
  const bian_liang_respect_bian_liang_reduced_dong_xiao = useSettingValue('player.respectReducedMotion')
  const yin_zhi = useSettingValue('player.particleQuality')
  const bian_liang_display_mo_shi = useSettingValue('player.lyricDisplayMode')
  const ge_ci_yan_se = useSettingValue('player.lyricColor')
  const bian_liang_switches = [
    { key: 'player.immersiveVisualsEnabled', check: yi_qi_yong, label: fan_yi('setting_play_immersive_enabled'), disabled: false },
    { key: 'player.lyricMotionEnabled', check: ge_ci_dong_xiao, label: fan_yi('setting_play_immersive_lyric_motion'), disabled: !yi_qi_yong },
    { key: 'player.lyricPulseEnabled', check: ge_ci_bian_liang_pulse, label: fan_yi('setting_play_immersive_lyric_pulse'), disabled: !yi_qi_yong },
    { key: 'player.starPulseEnabled', check: xing_chen_bian_liang_pulse, label: fan_yi('setting_play_immersive_star_pulse'), disabled: !yi_qi_yong },
    { key: 'player.backgroundMotion', check: bei_jing_dong_xiao, label: fan_yi('setting_play_immersive_background_motion'), disabled: !yi_qi_yong },
    { key: 'player.respectReducedMotion', check: bian_liang_respect_bian_liang_reduced_dong_xiao, label: fan_yi('setting_play_immersive_reduced_motion'), disabled: !yi_qi_yong },
  ] as const
  return <View style={yang_shi.content}>
    <SubTitle title={fan_yi('setting_play_lyric_display')}>
      <View style={yang_shi.qualities}>
        {(['single', 'multiple'] as const).map(mo_shi => <Control key={mo_shi} radio label={fan_yi(`setting_play_lyric_${mo_shi}`)}
          checked={bian_liang_display_mo_shi == mo_shi} onChange={() => { updateSetting({ 'player.lyricDisplayMode': mo_shi }) }}>
          <CheckBox label={fan_yi(`setting_play_lyric_${mo_shi}`)} check={bian_liang_display_mo_shi == mo_shi} marginRight={16} need
            onChange={() => { updateSetting({ 'player.lyricDisplayMode': mo_shi }) }} />
        </Control>)}
      </View>
    </SubTitle>
    <SubTitle title={fan_yi('setting_play_lyric_color')}>
      <View style={yang_shi.qualities}>
        {ge_ci_yan_se_zu.map(({ color: yan_se_2, label: biao_qian_2 }) => <TouchableOpacity key={yan_se_2} accessibilityRole="radio"
          accessibilityLabel={fan_yi(biao_qian_2)} accessibilityState={{ checked: ge_ci_yan_se == yan_se_2 }}
          onPress={() => { updateSetting({ 'player.lyricColor': yan_se_2 }) }}
          style={[yang_shi.colorButton, { borderColor: ge_ci_yan_se == yan_se_2 ? yan_se_2 : 'transparent' }]}>
          <View style={[yang_shi.swatch, { backgroundColor: yan_se_2 }]} />
        </TouchableOpacity>)}
        <ColorPickerButton label="歌词颜色色盘" value={ge_ci_yan_se} onChange={yan_se => { updateSetting({ 'player.lyricColor': yan_se }) }} />
      </View>
    </SubTitle>
    {bian_liang_switches.map(({ key: jian_ming, check: jian_cha, label: biao_qian, disabled: yi_jin_yong }) => <Control key={jian_ming} label={biao_qian} checked={jian_cha} disabled={yi_jin_yong}
      onChange={() => { updateSetting({ [jian_ming]: !jian_cha }) }}>
      <CheckBoxItem label={biao_qian} check={jian_cha} disabled={yi_jin_yong} marginBottom={8}
        helpDesc={jian_ming == 'player.immersiveVisualsEnabled' ? fan_yi('setting_play_immersive_help') : undefined}
        onChange={shu_zhi => { updateSetting({ [jian_ming]: shu_zhi }) }} />
    </Control>)}
    <SubTitle title={fan_yi('setting_play_immersive_particles')}>
      <View style={yang_shi.qualities}>
        {(['auto', 'low', 'high', 'off'] as const).map(biao_shi => <Control key={biao_shi} radio label={fan_yi(`setting_play_immersive_${biao_shi}`)}
          checked={yin_zhi == biao_shi} disabled={!yi_qi_yong} onChange={() => { updateSetting({ 'player.particleQuality': biao_shi }) }}>
          <CheckBox label={fan_yi(`setting_play_immersive_${biao_shi}`)} check={yin_zhi == biao_shi} disabled={!yi_qi_yong} marginRight={8} need
            onChange={() => { updateSetting({ 'player.particleQuality': biao_shi }) }} />
        </Control>)}
      </View>
    </SubTitle>
    <ReactiveVisualControls enabled={yi_qi_yong} />
  </View>
})

const yang_shi = StyleSheet.create({
  content: { marginTop: 5 },
  qualities: { flexDirection: 'row', flexWrap: 'wrap' },
  colorButton: { width: 44, height: 44, marginRight: 8, marginVertical: 4, borderWidth: 2, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  swatch: { width: 28, height: 28, borderRadius: 14 },
})

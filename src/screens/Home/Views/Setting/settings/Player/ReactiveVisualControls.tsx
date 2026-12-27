import { memo, useEffect, useMemo, useState } from 'react'
import { StyleSheet, TouchableOpacity, View } from 'react-native'
import Slider from '@react-native-community/slider'
import Text from '@/components/common/Text'
import { updateSetting } from '@/core/common'
import { useSettingValue } from '@/store/setting/hook'
import { useTheme } from '@/store/theme/hook'
import { parseReactiveVisuals, reactiveVisualDefaults, reactiveVisualRanges, type ReactiveVisuals, type VisualNumberKey, type VisualSwitchKey } from '@/utils/reactiveVisuals'
import CheckBoxItem from '../../components/CheckBoxItem'

const biao_qian_zu: Record<keyof ReactiveVisuals, string> = {
  intensity: '律动强度',
  depth: '画面景深',
  coverResolution: '封面清晰度',
  cinema: '电影镜头强度',
  cinemaEnabled: '电影镜头',
  particleGlow: '粒子溢光',
  outlineHighlight: '歌词轮廓高亮',
  starRiver: '背景星河',
  particleSize: '粒子尺寸',
  speed: '运动速度',
  twist: '粒子扭曲',
  colorTension: '色彩张力',
  bloom: '光晕强度',
  scatter: '离散感',
  backgroundDim: '背景压暗',
  terrainEnabled: '显示音域地形',
  terrainHeight: '地形振幅',
  terrainDepth: '地形纵深',
  terrainOffset: '地形垂直位置',
  spectrumEnabled: '实时频谱',
  kickAuto: 'Kick 自动频段',
  kickSensitivity: 'Kick 灵敏度',
  kickLowHz: 'Kick 频段下限',
  kickHighHz: 'Kick 频段上限',
  bassWeight: '低频权重',
  midWeight: '中频权重',
  trebleWeight: '高频权重',
}

const RangeControl = memo(({ field: zi_duan_5, value: shu_zhi_3, disabled: yi_jin_yong_2, onChange: xiang_ying_bian_geng }: {
  field: VisualNumberKey
  value: number
  disabled: boolean
  onChange: (value: number) => void
}) => {
  const zhu_ti = useTheme()
  const [cao_gao, ji_he_cao_gao] = useState(shu_zhi_3)
  useEffect(() => { ji_he_cao_gao(shu_zhi_3) }, [shu_zhi_3])
  const [zui_xiao, zui_da, bu_zhou] = reactiveVisualRanges[zi_duan_5]
  const bian_liang_display = zi_duan_5 == 'coverResolution' ? `${Math.round(cao_gao)}×${Math.round(cao_gao)}`
    : zi_duan_5 == 'kickLowHz' || zi_duan_5 == 'kickHighHz' ? `${Math.round(cao_gao)} Hz` : cao_gao.toFixed(2)
  return <View style={[yang_shi.range, yi_jin_yong_2 && yang_shi.disabled]}>
    <View style={yang_shi.rangeTitle}>
      <Text size={14}>{biao_qian_zu[zi_duan_5]}</Text>
      <Text size={12}>{bian_liang_display}</Text>
      <TouchableOpacity accessibilityRole="button" accessibilityLabel={`重置${biao_qian_zu[zi_duan_5]}`} disabled={yi_jin_yong_2}
        style={yang_shi.reset} onPress={() => { xiang_ying_bian_geng(reactiveVisualDefaults[zi_duan_5]) }}><Text size={21}>↺</Text></TouchableOpacity>
    </View>
    <Slider style={yang_shi.slider} accessibilityLabel={biao_qian_zu[zi_duan_5]} disabled={yi_jin_yong_2} value={cao_gao}
      minimumValue={zui_xiao} maximumValue={zui_da} step={bu_zhou}
      minimumTrackTintColor={zhu_ti['c-button-background-active']} maximumTrackTintColor={zhu_ti['c-button-background']}
      thumbTintColor={zhu_ti['c-primary-light-100']} onValueChange={ji_he_cao_gao}
      onSlidingComplete={xia_yi => { xiang_ying_bian_geng(Number(xia_yi.toFixed(3))) }} />
  </View>
})

const Section = ({ title: biao_ti, detail: xiang_qing, children: zi_jie_dian, initial: bian_liang_initial = false }: { title: string, detail: string, children: React.ReactNode, initial?: boolean }) => {
  const [da_kai, ji_he_da_kai] = useState(bian_liang_initial)
  return <View style={yang_shi.section}>
    <TouchableOpacity style={yang_shi.heading} accessibilityRole="button" accessibilityLabel={biao_ti}
      accessibilityState={{ expanded: da_kai }} onPress={() => { ji_he_da_kai(!da_kai) }}>
      <View style={yang_shi.headingText}><Text>{biao_ti}</Text><Text size={12} style={yang_shi.detail}>{xiang_qing}</Text></View>
      <Text>{da_kai ? '▾' : '▸'}</Text>
    </TouchableOpacity>
    {da_kai ? <View style={yang_shi.sectionBody}>{zi_jie_dian}</View> : null}
  </View>
}

export default memo(({ enabled: yi_qi_yong }: { enabled: boolean }) => {
  const bian_liang_stored = useSettingValue('player.reactiveVisuals')
  const shu_zhi_zu = useMemo(() => parseReactiveVisuals(bian_liang_stored), [bian_liang_stored])
  const bian_geng = (zi_duan_4: keyof ReactiveVisuals, shu_zhi_2: number | boolean) => {
    updateSetting({ 'player.reactiveVisuals': JSON.stringify({ ...shu_zhi_zu, [zi_duan_4]: shu_zhi_2 }) })
  }
  const fan_wei = (zi_duan_3: VisualNumberKey, yi_jin_yong = false) => <RangeControl key={zi_duan_3} field={zi_duan_3}
    value={shu_zhi_zu[zi_duan_3]} disabled={!yi_qi_yong || yi_jin_yong} onChange={shu_zhi => { bian_geng(zi_duan_3, shu_zhi) }} />
  const qie_huan = (zi_duan_2: VisualSwitchKey) => <TouchableOpacity key={zi_duan_2} accessibilityRole="switch"
    accessibilityLabel={biao_qian_zu[zi_duan_2]} accessibilityState={{ checked: shu_zhi_zu[zi_duan_2], disabled: !yi_qi_yong }}
    disabled={!yi_qi_yong} style={yang_shi.toggle} onPress={() => { bian_geng(zi_duan_2, !shu_zhi_zu[zi_duan_2]) }}>
    <View pointerEvents="none" importantForAccessibility="no-hide-descendants">
      <CheckBoxItem label={biao_qian_zu[zi_duan_2]} check={shu_zhi_zu[zi_duan_2]} disabled={!yi_qi_yong} onChange={() => {}} />
    </View>
  </TouchableOpacity>
  return <View style={yang_shi.content}>
    <Text size={12} style={yang_shi.detail}>律动来自正在播放的音频。低频鼓点推动镜头，中高频影响光影；暂停、缓冲和无音频时停止响应。</Text>
    <Section title="基础画面" detail="整体律动、空间景深、封面和电影镜头" initial>
      {fan_wei('intensity')}{fan_wei('depth')}{fan_wei('coverResolution')}{qie_huan('cinemaEnabled')}{fan_wei('cinema', !shu_zhi_zu.cinemaEnabled)}
    </Section>
    <Section title="粒子与光影" detail="尺寸、流速、扭曲、色彩和光晕">
      {qie_huan('particleGlow')}{qie_huan('outlineHighlight')}{qie_huan('starRiver')}
      {(['particleSize', 'speed', 'twist', 'colorTension', 'bloom', 'scatter', 'backgroundDim'] as const).map(zi_duan => fan_wei(zi_duan))}
    </Section>
    <Section title="音域地形" detail="由实际频谱形成的空间网格">
      {qie_huan('terrainEnabled')}{fan_wei('terrainHeight', !shu_zhi_zu.terrainEnabled)}{fan_wei('terrainDepth', !shu_zhi_zu.terrainEnabled)}{fan_wei('terrainOffset', !shu_zhi_zu.terrainEnabled)}
    </Section>
    <Section title="频谱响应" detail="32 段实时频谱、Kick 检测及频段权重">
      {qie_huan('spectrumEnabled')}{qie_huan('kickAuto')}
      <Text size={12} style={yang_shi.detail}>自动模式按低频瞬态选择鼓点频段；关闭后使用下面的 Hz 范围。灵敏度越高越容易触发，也可能把贝斯或低音人声识别为鼓点。</Text>
      {fan_wei('kickSensitivity')}{fan_wei('kickLowHz', shu_zhi_zu.kickAuto)}{fan_wei('kickHighHz', shu_zhi_zu.kickAuto)}
      {fan_wei('bassWeight')}{fan_wei('midWeight')}{fan_wei('trebleWeight')}
    </Section>
    <TouchableOpacity accessibilityRole="button" style={yang_shi.resetAll} disabled={!yi_qi_yong}
      onPress={() => { updateSetting({ 'player.reactiveVisuals': JSON.stringify(reactiveVisualDefaults) }) }}>
      <Text size={14}>恢复上述视觉参数</Text>
    </TouchableOpacity>
  </View>
})

const yang_shi = StyleSheet.create({
  content: { marginTop: 12, marginRight: 14 },
  section: { borderWidth: StyleSheet.hairlineWidth, borderColor: '#88888855', borderRadius: 12, marginTop: 12 },
  heading: { minHeight: 64, flexDirection: 'row', alignItems: 'center', padding: 14 },
  headingText: { flex: 1 },
  detail: { opacity: 0.65, lineHeight: 20, marginTop: 4 },
  sectionBody: { paddingHorizontal: 14, paddingBottom: 12 },
  range: { marginBottom: 4 },
  rangeTitle: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  reset: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  slider: { width: '100%', height: 44, marginTop: -8 },
  disabled: { opacity: 0.35 },
  resetAll: { minHeight: 48, alignItems: 'center', justifyContent: 'center', marginTop: 12 },
  toggle: { minHeight: 48, justifyContent: 'center', marginBottom: 8 },
})

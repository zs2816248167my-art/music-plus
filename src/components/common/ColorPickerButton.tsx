import { useRef, useState } from 'react'
import { Modal, View, TouchableOpacity, ScrollView, useWindowDimensions } from 'react-native'
import WheelColorPicker from 'react-native-wheel-color-picker'
import Text from './Text'
import { useTheme } from '@/store/theme/hook'
import { getDesignTokens } from '@/theme/design'
import { normalizePageColor } from '@/utils/pageAppearance'

export default ({ value: shu_zhi, label: biao_qian, onChange: xiang_ying_bian_geng }: { value: string, label: string, onChange: (color: string) => void }) => {
  const zhu_ti = useTheme()
  const yan_se_zu = getDesignTokens(zhu_ti)
  const { width: kuan_du, height: gao_du } = useWindowDimensions()
  const [ke_jian, ji_he_ke_jian] = useState(false)
  const [cao_gao, ji_he_cao_gao] = useState('#FFFFFF')
  const [bian_liang_initial_yan_se, ji_he_bian_liang_initial_yan_se] = useState('#FFFFFF')
  const cao_gao_yin_yong = useRef(cao_gao)
  const bian_geng = (yan_se_2: string) => {
    const xia_yi = normalizePageColor(yan_se_2)
    if (!xia_yi) return
    cao_gao_yin_yong.current = xia_yi
    ji_he_cao_gao(xia_yi)
  }
  const guan_bi = () => { ji_he_ke_jian(false) }
  return <>
    <TouchableOpacity accessibilityRole="button" accessibilityLabel={`打开${biao_qian}`} onPress={() => { const bian_liang_initial = normalizePageColor(shu_zhi) || '#FFFFFF'; ji_he_bian_liang_initial_yan_se(bian_liang_initial); bian_geng(bian_liang_initial); ji_he_ke_jian(true) }}
      style={{ minWidth: 52, minHeight: 44, borderRadius: 22, borderWidth: 1, borderColor: zhu_ti['c-font-label'], justifyContent: 'center', alignItems: 'center', paddingHorizontal: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
        {['#FF5978', '#FFD35C', '#60D9AA', '#6CA2FF'].map(yan_se => <View key={yan_se} style={{ width: 6, height: 14, borderRadius: 3, backgroundColor: yan_se }} />)}
      </View><Text size={10}>色盘</Text>
    </TouchableOpacity>
    <Modal transparent visible={ke_jian} animationType="fade" onRequestClose={guan_bi}>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center', padding: 20 }}>
        <ScrollView style={{ flexGrow: 0, maxHeight: gao_du - 90, width: Math.min(kuan_du - 40, 390), borderRadius: 18, backgroundColor: yan_se_zu.surface }} contentContainerStyle={{ padding: 20 }}>
          <Text size={19} style={{ fontWeight: '600' }}>{biao_qian}</Text>
          <Text size={12} color={yan_se_zu.muted} style={{ marginTop: 6 }}>拖动色盘选择颜色，下方调节明暗。</Text>
          {ke_jian ? <View style={{ height: Math.min(kuan_du - 60, 320), marginVertical: 12 }}>
            <WheelColorPicker key={biao_qian} color={bian_liang_initial_yan_se} swatches={false} thumbSize={26} sliderSize={26} noSnap
              onColorChange={bian_geng} onColorChangeComplete={bian_geng} useNativeDriver />
          </View> : null}
          <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 12, gap: 12 }}>
            <View accessibilityLabel="已选颜色预览" style={{ width: 44, height: 44, borderRadius: 10, backgroundColor: cao_gao, borderWidth: 1, borderColor: yan_se_zu.border }} />
            <Text appearance="fixed" color={cao_gao} size={20}>音乐 Music</Text>
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 18 }}>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel={`取消${biao_qian}`} onPress={guan_bi} style={{ minHeight: 48, paddingHorizontal: 10, justifyContent: 'center' }}><Text>取消</Text></TouchableOpacity>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel={`应用${biao_qian}`} onPress={() => { xiang_ying_bian_geng(cao_gao_yin_yong.current); guan_bi() }} style={{ minHeight: 48, paddingHorizontal: 12, justifyContent: 'center' }}><Text>应用</Text></TouchableOpacity>
          </View>
        </ScrollView>
      </View>
    </Modal>
  </>
}

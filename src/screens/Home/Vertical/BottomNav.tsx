import { View, TouchableOpacity } from 'react-native'
import Text from '@/components/common/Text'
import { useNavActiveId } from '@/store/common/hook'
import { useTheme } from '@/store/theme/hook'
import { setNavActiveId } from '@/core/common'
import { useI18n } from '@/lang'
import { createStyle } from '@/utils/tools'
import { getDesignTokens } from '@/theme/design'

const tiao_mu_zu = [
  { id: 'nav_search', label: 'nav_search' },
  { id: 'nav_songlist', label: 'nav_songlist' },
  { id: 'nav_top', label: 'ui_nav_charts' },
  { id: 'nav_report', label: 'nav_report' },
  { id: 'nav_love', label: 'ui_nav_library' },
  { id: 'nav_setting', label: 'nav_setting' },
] as const

export default () => {
  const ji_huo_biao_shi = useNavActiveId()
  const yan_se_zu = getDesignTokens(useTheme())
  const fan_yi = useI18n()
  return (
    <View style={[yang_shi.container, { backgroundColor: yan_se_zu.background }]} accessibilityRole="tablist">
      {tiao_mu_zu.map(({ id: biao_shi, label: biao_qian }) => {
        const ji_huo = biao_shi == ji_huo_biao_shi
        return (
          <TouchableOpacity key={biao_shi} style={yang_shi.tab} onPress={() => { global.app_event.changeMenuVisible(false); setNavActiveId(biao_shi) }} accessibilityRole="tab" accessibilityLabel={fan_yi(biao_shi)} accessibilityState={{ selected: ji_huo }}>
            <Text size={16} numberOfLines={1} color={ji_huo ? yan_se_zu.text : yan_se_zu.muted} style={ji_huo ? yang_shi.activeLabel : undefined}>{fan_yi(biao_qian)}</Text>
          </TouchableOpacity>
        )
      })}
    </View>
  )
}

const yang_shi = createStyle({
  container: { flexDirection: 'row', paddingTop: 4, paddingBottom: 10 },
  tab: { flex: 1, minHeight: 52, alignItems: 'center', justifyContent: 'center' },
  activeLabel: { fontWeight: '600' },
})

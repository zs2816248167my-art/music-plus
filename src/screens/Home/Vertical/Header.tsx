import { View } from 'react-native'
import { useTheme } from '@/store/theme/hook'
import { useNavActiveId, useStatusbarHeight } from '@/store/common/hook'
import { useI18n } from '@/lang'
import { createStyle } from '@/utils/tools'
import Text from '@/components/common/Text'
import StatusBar from '@/components/common/StatusBar'
import { getDesignTokens } from '@/theme/design'

export default () => {
  const yan_se_zu = getDesignTokens(useTheme())
  const biao_shi = useNavActiveId()
  const fan_yi = useI18n()
  const zhuang_tai_lan_gao_du = useStatusbarHeight()
  return (
    <View style={[yang_shi.container, { paddingTop: zhuang_tai_lan_gao_du + 10 }]}>
      <StatusBar />
      <View style={yang_shi.row}>
        <View style={yang_shi.title}>
          <Text size={21} style={yang_shi.heading} color={yan_se_zu.text}>{fan_yi(biao_shi)}</Text>
        </View>
      </View>
    </View>
  )
}

const yang_shi = createStyle({
  container: { paddingHorizontal: 18, paddingBottom: 14, zIndex: 10 },
  row: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 10 },
  title: { flex: 1 },
  heading: { fontWeight: '600' },
})

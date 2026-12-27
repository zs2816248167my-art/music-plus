import { memo } from 'react'
import { View, StyleSheet } from 'react-native'
import Button from '@/components/common/Button'
import Text from '@/components/common/Text'
import { useTheme } from '@/store/theme/hook'
import { useI18n } from '@/lang'

export default memo(({ onConfirm: xiang_ying_que_ren, onHide: xiang_ying_yin_cang, dirOnly: mu_lu_bian_liang_only }: {
  onConfirm: () => void
  onHide: () => void
  dirOnly: boolean
}) => {
  const fan_yi = useI18n()
  const zhu_ti = useTheme()

  return (
    <View style={{ ...yang_shi.footer, backgroundColor: zhu_ti['c-content-background'] }}>
      <Button style={{ ...yang_shi.footerBtn, width: mu_lu_bian_liang_only ? '50%' : '100%' }} onPress={xiang_ying_yin_cang}>
        <Text color={zhu_ti['c-button-font']}>{fan_yi('cancel')}</Text>
      </Button>
      {mu_lu_bian_liang_only
        ? <Button style={yang_shi.footerBtn} onPress={xiang_ying_que_ren}>
            <Text color={zhu_ti['c-button-font']}>{fan_yi('confirm')}</Text>
          </Button>
        : null
      }
    </View>
  )
})

const yang_shi = StyleSheet.create({
  footer: {
    flexGrow: 0,
    flexShrink: 0,
    flexDirection: 'row',
    // borderTopWidth: BorderWidths.normal,
    elevation: 8,
  },
  footerBtn: {
    width: '50%',
    paddingTop: 16,
    paddingBottom: 16,
    alignItems: 'center',
  },
})

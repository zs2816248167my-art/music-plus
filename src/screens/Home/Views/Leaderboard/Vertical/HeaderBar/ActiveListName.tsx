import { forwardRef, useImperativeHandle, useState } from 'react'
import { TouchableOpacity } from 'react-native'

import { useTheme } from '@/store/theme/hook'
import { createStyle } from '@/utils/tools'
import Text from '@/components/common/Text'
import { Icon } from '@/components/common/Icon'

export interface ActiveListNameProps {
  onShowBound: () => void
  expanded?: boolean
}
export interface ActiveListNameType {
  setBound: (id: string, name: string) => void
}

export default forwardRef<ActiveListNameType, ActiveListNameProps>(({ onShowBound: xiang_ying_xian_shi_bian_liang_bound, expanded: bian_liang_expanded = false }, yin_yong) => {
  const zhu_ti = useTheme()
  let [dang_qian_lie_biao_ming_cheng, ji_he_dang_qian_lie_biao_ming_cheng] = useState('')

  useImperativeHandle(yin_yong, () => ({
    setBound(biao_shi, ming_cheng) {
      ji_he_dang_qian_lie_biao_ming_cheng(ming_cheng)
    },
  }), [])

  return (
    <TouchableOpacity disabled={dang_qian_lie_biao_ming_cheng == '同步中…'} accessibilityRole="button" accessibilityLabel="选择榜单类型" onPress={xiang_ying_xian_shi_bian_liang_bound} style={yang_shi.currentList}>
      <Text numberOfLines={1} style={yang_shi.currentListText} color={zhu_ti['c-button-font']}>{dang_qian_lie_biao_ming_cheng}</Text>
      <Icon name="chevron-right" size={10} style={{ marginRight: 18, transform: [{ rotate: bian_liang_expanded ? '270deg' : '90deg' }] }} />
    </TouchableOpacity>
  )
})


const yang_shi = createStyle({
  currentList: {
    flex: 1,
    flexDirection: 'row',
    paddingRight: 2,
    // height: 36,
    alignItems: 'center',
    // backgroundColor: 'rgba(0,0,0,0.2)',
  },
  currentListIcon: {
    paddingLeft: 15,
    paddingRight: 10,
    // paddingTop: 10,
    // paddingBottom: 0,
  },
  currentListText: {
    flex: 1,
    // minWidth: 70,
    // paddingLeft: 10,
    paddingRight: 10,
    // paddingTop: 10,
    // paddingBottom: 10,
  },
})

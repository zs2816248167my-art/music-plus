import Button from '@/components/common/Button'
import Text from '@/components/common/Text'
import { Icon } from '@/components/common/Icon'
import { useI18n } from '@/lang'
import { createStyle } from '@/utils/tools'
import { forwardRef, useImperativeHandle, useState } from 'react'


export interface CurrentTagBtnProps {
  onShowList: () => void
  expanded?: boolean
}

export interface CurrentTagBtnType {
  setCurrentTagInfo: (name: string) => void
}

export default forwardRef<CurrentTagBtnType, CurrentTagBtnProps>(({ onShowList: xiang_ying_xian_shi_lie_biao, expanded: bian_liang_expanded = false }, yin_yong) => {
  const fan_yi = useI18n()
  const [ming_cheng_2, ji_he_ming_cheng] = useState('')

  useImperativeHandle(yin_yong, () => ({
    setCurrentTagInfo(ming_cheng) {
      if (!ming_cheng) ming_cheng = fan_yi('songlist_tag_default')
      ji_he_ming_cheng(ming_cheng)
    },
  }))

  return (
    <Button style={yang_shi.btn} onPress={xiang_ying_xian_shi_lie_biao} accessibilityRole="button" accessibilityLabel={bian_liang_expanded ? '收起歌单分类' : '展开歌单分类'}>
      <Text style={yang_shi.sourceMenu}>{ming_cheng_2}</Text>
      <Icon name="chevron-right" size={10} style={{ marginLeft: 4, transform: [{ rotate: bian_liang_expanded ? '270deg' : '90deg' }] }} />
    </Button>
  )
})


const yang_shi = createStyle({
  btn: {
    paddingLeft: 15,
    paddingRight: 15,
    justifyContent: 'center',
    flexDirection: 'row',
    alignItems: 'center',
  },
  sourceMenu: {
    // height: 38,
    // lineHeight: 38,
    textAlign: 'center',
    // minWidth: 70,
    // paddingTop: 10,
    // paddingBottom: 10,
  },
})

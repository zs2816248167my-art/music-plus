import { useEffect, useMemo, useState } from 'react'
import { ScrollView, TouchableOpacity } from 'react-native'

import { createStyle } from '@/utils/tools'
import { type SearchType } from '@/store/search/state'
import { useI18n } from '@/lang'
import Text from '@/components/common/Text'
import { useTheme } from '@/store/theme/hook'
import { getSearchSetting } from '@/utils/data'
import { BorderWidths } from '@/theme'

const sou_suo_lei_xing_lie_biao = [
  'music',
  'songlist',
] as const

export default () => {
  const fan_yi_2 = useI18n()
  const zhu_ti = useTheme()
  const [lei_xing_3, ji_he_lei_xing] = useState<SearchType>('music')

  useEffect(() => {
    void getSearchSetting().then(xin_xi => {
      ji_he_lei_xing(xin_xi.type)
    })
  }, [])

  const lie_biao = useMemo(() => {
    return sou_suo_lei_xing_lie_biao.map(lei_xing_2 => ({ label: fan_yi_2(`search_type_${lei_xing_2}`), id: lei_xing_2 }))
  }, [fan_yi_2])

  const chu_li_lei_xing_bian_geng = (lei_xing: SearchType) => {
    ji_he_lei_xing(lei_xing)
    global.app_event.searchTypeChanged(lei_xing)
  }

  return (
    <ScrollView accessibilityRole="tablist" style={yang_shi.container} keyboardShouldPersistTaps={'always'} horizontal={true}>
      {
        lie_biao.map(fan_yi => (
          <TouchableOpacity accessibilityRole="tab" accessibilityState={{ selected: lei_xing_3 == fan_yi.id }} style={yang_shi.button} onPress={() => { chu_li_lei_xing_bian_geng(fan_yi.id) }} key={fan_yi.id}>
            <Text style={{ ...yang_shi.buttonText, borderBottomColor: lei_xing_3 == fan_yi.id ? zhu_ti['c-font'] : 'transparent', fontWeight: lei_xing_3 == fan_yi.id ? '600' : '400' }} color={lei_xing_3 == fan_yi.id ? zhu_ti['c-font'] : zhu_ti['c-font-label']}>{fan_yi.label}</Text>
          </TouchableOpacity>
        ))
      }
    </ScrollView>
  )
}

const yang_shi = createStyle({
  container: {
    height: 48,
    flexGrow: 0,
    flexShrink: 1,
    // paddingLeft: 5,
    // paddingRight: 5,
    // backgroundColor: 'rgba(0,0,0,0.1)',
  },
  button: {
    // height: 38,
    // lineHeight: 38,
    justifyContent: 'center',
    paddingLeft: 8,
    paddingRight: 8,
    // width: 80,
    // backgroundColor: 'rgba(0,0,0,0.1)',
  },
  buttonText: {
    // height: 38,
    // lineHeight: 38,
    textAlign: 'center',
    paddingLeft: 2,
    paddingRight: 2,
    // paddingTop: 10,
    paddingTop: 3,
    paddingBottom: 3,
    borderBottomWidth: BorderWidths.normal3,
    // width: 80,
  },
})

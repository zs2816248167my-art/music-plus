import { forwardRef, useImperativeHandle, useMemo, useRef, useState } from 'react'
import { ScrollView, TouchableOpacity } from 'react-native'
import songlistState, { type SortInfo, type Source } from '@/store/songlist/state'
import { useI18n } from '@/lang'
import { useTheme } from '@/store/theme/hook'
import Text from '@/components/common/Text'
import { createStyle } from '@/utils/tools'
import { BorderWidths } from '@/theme'

export interface SortTabProps {
  onSortChange: (id: string) => void
}

export interface SortTabType {
  setSource: (source: Source, activeTab: SortInfo['id']) => void
}


export default forwardRef<SortTabType, SortTabProps>(({ onSortChange: xiang_ying_pai_xu_bian_geng }, yin_yong) => {
  const [pai_xu_lie_biao, ji_he_pai_xu_lie_biao] = useState<SortInfo[]>([])
  const [ji_huo_biao_shi, ji_he_ji_huo_biao_shi] = useState<SortInfo['id']>('')
  const fan_yi = useI18n()
  const zhu_ti = useTheme()
  const gun_dong_shi_tu_yin_yong = useRef<ScrollView>(null)

  useImperativeHandle(yin_yong, () => ({
    setSource(lai_yuan, ji_huo_biao_qian_ye) {
      gun_dong_shi_tu_yin_yong.current?.scrollTo({ x: 0 })
      ji_he_pai_xu_lie_biao(songlistState.sortList[lai_yuan]!)
      ji_he_ji_huo_biao_shi(ji_huo_biao_qian_ye)
    },
  }))

  const pai_xu_zu = useMemo(() => {
    return pai_xu_lie_biao.map(wen_ben_2 => ({ label: fan_yi(`songlist_${wen_ben_2.tid}`), id: wen_ben_2.id }))
  }, [pai_xu_lie_biao, fan_yi])

  const chu_li_pai_xu_bian_geng = (biao_shi: string) => {
    xiang_ying_pai_xu_bian_geng(biao_shi)
    ji_he_ji_huo_biao_shi(biao_shi)
  }

  return (
    <ScrollView ref={gun_dong_shi_tu_yin_yong} style={yang_shi.container} keyboardShouldPersistTaps={'always'} horizontal>
      {
        pai_xu_zu.map(wen_ben => (
          <TouchableOpacity style={yang_shi.button} onPress={() => { chu_li_pai_xu_bian_geng(wen_ben.id) }} key={wen_ben.id}>
            <Text style={{ ...yang_shi.buttonText, borderBottomColor: ji_huo_biao_shi == wen_ben.id ? zhu_ti['c-primary-background-active'] : 'transparent' }} color={ji_huo_biao_shi == wen_ben.id ? zhu_ti['c-primary-font-active'] : zhu_ti['c-font']}>{wen_ben.label}</Text>
          </TouchableOpacity>
        ))
      }
    </ScrollView>
  )
})


const yang_shi = createStyle({
  container: {
    flexGrow: 1,
    flexShrink: 1,
    // paddingLeft: 5,
    // paddingRight: 5,
  },
  button: {
    // height: 38,
    // lineHeight: 38,
    justifyContent: 'center',
    paddingLeft: 14,
    paddingRight: 14,
    // width: 80,
    // backgroundColor: 'rgba(0,0,0,0.1)',
  },
  buttonText: {
    // height: 38,
    // lineHeight: 38,
    textAlign: 'center',
    paddingHorizontal: 2,
    paddingVertical: 3,
    borderBottomWidth: BorderWidths.normal3,
  },
})

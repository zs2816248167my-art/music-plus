import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react'
import { ScrollView, View } from 'react-native'
import { type Source, type InitState } from '@/store/hotSearch/state'
import Button from '@/components/common/Button'
import { getList } from '@/core/hotSearch'
import Text from '@/components/common/Text'
import { createStyle } from '@/utils/tools'
import { useTheme } from '@/store/theme/hook'
import { useI18n } from '@/lang'


interface ListProps {
  onSearch: (keyword: string) => void
}
export interface HotSearchType {
  show: (source: Source) => void
}


export type List = NonNullable<InitState['sourceList'][keyof InitState['sourceList']]>

const ListItem = ({ keyword: guan_jian_ci_2, onSearch: xiang_ying_sou_suo }: {
  keyword: string
  onSearch: (keyword: string) => void
}) => {
  const zhu_ti = useTheme()
  return (
    <Button style={{ ...yang_shi.button, backgroundColor: zhu_ti['c-button-background'] }} onPress={() => { xiang_ying_sou_suo(guan_jian_ci_2) }}>
      <Text color={zhu_ti['c-button-font']} size={13}>{guan_jian_ci_2}</Text>
    </Button>
  )
}

export default forwardRef<HotSearchType, ListProps>((shu_xing, yin_yong) => {
  // const [listType, setListType] = useState<SearchState['searchType']>('music')
  // const listRef = useRef<MusicListType>(null)
  const [lie_biao_2, ji_he_lie_biao] = useState<List>([])
  const fan_yi = useI18n()
  // const theme = useTheme()

  const shi_fou_yi_xie_zai_yin_yong = useRef(false)
  useEffect(() => {
    shi_fou_yi_xie_zai_yin_yong.current = false
    return () => {
      shi_fou_yi_xie_zai_yin_yong.current = true
    }
  }, [])

  useImperativeHandle(yin_yong, () => ({
    show(lai_yuan) {
      void getList(lai_yuan).then((lie_biao) => {
        if (shi_fou_yi_xie_zai_yin_yong.current) return
        ji_he_lie_biao(lie_biao)
      })
    },
  }), [])

  return (
    lie_biao_2.length
      ? (
          <ScrollView>
            <Text style={yang_shi.title} size={16}>{fan_yi('search_hot_search')}</Text>
            <View style={yang_shi.list}>
              {
                lie_biao_2.map(guan_jian_ci => <ListItem keyword={guan_jian_ci} key={guan_jian_ci} onSearch={shu_xing.onSearch} />)
              }
            </View>
          </ScrollView>
        )
      : null
  )
})


const yang_shi = createStyle({
  title: {
    // paddingLeft: 15,
    paddingTop: 15,
    // paddingBottom: 10,
  },
  list: {
    // paddingLeft: 15,
    // paddingRight: 15,
    flexDirection: 'row',
    flexWrap: 'wrap',
    // paddingBottom: 15,
  },
  button: {
    textAlign: 'center',
    paddingLeft: 10,
    paddingRight: 10,
    paddingTop: 5,
    paddingBottom: 5,
    borderRadius: 4,
    marginRight: 10,
    marginTop: 8,
  },
})

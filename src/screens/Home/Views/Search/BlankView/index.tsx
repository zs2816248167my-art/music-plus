import { useSettingValue } from '@/store/setting/hook'
import { createStyle } from '@/utils/tools'
import { forwardRef, useCallback, useImperativeHandle, useRef, useState } from 'react'
import { RefreshControl, ScrollView, View } from 'react-native'
import HotSearch, { type HotSearchType } from './HotSearch'
import ListeningHome from './ListeningHome'

interface BlankViewProps {
  onSearch: (keyword: string) => void
}
type Source = LX.OnlineSource | 'all'

export interface BlankViewType {
  show: (source: Source) => void
}

export default forwardRef<BlankViewType, BlankViewProps>(({ onSearch: xiang_ying_sou_suo }, yin_yong) => {
  // const [listType, setListType] = useState<SearchState['searchType']>('music')
  const [ke_jian, ji_he_ke_jian] = useState(false)
  const [shua_xin_zhong, ji_he_shua_xin_zhong] = useState(false)
  const [shua_xin_jian_ming, ji_he_shua_xin_jian_ming] = useState(0)
  const shua_xin_jian_ming_yin_yong = useRef(0)
  const yi_wan_cheng_shua_xin_bu_fen_zu = useRef(new Set<string>())
  const re_men_sou_suo_yin_yong = useRef<HotSearchType>(null)
  const shi_fou_xian_shi_re_men_sou_suo = useSettingValue('search.isShowHotSearch')
  const xiang_ying_shua_xin = useCallback(() => {
    const jian_ming_2 = shua_xin_jian_ming_yin_yong.current + 1
    shua_xin_jian_ming_yin_yong.current = jian_ming_2
    yi_wan_cheng_shua_xin_bu_fen_zu.current.clear()
    ji_he_shua_xin_zhong(true)
    ji_he_shua_xin_jian_ming(jian_ming_2)
  }, [])
  const xiang_ying_shua_xin_wan_cheng = useCallback((jian_ming: number, bu_fen: string) => {
    if (jian_ming != shua_xin_jian_ming_yin_yong.current) return
    yi_wan_cheng_shua_xin_bu_fen_zu.current.add(bu_fen)
    if (yi_wan_cheng_shua_xin_bu_fen_zu.current.has('catalog') && yi_wan_cheng_shua_xin_bu_fen_zu.current.has('songs')) ji_he_shua_xin_zhong(false)
  }, [])

  const chu_li_xian_shi = (lai_yuan_2: Source) => {
    re_men_sou_suo_yin_yong.current?.show(lai_yuan_2)
  }

  useImperativeHandle(yin_yong, () => ({
    show(lai_yuan) {
      if (ke_jian) chu_li_xian_shi(lai_yuan)
      else {
        ji_he_ke_jian(true)
        requestAnimationFrame(() => {
          chu_li_xian_shi(lai_yuan)
        })
      }
    },
  }), [ke_jian])

  return (
    ke_jian
      ? (
            <ScrollView
              showsVerticalScrollIndicator={false}
              refreshControl={<RefreshControl refreshing={shua_xin_zhong} onRefresh={xiang_ying_shua_xin} />}
            >
              <View style={yang_shi.content}>
                <ListeningHome refreshKey={shua_xin_jian_ming} onRefreshComplete={xiang_ying_shua_xin_wan_cheng} />
                { shi_fou_xian_shi_re_men_sou_suo ? <HotSearch ref={re_men_sou_suo_yin_yong} onSearch={xiang_ying_sou_suo} /> : null }
              </View>
            </ScrollView>
        )
      : null

  )
})


const yang_shi = createStyle({
  content: {
    // paddingTop: 15,
    paddingBottom: 15,
    paddingLeft: 18,
    paddingRight: 18,
  },
})

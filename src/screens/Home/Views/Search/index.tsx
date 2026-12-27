import { useRef, useEffect, useState } from 'react'
import { type LayoutChangeEvent, ScrollView, View } from 'react-native'

// import music from '@/utils/musicSdk'
// import InsetShadow from 'react-native-inset-shadow'
// import TipList from './components/TipList'
// import MusicList from './components/MusicList'
import HeaderBar, { type HeaderBarProps, type HeaderBarType } from './HeaderBar'
import searchState from '@/store/search/state'
import { saveSearchSetting } from '@/utils/data'
import { createStyle } from '@/utils/tools'
import TipList, { type TipListType } from './TipList'
import List, { type ListType } from './List'
import { addHistoryWord, setSearchText } from '@/core/search/search'
import { useSettingValue } from '@/store/setting/hook'
import HistorySearch from './BlankView/HistorySearch'

export default () => {
  const tou_bu_lan_yin_yong = useRef<HeaderBarType>(null)
  const sou_suo_ti_shi_lie_biao_yin_yong = useRef<TipListType>(null)
  const lie_biao_yin_yong = useRef<ListType>(null)
  const bu_ju_gao_du_yin_yong = useRef<number>(0)
  const chao_shi_yin_yong = useRef<NodeJS.Timeout | null>(null)
  const [sou_suo_yi_ju_jiao, ji_he_sou_suo_yi_ju_jiao] = useState(false)
  const shi_fou_xian_shi_li_shi_sou_suo = useSettingValue('search.isShowHistorySearch')

  useEffect(() => {
    void saveSearchSetting({ source: 'all' })
    tou_bu_lan_yin_yong.current?.setText(searchState.searchText)
    lie_biao_yin_yong.current?.loadList(searchState.searchText, 'all', 'music')

    return () => {
      if (chao_shi_yin_yong.current) clearTimeout(chao_shi_yin_yong.current)
    }
  }, [])

  const chu_li_bu_ju = (shi_jian: LayoutChangeEvent) => {
    bu_ju_gao_du_yin_yong.current = shi_jian.nativeEvent.layout.height
  }

  const chu_li_ti_shi_sou_suo: HeaderBarProps['onTipSearch'] = (wen_ben_2) => {
    if (chao_shi_yin_yong.current) clearTimeout(chao_shi_yin_yong.current)
    chao_shi_yin_yong.current = null
    sou_suo_ti_shi_lie_biao_yin_yong.current?.hide()
    setSearchText(wen_ben_2)
    if (!wen_ben_2) return
    chao_shi_yin_yong.current = setTimeout(() => {
      chao_shi_yin_yong.current = null
      sou_suo_ti_shi_lie_biao_yin_yong.current?.search(wen_ben_2, bu_ju_gao_du_yin_yong.current)
    }, 500)
  }
  const chu_li_yin_cang_ti_shi_lie_biao = () => {
    if (chao_shi_yin_yong.current) {
      clearTimeout(chao_shi_yin_yong.current)
      chao_shi_yin_yong.current = null
    }
    sou_suo_ti_shi_lie_biao_yin_yong.current?.hide()
  }
  const chu_li_sou_suo: HeaderBarProps['onSearch'] = (wen_ben) => {
    chu_li_yin_cang_ti_shi_lie_biao()
    wen_ben = wen_ben.trim()
    setSearchText(wen_ben)
    tou_bu_lan_yin_yong.current?.setText(wen_ben)
    ji_he_sou_suo_yi_ju_jiao(!wen_ben)
    if (wen_ben) tou_bu_lan_yin_yong.current?.blur()
    void addHistoryWord(wen_ben)
    lie_biao_yin_yong.current?.loadList(wen_ben, 'all', 'music')
  }
  const chu_li_xian_shi_ti_shi_lie_biao: HeaderBarProps['onShowTipList'] = () => {
    chu_li_yin_cang_ti_shi_lie_biao()
    ji_he_sou_suo_yi_ju_jiao(true)
  }
  const chu_li_shi_jiao = () => {
    chu_li_yin_cang_ti_shi_lie_biao()
    ji_he_sou_suo_yi_ju_jiao(false)
  }

  return (
    <View style={yang_shi.container}>
      <HeaderBar
        ref={tou_bu_lan_yin_yong}
        onTipSearch={chu_li_ti_shi_sou_suo}
        onSearch={chu_li_sou_suo}
        onHideTipList={chu_li_shi_jiao}
        onShowTipList={chu_li_xian_shi_ti_shi_lie_biao}
      />
      <View style={yang_shi.content} onLayout={chu_li_bu_ju}>
        <TipList ref={sou_suo_ti_shi_lie_biao_yin_yong} onSearch={chu_li_sou_suo} />
        {sou_suo_yi_ju_jiao && shi_fou_xian_shi_li_shi_sou_suo ? (
          <ScrollView
            style={yang_shi.history}
            contentContainerStyle={yang_shi.historyContent}
            keyboardShouldPersistTaps="handled"
          >
            <HistorySearch onSearch={chu_li_sou_suo} />
          </ScrollView>
        ) : null}
        <View style={yang_shi.content}>
          <List ref={lie_biao_yin_yong} onSearch={chu_li_sou_suo} />
        </View>
      </View>
    </View>
  )
}

const yang_shi = createStyle({
  container: {
    width: '100%',
    flex: 1,
  },
  content: {
    flex: 1,
  },
  history: {
    flexGrow: 0,
    maxHeight: '60%',
  },
  historyContent: {
    paddingHorizontal: 18,
    paddingBottom: 16,
  },
})

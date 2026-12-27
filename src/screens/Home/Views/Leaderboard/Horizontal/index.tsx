import { useEffect, useRef } from 'react'
import { View } from 'react-native'
import { createStyle } from '@/utils/tools'

import LeftBar, { type LeftBarType, type LeftBarProps } from './LeftBar'
import MusicList, { type MusicListType } from '../MusicList'
import { getLeaderboardSetting, saveLeaderboardSetting } from '@/utils/data'
// import { BorderWidths } from '@/theme'
// import { useTheme } from '@/store/theme/hook'


export default () => {
  const zuo_lan_yin_yong = useRef<LeftBarType>(null)
  const yin_yue_lie_biao_yin_yong = useRef<MusicListType>(null)
  const shi_fou_yi_xie_zai_yin_yong = useRef(false)
  // const theme = useTheme()

  const chu_li_bian_geng_bian_liang_bound: LeftBarProps['onChangeList'] = (lai_yuan_2, biao_shi) => {
    yin_yue_lie_biao_yin_yong.current?.loadList(lai_yuan_2, biao_shi)
    void saveLeaderboardSetting({
      source: lai_yuan_2,
      boardId: biao_shi,
    })
  }

  useEffect(() => {
    shi_fou_yi_xie_zai_yin_yong.current = false
    void getLeaderboardSetting().then(({ source: lai_yuan, boardId: bang_dan_biao_shi }) => {
      zuo_lan_yin_yong.current?.setBound(lai_yuan, bang_dan_biao_shi)
      yin_yue_lie_biao_yin_yong.current?.loadList(lai_yuan, bang_dan_biao_shi)
    })

    return () => {
      shi_fou_yi_xie_zai_yin_yong.current = true
    }
  }, [])


  return (
    <View style={yang_shi.container}>
      <LeftBar
        ref={zuo_lan_yin_yong}
        onChangeList={chu_li_bian_geng_bian_liang_bound}
      />
      <MusicList
        ref={yin_yue_lie_biao_yin_yong}
      />
    </View>
  )
}

const yang_shi = createStyle({
  container: {
    width: '100%',
    flex: 1,
    flexDirection: 'row',
    // borderTopWidth: BorderWidths.normal,
  },
  content: {
    flex: 1,
  },
})

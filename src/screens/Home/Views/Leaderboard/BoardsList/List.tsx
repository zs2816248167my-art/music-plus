import { forwardRef, useImperativeHandle, useState } from 'react'
import { View, ScrollView } from 'react-native'

import { createStyle } from '@/utils/tools'
import { type Position } from './ListMenu'
import ListItem, { type ListItemProps } from './ListItem'
import { type BoardItem } from '@/store/leaderboard/state'

export interface ListProps {
  onBoundChange: (listId: string) => void
  onShowMenu: (info: { listId: string, name: string, index: number }, position: Position) => void
}
export interface ListType {
  setList: (list: BoardItem[], activeId: string) => void
  hideMenu: () => void
}

export default forwardRef<ListType, ListProps>(({ onBoundChange: xiang_ying_bian_liang_bound_bian_geng, onShowMenu: xiang_ying_xian_shi_cai_dan }, yin_yong) => {
  const [ji_huo_biao_shi_2, ji_he_ji_huo_biao_shi] = useState('')
  const [chang_an_xia_suo_yin, ji_he_chang_an_xia_suo_yin] = useState(-1)
  const [lie_biao_2, ji_he_lie_biao] = useState<BoardItem[]>([])

  useImperativeHandle(yin_yong, () => ({
    setList(lie_biao, ji_huo_biao_shi) {
      ji_he_lie_biao(lie_biao)
      ji_he_ji_huo_biao_shi(ji_huo_biao_shi)
    },
    hideMenu() {
      ji_he_chang_an_xia_suo_yin(-1)
    },
  }), [])

  const chu_li_bian_liang_bound_bian_geng = (tiao_mu_2: BoardItem) => {
    ji_he_ji_huo_biao_shi(tiao_mu_2.id)
    xiang_ying_bian_liang_bound_bian_geng(tiao_mu_2.id)
  }

  const chu_li_xian_shi_cai_dan: ListItemProps['onShowMenu'] = (lie_biao_shi, ming_cheng, suo_yin_2, wei_zhi: Position) => {
    ji_he_chang_an_xia_suo_yin(suo_yin_2)
    xiang_ying_xian_shi_cai_dan({ listId: lie_biao_shi, name: ming_cheng, index: suo_yin_2 }, wei_zhi)
  }

  return (
    <ScrollView style={yang_shi.scrollView} keyboardShouldPersistTaps={'always'}>
      <View>
        {
          lie_biao_2.map((tiao_mu, suo_yin) => {
            return (
              <ListItem
                key={tiao_mu.id}
                item={tiao_mu}
                index={suo_yin}
                longPressIndex={chang_an_xia_suo_yin}
                activeId={ji_huo_biao_shi_2}
                onShowMenu={chu_li_xian_shi_cai_dan}
                onBoundChange={chu_li_bian_liang_bound_bian_geng}
              />
            )
          })
        }
      </View>
    </ScrollView>
  )
})


const yang_shi = createStyle({
  scrollView: {
    flexShrink: 1,
  },
})


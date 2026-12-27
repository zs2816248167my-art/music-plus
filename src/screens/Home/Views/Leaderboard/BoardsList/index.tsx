import { forwardRef, useImperativeHandle, useRef } from 'react'
import { StyleSheet, View } from 'react-native'
import List, { type ListType, type ListProps } from './List'
import ListMenu, { type ListMenuType, type Position } from './ListMenu'
import { type BoardItem } from '@/store/leaderboard/state'


export interface BoardsListProps {
  onBoundChange: (listId: string) => void
  onPlay: (listId: string) => void
  onCollect: (listId: string, name: string) => void
}
export interface BoardsListType {
  setList: (list: BoardItem[], activeId: string) => void
}

export default forwardRef<BoardsListType, BoardsListProps>(({ onBoundChange: xiang_ying_bian_liang_bound_bian_geng, onPlay: xiang_ying_bo_fang, onCollect: xiang_ying_shou_ji }, yin_yong) => {
  const lie_biao_yin_yong = useRef<ListType>(null)
  const lie_biao_cai_dan_yin_yong = useRef<ListMenuType>(null)

  useImperativeHandle(yin_yong, () => ({
    setList(lie_biao, lie_biao_shi_4) {
      lie_biao_yin_yong.current?.setList(lie_biao, lie_biao_shi_4)
    },
  }), [])

  const chu_li_xian_shi_cai_dan: ListProps['onShowMenu'] = ({ listId: lie_biao_shi_3, name: ming_cheng_2, index: suo_yin }, wei_zhi: Position) => {
    lie_biao_cai_dan_yin_yong.current?.show({
      listId: lie_biao_shi_3,
      index: suo_yin,
      name: ming_cheng_2,
    }, wei_zhi)
  }

  return (
    <View style={yang_shi.container}>
      <List
        ref={lie_biao_yin_yong}
        onBoundChange={xiang_ying_bian_liang_bound_bian_geng}
        onShowMenu={chu_li_xian_shi_cai_dan} />
      <ListMenu
        ref={lie_biao_cai_dan_yin_yong}
        onHideMenu={() => lie_biao_yin_yong.current?.hideMenu()}
        onPlay={({ listId: lie_biao_shi_2 }) => { xiang_ying_bo_fang(lie_biao_shi_2) }}
        onCollect={({ listId: lie_biao_shi, name: ming_cheng }) => { xiang_ying_shou_ji(lie_biao_shi, ming_cheng) }}
      />
    </View>
  )
})


const yang_shi = StyleSheet.create({
  container: {
    flexGrow: 1,
    flexShrink: 1,
  },
})

import { forwardRef, useImperativeHandle, useRef } from 'react'
import { View } from 'react-native'

import SourceSelector, {
  type SourceSelectorType as _SourceSelectorType,
  // type SourceSelectorProps as _SourceSelectorProps,
} from '@/components/SourceSelector'
import BoardsList, { type BoardsListType, type BoardsListProps } from '../BoardsList'
import { BorderWidths } from '@/theme'
import { createStyle } from '@/utils/tools'
import { handleCollect, handlePlay } from '../listAction'
import boardState, { type InitState } from '@/store/leaderboard/state'
import { useTheme } from '@/store/theme/hook'
import { getBoardsList } from '@/core/leaderboard'

type Sources = Readonly<InitState['sources']>
// type SourceSelectorProps = _SourceSelectorProps<Sources>
type SourceSelectorType = _SourceSelectorType<Sources>

export interface LeftBarProps {
  onChangeList: (source: LX.OnlineSource, id: string) => void
}

export interface LeftBarType {
  setBound: (source: LX.OnlineSource, id: string) => void
}

export default forwardRef<LeftBarType, LeftBarProps>(({ onChangeList: xiang_ying_bian_geng_lie_biao }, yin_yong) => {
  const zhu_ti = useTheme()
  const lai_yuan_bian_liang_selector_yin_yong = useRef<SourceSelectorType>(null)
  const bang_dan_lie_biao_lie_biao_yin_yong = useRef<BoardsListType>(null)
  const bian_liang_bound_xin_xi = useRef<{ source: LX.OnlineSource, id: string | null }>({ source: 'kw', id: null })
  useImperativeHandle(yin_yong, () => ({
    setBound(lai_yuan_2, lie_biao_shi) {
      bian_liang_bound_xin_xi.current = { source: lai_yuan_2, id: lie_biao_shi }
      lai_yuan_bian_liang_selector_yin_yong.current?.setSourceList(boardState.sources, lai_yuan_2)
      void getBoardsList(lai_yuan_2).then(lie_biao_2 => {
        bang_dan_lie_biao_lie_biao_yin_yong.current?.setList(lie_biao_2, lie_biao_shi)
      })
    },
  }), [])


  const xiang_ying_lai_yuan_bian_geng = (lai_yuan: LX.OnlineSource) => {
    bian_liang_bound_xin_xi.current.source = lai_yuan
    void getBoardsList(lai_yuan).then(lie_biao => {
      const biao_shi_4 = lie_biao[0].id
      requestAnimationFrame(() => {
        bang_dan_lie_biao_lie_biao_yin_yong.current?.setList(lie_biao, biao_shi_4)
        requestAnimationFrame(() => {
          xiang_ying_bian_geng_lie_biao(lai_yuan, biao_shi_4)
        })
      })
    })
  }
  const xiang_ying_bian_liang_bound_bian_geng: BoardsListProps['onBoundChange'] = (biao_shi_3) => {
    bian_liang_bound_xin_xi.current.id = biao_shi_3
    xiang_ying_bian_geng_lie_biao(bian_liang_bound_xin_xi.current.source, biao_shi_3)
  }
  const xiang_ying_bo_fang: BoardsListProps['onPlay'] = (biao_shi_2) => {
    bian_liang_bound_xin_xi.current.id = biao_shi_2
    void handlePlay(biao_shi_2, boardState.listDetailInfo.list)
  }
  const xiang_ying_shou_ji: BoardsListProps['onCollect'] = (biao_shi, ming_cheng) => {
    bian_liang_bound_xin_xi.current.id = biao_shi
    void handleCollect(biao_shi, ming_cheng, bian_liang_bound_xin_xi.current.source)
  }

  return (
    <View style={{ ...yang_shi.container, borderRightColor: zhu_ti['c-list-header-border-bottom'] }}>
      <View style={yang_shi.selector}>
        <SourceSelector ref={lai_yuan_bian_liang_selector_yin_yong} onSourceChange={xiang_ying_lai_yuan_bian_geng} />
      </View>
      <BoardsList
        ref={bang_dan_lie_biao_lie_biao_yin_yong}
        onBoundChange={xiang_ying_bian_liang_bound_bian_geng}
        onPlay={xiang_ying_bo_fang}
        onCollect={xiang_ying_shou_ji}
      />
    </View>
  )
})

const yang_shi = createStyle({
  container: {
    flexDirection: 'column',
    width: '26%',
    maxWidth: 180,
    minWidth: 110,
    flexGrow: 0,
    flexShrink: 0,
    borderRightWidth: BorderWidths.normal,
  },
  selector: {
    height: 38,
  },
})


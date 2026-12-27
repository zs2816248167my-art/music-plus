import { forwardRef, useImperativeHandle, useRef, useState } from 'react'
import type { InitState as SearchState } from '@/store/search/state'
import type { Source as MusicSource } from '@/store/search/music/state'
import type { Source as SongListSource } from '@/store/search/songlist/state'
import CombinedResults, { type CombinedResultsType } from './CombinedResults'
import BlankView, { type BlankViewType } from './BlankView'

interface ListProps {
  onSearch: (keyword: string) => void
}
export interface ListType {
  loadList: (text: string, source: MusicSource | SongListSource, type: SearchState['searchType']) => void
}

export default forwardRef<ListType, ListProps>(({ onSearch: xiang_ying_sou_suo }, yin_yong) => {
  const [xian_shi_bian_liang_blank_shi_tu, ji_he_xian_shi_lie_biao_shi_tu] = useState(true)
  const lie_biao_yin_yong = useRef<CombinedResultsType>(null)
  const bian_liang_blank_shi_tu_yin_yong = useRef<BlankViewType>(null)

  useImperativeHandle(yin_yong, () => ({
    loadList(wen_ben, lai_yuan, lei_xing) {
      if (wen_ben) {
        ji_he_xian_shi_lie_biao_shi_tu(false)
        // const listDetailInfo = searchMusicState.listDetailInfo
        requestAnimationFrame(() => {
          lie_biao_yin_yong.current?.loadList(wen_ben, lai_yuan)
        })
      } else {
        ji_he_xian_shi_lie_biao_shi_tu(true)
        requestAnimationFrame(() => {
          bian_liang_blank_shi_tu_yin_yong.current?.show(lai_yuan)
        })
      }
    },
  }), [])

  return (
    xian_shi_bian_liang_blank_shi_tu
      ? <BlankView ref={bian_liang_blank_shi_tu_yin_yong} onSearch={xiang_ying_sou_suo} />
      : <CombinedResults ref={lie_biao_yin_yong} />
  )
})

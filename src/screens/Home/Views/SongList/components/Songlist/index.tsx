import { useRef, forwardRef, useImperativeHandle } from 'react'
import { type ListInfoItem } from '@/store/songlist/state'
// import LoadingMask, { LoadingMaskType } from '@/components/common/LoadingMask'
import List, { type ListProps, type ListType, type Status } from './List'
import { navigations } from '@/navigation'
import commonState from '@/store/common/state'

export interface SonglistProps {
  onRefresh: ListProps['onRefresh']
  onLoadMore: ListProps['onLoadMore']
}
export interface SonglistType {
  setList: (list: ListInfoItem[], showSource?: boolean) => void
  setStatus: (val: Status) => void
}

export default forwardRef<SonglistType, SonglistProps>(({
  onRefresh: xiang_ying_shua_xin,
  onLoadMore: xiang_ying_jia_zai_geng_duo,
}, yin_yong) => {
  const lie_biao_yin_yong = useRef<ListType>(null)
  // const loadingMaskRef = useRef<LoadingMaskType>(null)

  useImperativeHandle(yin_yong, () => ({
    setList(lie_biao, xian_shi_lai_yuan) {
      lie_biao_yin_yong.current?.setList(lie_biao, xian_shi_lai_yuan)
    },
    setStatus(shu_zhi) {
      lie_biao_yin_yong.current?.setStatus(shu_zhi)
    },
  }))

  const chu_li_da_kai_xiang_qing = (tiao_mu: ListInfoItem, suo_yin: number) => {
    navigations.pushSonglistDetailScreen(commonState.componentIds.home!, tiao_mu)
  }

  return (
    <List
      ref={lie_biao_yin_yong}
      onRefresh={xiang_ying_shua_xin}
      onLoadMore={xiang_ying_jia_zai_geng_duo}
      onOpenDetail={chu_li_da_kai_xiang_qing}
    />
  )
})

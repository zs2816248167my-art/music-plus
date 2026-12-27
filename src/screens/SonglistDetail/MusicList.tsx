import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef } from 'react'
import OnlineList, { type OnlineListType, type OnlineListProps } from '@/components/OnlineList'
import { clearListDetail, getListDetail, setListDetail, setListDetailInfo } from '@/core/songlist'
import songlistState from '@/store/songlist/state'
import { handlePlay } from './listAction'
import Header, { type HeaderType } from './Header'
import { useListInfo } from './state'

export interface MusicListProps {
  componentId: string
}

export interface MusicListType {
  loadList: (source: LX.OnlineSource, listId: string) => void
}

export default forwardRef<MusicListType, MusicListProps>(({ componentId: zu_jian_biao_shi }, yin_yong) => {
  const lie_biao_yin_yong = useRef<OnlineListType>(null)
  const tou_bu_yin_yong = useRef<HeaderType>(null)
  const shi_fou_yi_xie_zai_yin_yong = useRef(false)
  const xin_xi = useListInfo()

  useImperativeHandle(yin_yong, () => ({
    async loadList(lai_yuan, biao_shi) {
      clearListDetail()
      const lie_biao_xiang_qing_xin_xi_2 = songlistState.listDetailInfo
      lie_biao_yin_yong.current?.setList([])
      if (lie_biao_xiang_qing_xin_xi_2.id == biao_shi && lie_biao_xiang_qing_xin_xi_2.source == lai_yuan && lie_biao_xiang_qing_xin_xi_2.list.length) {
        requestAnimationFrame(() => {
          lie_biao_yin_yong.current?.setList(lie_biao_xiang_qing_xin_xi_2.list)
          tou_bu_yin_yong.current?.setInfo({
            name: (xin_xi.name || lie_biao_xiang_qing_xin_xi_2.info.name) ?? '',
            // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing
            desc: lie_biao_xiang_qing_xin_xi_2.info.desc || xin_xi.desc || '',
            playCount: (xin_xi.play_count ?? lie_biao_xiang_qing_xin_xi_2.info.play_count) ?? '',
            imgUrl: xin_xi.img ?? lie_biao_xiang_qing_xin_xi_2.info.img,
          })
        })
      } else {
        lie_biao_yin_yong.current?.setStatus('loading')
        const ye_ma_3 = 1
        setListDetailInfo(xin_xi.source, xin_xi.id)
        tou_bu_yin_yong.current?.setInfo({
          name: (xin_xi.name || lie_biao_xiang_qing_xin_xi_2.info.name) ?? '',
          // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing
          desc: lie_biao_xiang_qing_xin_xi_2.info.desc || xin_xi.desc || '',
          playCount: (xin_xi.play_count ?? lie_biao_xiang_qing_xin_xi_2.info.play_count) ?? '',
          imgUrl: xin_xi.img ?? lie_biao_xiang_qing_xin_xi_2.info.img,
        })
        return getListDetail(biao_shi, lai_yuan, ye_ma_3).then((lie_biao_xiang_qing_3) => {
          const jie_guo_3 = setListDetail(lie_biao_xiang_qing_3, biao_shi, ye_ma_3)
          if (shi_fou_yi_xie_zai_yin_yong.current) return
          requestAnimationFrame(() => {
            tou_bu_yin_yong.current?.setInfo({
              name: (xin_xi.name || lie_biao_xiang_qing_xin_xi_2.info.name) ?? '',
              // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing
              desc: lie_biao_xiang_qing_xin_xi_2.info.desc || xin_xi.desc || '',
              playCount: (xin_xi.play_count ?? lie_biao_xiang_qing_xin_xi_2.info.play_count) ?? '',
              imgUrl: xin_xi.img ?? lie_biao_xiang_qing_xin_xi_2.info.img,
            })
            lie_biao_yin_yong.current?.setList(jie_guo_3.list)
            lie_biao_yin_yong.current?.setStatus(songlistState.listDetailInfo.maxPage <= ye_ma_3 ? 'end' : 'idle')
          })
        }).catch(() => {
          if (songlistState.listDetailInfo.list.length && ye_ma_3 == 1) clearListDetail()
          lie_biao_yin_yong.current?.setStatus('error')
        })
      }
    },
  }))

  useEffect(() => {
    shi_fou_yi_xie_zai_yin_yong.current = false
    return () => {
      shi_fou_yi_xie_zai_yin_yong.current = true
    }
  }, [])


  const chu_li_bo_fang_lie_biao: OnlineListProps['onPlayList'] = (suo_yin) => {
    const lie_biao_xiang_qing_xin_xi = songlistState.listDetailInfo
    // console.log(songlistState.listDetailInfo)
    void handlePlay(lie_biao_xiang_qing_xin_xi.id, lie_biao_xiang_qing_xin_xi.source, lie_biao_xiang_qing_xin_xi.list, suo_yin)
  }
  const chu_li_shua_xin: OnlineListProps['onRefresh'] = () => {
    const ye_ma_2 = 1
    lie_biao_yin_yong.current?.setStatus('refreshing')
    getListDetail(songlistState.listDetailInfo.id, songlistState.listDetailInfo.source, ye_ma_2, true).then((lie_biao_xiang_qing_2) => {
      const jie_guo_2 = setListDetail(lie_biao_xiang_qing_2, songlistState.listDetailInfo.id, ye_ma_2)
      if (shi_fou_yi_xie_zai_yin_yong.current) return
      lie_biao_yin_yong.current?.setList(jie_guo_2.list)
      lie_biao_yin_yong.current?.setStatus(songlistState.listDetailInfo.maxPage <= ye_ma_2 ? 'end' : 'idle')
    }).catch(() => {
      if (songlistState.listDetailInfo.list.length && ye_ma_2 == 1) clearListDetail()
      lie_biao_yin_yong.current?.setStatus('error')
    })
  }
  const chu_li_jia_zai_geng_duo: OnlineListProps['onLoadMore'] = () => {
    lie_biao_yin_yong.current?.setStatus('loading')
    const ye_ma = songlistState.listDetailInfo.list.length ? songlistState.listDetailInfo.page + 1 : 1
    getListDetail(songlistState.listDetailInfo.id, songlistState.listDetailInfo.source, ye_ma).then((lie_biao_xiang_qing) => {
      const jie_guo = setListDetail(lie_biao_xiang_qing, songlistState.listDetailInfo.id, ye_ma)
      if (shi_fou_yi_xie_zai_yin_yong.current) return
      lie_biao_yin_yong.current?.setList(jie_guo.list, true)
      lie_biao_yin_yong.current?.setStatus(songlistState.listDetailInfo.maxPage <= ye_ma ? 'end' : 'idle')
    }).catch(() => {
      if (songlistState.listDetailInfo.list.length && ye_ma == 1) clearListDetail()
      lie_biao_yin_yong.current?.setStatus('error')
    })
  }

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const tou_bu = useMemo(() => <Header ref={tou_bu_yin_yong} componentId={zu_jian_biao_shi} />, [])

  return <OnlineList
    ref={lie_biao_yin_yong}
    onPlayList={chu_li_bo_fang_lie_biao}
    onRefresh={chu_li_shua_xin}
    onLoadMore={chu_li_jia_zai_geng_duo}
    ListHeaderComponent={tou_bu}
    // progressViewOffset={}
   />
})


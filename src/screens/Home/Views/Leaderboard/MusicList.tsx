import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react'
import OnlineList, { type OnlineListType, type OnlineListProps } from '@/components/OnlineList'
import { getBoardsList, getListDetail, setListDetail, setListDetailInfo } from '@/core/leaderboard'
import boardState from '@/store/leaderboard/state'
import { handlePlay } from './listAction'

export interface MusicListType { loadList: (source: LX.OnlineSource, listId: string, refresh?: boolean) => void }
export default forwardRef<MusicListType, {}>((shu_xing, yin_yong) => {
  const lie_biao_yin_yong = useRef<OnlineListType>(null)
  const bian_liang_generation = useRef(0)
  const xuan_zhong = useRef('')
  const bian_liang_busy = useRef(false)
  const jia_zai = async(biao_shi_2: string, ye_ma: number, shua_xin_2: boolean, zhui_jia: boolean) => {
    const qing_qiu = ++bian_liang_generation.current
    bian_liang_busy.current = true
    lie_biao_yin_yong.current?.setStatus(shua_xin_2 ? 'refreshing' : 'loading')
    try {
      if (shua_xin_2) await getBoardsList(biao_shi_2.startsWith('tx__') ? 'tx' : 'wy', true)
      const xiang_qing = await getListDetail(biao_shi_2, ye_ma, shua_xin_2)
      if (qing_qiu != bian_liang_generation.current || xuan_zhong.current != biao_shi_2) return
      const jie_guo = setListDetail(xiang_qing, biao_shi_2, ye_ma)
      lie_biao_yin_yong.current?.setList(jie_guo.list, zhui_jia)
      lie_biao_yin_yong.current?.setStatus(boardState.listDetailInfo.maxPage <= ye_ma ? 'end' : 'idle')
    } catch {
      if (qing_qiu == bian_liang_generation.current) lie_biao_yin_yong.current?.setStatus('error')
    } finally { if (qing_qiu == bian_liang_generation.current) bian_liang_busy.current = false }
  }
  useImperativeHandle(yin_yong, () => ({
    loadList(lai_yuan, biao_shi, shua_xin = false) {
      xuan_zhong.current = biao_shi
      lie_biao_yin_yong.current?.setList([])
      setListDetailInfo(biao_shi)
      void jia_zai(biao_shi, 1, shua_xin, false)
    },
  }), [])
  useEffect(() => () => { bian_liang_generation.current++ }, [])
  const chu_li_shua_xin: OnlineListProps['onRefresh'] = () => { if (xuan_zhong.current) void jia_zai(xuan_zhong.current, 1, true, false) }
  const chu_li_jia_zai_geng_duo: OnlineListProps['onLoadMore'] = () => {
    if (!xuan_zhong.current || bian_liang_busy.current) return
    void jia_zai(xuan_zhong.current, boardState.listDetailInfo.list.length ? boardState.listDetailInfo.page + 1 : 1, false, true)
  }
  return <OnlineList ref={lie_biao_yin_yong} onPlayList={suo_yin => { void handlePlay(xuan_zhong.current, boardState.listDetailInfo.list, suo_yin) }}
    onRefresh={chu_li_shua_xin} onLoadMore={chu_li_jia_zai_geng_duo} checkHomePagerIdle rowType="medium" />
})

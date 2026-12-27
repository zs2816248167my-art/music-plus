import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react'
import Songlist, { type SonglistProps, type SonglistType } from './components/Songlist'
import { setList, setListInfo } from '@/core/songlist'
import { createSonglistDiscovery } from '@/core/songlistDiscovery'
import songlistState from '@/store/songlist/state'
import { type Source } from '@/store/songlist/state'


export interface ListType {
  loadList: (source: Source, sortId: string, tagId: string, refresh?: boolean) => void
}

export default forwardRef<ListType, {}>((shu_xing, yin_yong) => {
  const lie_biao_yin_yong = useRef<SonglistType>(null)
  const shi_fou_yi_xie_zai_yin_yong = useRef(false)
  const bian_liang_generation = useRef(0)
  const fa_xian = useRef<ReturnType<typeof createSonglistDiscovery>>()
  fa_xian.current ??= createSonglistDiscovery()
  const jia_zai_zhong = useRef(false)
  useImperativeHandle(yin_yong, () => ({
    async loadList(lai_yuan, pai_xu_biao_shi, biao_qian_biao_shi, shua_xin = false) {
      const qing_qiu_3 = ++bian_liang_generation.current
      jia_zai_zhong.current = true
      const shang_yi = songlistState.listInfo
      const bao_liu_lie_biao = shang_yi.source == lai_yuan && shang_yi.sortId == pai_xu_biao_shi && shang_yi.tagId == biao_qian_biao_shi && shang_yi.list.length > 0
      if (bao_liu_lie_biao) lie_biao_yin_yong.current?.setStatus('refreshing')
      else {
        lie_biao_yin_yong.current?.setList([])
        lie_biao_yin_yong.current?.setStatus('loading')
        setListInfo(lai_yuan, biao_qian_biao_shi, pai_xu_biao_shi)
      }
      const ye_ma_3 = 1
      return fa_xian.current!.load(lai_yuan, biao_qian_biao_shi, pai_xu_biao_shi, ye_ma_3, shua_xin).then((xin_xi_3) => {
        if (qing_qiu_3 != bian_liang_generation.current || shi_fou_yi_xie_zai_yin_yong.current) return
        const jie_guo_3 = setList(xin_xi_3, biao_qian_biao_shi, pai_xu_biao_shi, ye_ma_3)
        if (shi_fou_yi_xie_zai_yin_yong.current) return
        requestAnimationFrame(() => {
          if (qing_qiu_3 != bian_liang_generation.current || shi_fou_yi_xie_zai_yin_yong.current) return
          lie_biao_yin_yong.current?.setList(jie_guo_3.list)
          lie_biao_yin_yong.current?.setStatus(songlistState.listInfo.maxPage <= ye_ma_3 ? 'end' : 'idle')
        })
      }).catch(() => {
        if (qing_qiu_3 != bian_liang_generation.current || shi_fou_yi_xie_zai_yin_yong.current) return
        lie_biao_yin_yong.current?.setStatus('error')
      }).finally(() => { if (qing_qiu_3 == bian_liang_generation.current) jia_zai_zhong.current = false })
    },
  }), [])

  useEffect(() => {
    shi_fou_yi_xie_zai_yin_yong.current = false
    return () => {
      shi_fou_yi_xie_zai_yin_yong.current = true
      fa_xian.current?.cancel()
    }
  }, [])


  const chu_li_shua_xin: SonglistProps['onRefresh'] = () => {
    const qing_qiu_2 = ++bian_liang_generation.current
    jia_zai_zhong.current = true
    const xuan_qu_2 = { ...songlistState.listInfo }
    const ye_ma_2 = 1
    lie_biao_yin_yong.current?.setStatus('refreshing')
    fa_xian.current!.load(xuan_qu_2.source, xuan_qu_2.tagId, xuan_qu_2.sortId, ye_ma_2, true).then((xin_xi_2) => {
      if (qing_qiu_2 != bian_liang_generation.current || shi_fou_yi_xie_zai_yin_yong.current) return
      const jie_guo_2 = setList(xin_xi_2, xuan_qu_2.tagId, xuan_qu_2.sortId, ye_ma_2)
      if (shi_fou_yi_xie_zai_yin_yong.current) return
      lie_biao_yin_yong.current?.setList(jie_guo_2.list)
      lie_biao_yin_yong.current?.setStatus(songlistState.listInfo.maxPage <= ye_ma_2 ? 'end' : 'idle')
    }).catch(() => {
      if (qing_qiu_2 != bian_liang_generation.current || shi_fou_yi_xie_zai_yin_yong.current) return
      lie_biao_yin_yong.current?.setStatus('error')
    }).finally(() => { if (qing_qiu_2 == bian_liang_generation.current) jia_zai_zhong.current = false })
  }
  const chu_li_jia_zai_geng_duo: SonglistProps['onLoadMore'] = () => {
    if (jia_zai_zhong.current) return
    jia_zai_zhong.current = true
    const qing_qiu = bian_liang_generation.current
    const xuan_qu = { ...songlistState.listInfo }
    lie_biao_yin_yong.current?.setStatus('loading')
    const ye_ma = songlistState.listInfo.list.length ? songlistState.listInfo.page + 1 : 1
    fa_xian.current!.load(xuan_qu.source, xuan_qu.tagId, xuan_qu.sortId, ye_ma).then((xin_xi) => {
      if (qing_qiu != bian_liang_generation.current || shi_fou_yi_xie_zai_yin_yong.current) return
      const jie_guo = setList(xin_xi, xuan_qu.tagId, xuan_qu.sortId, ye_ma)
      if (shi_fou_yi_xie_zai_yin_yong.current) return
      lie_biao_yin_yong.current?.setList(jie_guo.list)
      lie_biao_yin_yong.current?.setStatus(songlistState.listInfo.maxPage <= ye_ma ? 'end' : 'idle')
    }).catch(() => {
      if (qing_qiu != bian_liang_generation.current || shi_fou_yi_xie_zai_yin_yong.current) return
      lie_biao_yin_yong.current?.setStatus('error')
    }).finally(() => { if (qing_qiu == bian_liang_generation.current) jia_zai_zhong.current = false })
  }

  return <Songlist
    ref={lie_biao_yin_yong}
    onRefresh={chu_li_shua_xin}
    onLoadMore={chu_li_jia_zai_geng_duo}
   />
})


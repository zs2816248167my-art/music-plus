import { useCallback, useEffect, useRef, useState } from 'react'

interface Page<T> { list: T[], more: boolean, nextOffset?: number }
// Each screen owns its requests; stale results cannot replace a refreshed list.
export default function usePagedContent<T extends { id: string }, P extends Page<T>>(la_qu_ye_ma: (offset: number) => Promise<P>, jia_zai_quan_bu = false) {
  const [lie_biao, ji_he_lie_biao] = useState<T[]>([])
  const [shou_ge_ye_ma, ji_he_shou_ge_ye_ma] = useState<P>()
  const [jia_zai_zhong, ji_he_jia_zai_zhong] = useState(true)
  const [shua_xin_zhong, ji_he_shua_xin_zhong] = useState(false)
  const [cuo_wu_2, ji_he_cuo_wu] = useState('')
  const zhuang_tai = useRef({ generation: 0, pending: false, more: false, offset: 0 })
  const jia_zai = useCallback(async(chong_zhi = false, shua_xin = false) => {
    const dang_qian_2 = zhuang_tai.current
    if (!chong_zhi && (dang_qian_2.pending || !dang_qian_2.more)) return
    if (chong_zhi) dang_qian_2.generation++
    const bian_liang_generation = dang_qian_2.generation
    let pian_yi = chong_zhi ? 0 : dang_qian_2.offset
    dang_qian_2.pending = true
    ji_he_cuo_wu(''); ji_he_jia_zai_zhong(true); ji_he_shua_xin_zhong(shua_xin)
    try {
      let ti_huan = chong_zhi
      do {
        const ye_ma = await la_qu_ye_ma(pian_yi)
        if (zhuang_tai.current.generation != bian_liang_generation) return
        dang_qian_2.offset = ye_ma.nextOffset ?? pian_yi + ye_ma.list.length
        dang_qian_2.more = ye_ma.more && dang_qian_2.offset > pian_yi
        if (ti_huan) ji_he_shou_ge_ye_ma(ye_ma)
        const qing_kong = ti_huan
        ji_he_lie_biao(shang_yi => [...new Map((qing_kong ? ye_ma.list : [...shang_yi, ...ye_ma.list]).map(tiao_mu => [tiao_mu.id, tiao_mu])).values()])
        ti_huan = false
        pian_yi = dang_qian_2.offset
        if (!jia_zai_quan_bu) break
      } while (dang_qian_2.more)
    } catch (cuo_wu) {
      if (zhuang_tai.current.generation == bian_liang_generation) ji_he_cuo_wu(cuo_wu instanceof Error ? cuo_wu.message : '加载失败，请重试')
    } finally {
      if (zhuang_tai.current.generation == bian_liang_generation) { dang_qian_2.pending = false; ji_he_jia_zai_zhong(false); ji_he_shua_xin_zhong(false) }
    }
  }, [la_qu_ye_ma, jia_zai_quan_bu])
  useEffect(() => {
    const dang_qian = zhuang_tai.current
    ji_he_lie_biao([]); ji_he_shou_ge_ye_ma(undefined)
    void jia_zai(true)
    return () => { dang_qian.generation++ }
  }, [jia_zai])
  return { list: lie_biao, firstPage: shou_ge_ye_ma, loading: jia_zai_zhong, refreshing: shua_xin_zhong, error: cuo_wu_2, more: zhuang_tai.current.more, loadMore: () => { if (!cuo_wu_2) void jia_zai() }, retry: () => { void jia_zai(!lie_biao.length) }, refresh: () => { void jia_zai(true, true) } }
}

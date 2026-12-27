import { useEffect, useRef, useState } from 'react'
import { AppState, View } from 'react-native'
import MusicList, { type MusicListType } from '../MusicList'
import { getLeaderboardSetting, saveLeaderboardSetting } from '@/utils/data'
import HeaderBar, { type HeaderBarType } from './HeaderBar'
import BoardsList, { type BoardsListType } from '../BoardsList'
import commonState from '@/store/common/state'
import { getBoardsList } from '@/core/leaderboard'
import { animateLayoutChange } from '@/components/common/InlineOptions'
import { handleCollect, handlePlay } from '../listAction'
import boardState from '@/store/leaderboard/state'
import { toast } from '@/utils/tools'

const shua_xin_shi_chang = 5 * 60_000
export default () => {
  const [bian_liang_expanded, ji_he_bian_liang_expanded] = useState(false)
  const yin_yue_lie_biao = useRef<MusicListType>(null)
  const bang_dan_lie_biao = useRef<BoardsListType>(null)
  const tou_bu = useRef<HeaderBarType>(null)
  const xuan_qu = useRef<{ source: LX.OnlineSource, id: string }>({ source: 'wy', id: 'wy__3778678' })
  const bian_liang_generation = useRef(0)
  const mo_wei_shua_xin = useRef(0)
  const bian_liang_initialized = useRef(false)
  const qu_xiao_qing_qiu_zu = () => { bian_liang_generation.current++ }

  const jia_zai_lai_yuan = async(lai_yuan_4: LX.OnlineSource, bian_liang_preferred?: string) => {
    const qing_qiu = ++bian_liang_generation.current
    tou_bu.current?.setBound(lai_yuan_4, bian_liang_preferred ?? '', '同步中…')
    try {
      const lie_biao = await getBoardsList(lai_yuan_4, true)
      if (qing_qiu != bian_liang_generation.current) return
      const bang_dan = lie_biao.find(tiao_mu_4 => tiao_mu_4.id == bian_liang_preferred) ?? lie_biao.find(tiao_mu_3 => tiao_mu_3.id == (lai_yuan_4 == 'tx' ? 'tx__26' : 'wy__3778678')) ?? lie_biao[0]
      if (!bang_dan) throw new Error('空榜单')
      xuan_qu.current = { source: lai_yuan_4, id: bang_dan.id }
      bian_liang_initialized.current = true
      bang_dan_lie_biao.current?.setList(lie_biao, bang_dan.id)
      tou_bu.current?.setBound(lai_yuan_4, bang_dan.id, bang_dan.name)
      void saveLeaderboardSetting({ source: lai_yuan_4, boardId: bang_dan.id })
      mo_wei_shua_xin.current = Date.now()
      yin_yue_lie_biao.current?.loadList(lai_yuan_4, bang_dan.id, true)
    } catch {
      if (qing_qiu != bian_liang_generation.current) return
      const shang_yi = xuan_qu.current
      toast('榜单同步失败，请检查网络后重试')
      if (!bian_liang_initialized.current) {
        const biao_shi_5 = bian_liang_preferred?.startsWith(`${lai_yuan_4}__`) ? bian_liang_preferred : lai_yuan_4 == 'tx' ? 'tx__26' : 'wy__3778678'
        xuan_qu.current = { source: lai_yuan_4, id: biao_shi_5 }
        tou_bu.current?.setBound(lai_yuan_4, biao_shi_5, '同步失败，点击重试')
        yin_yue_lie_biao.current?.loadList(lai_yuan_4, biao_shi_5, true)
      } else tou_bu.current?.setBound(shang_yi.source, shang_yi.id, boardState.boards[shang_yi.source]?.list.find(tiao_mu_2 => tiao_mu_2.id == shang_yi.id)?.name ?? '下拉重试')
    }
  }
  const shua_xin_bian_liang_if_ke_jian = () => {
    if (commonState.navActiveId != 'nav_top' || AppState.currentState != 'active') return
    if (Date.now() - mo_wei_shua_xin.current < shua_xin_shi_chang) return
    void jia_zai_lai_yuan(xuan_qu.current.source, xuan_qu.current.id)
  }
  useEffect(() => {
    let yi_gua_zai = true
    void getLeaderboardSetting().then(({ source: lai_yuan_3, boardId: bang_dan_biao_shi }) => {
      if (yi_gua_zai) void jia_zai_lai_yuan(lai_yuan_3 == 'tx' ? 'tx' : 'wy', bang_dan_biao_shi)
    })
    const xiang_ying_dao_hang = (biao_shi_4: string) => { if (biao_shi_4 == 'nav_top') shua_xin_bian_liang_if_ke_jian() }
    global.state_event.on('navActiveIdUpdated', xiang_ying_dao_hang)
    const ying_yong = AppState.addEventListener('change', zhuang_tai => { if (zhuang_tai == 'active') shua_xin_bian_liang_if_ke_jian() })
    const ding_shi_qi = setInterval(shua_xin_bian_liang_if_ke_jian, shua_xin_shi_chang)
    return () => { yi_gua_zai = false; qu_xiao_qing_qiu_zu(); clearInterval(ding_shi_qi); ying_yong.remove(); global.state_event.off('navActiveIdUpdated', xiang_ying_dao_hang) }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const xuan_ze_bang_dan = (biao_shi_3: string) => {
    const lai_yuan_2 = xuan_qu.current.source
    xuan_qu.current.id = biao_shi_3
    tou_bu.current?.setBound(lai_yuan_2, biao_shi_3, boardState.boards[lai_yuan_2]?.list.find(tiao_mu => tiao_mu.id == biao_shi_3)?.name ?? '')
    void saveLeaderboardSetting({ source: lai_yuan_2, boardId: biao_shi_3 })
    yin_yue_lie_biao.current?.loadList(lai_yuan_2, biao_shi_3, true)
    animateLayoutChange(); ji_he_bian_liang_expanded(false)
  }
  return <View style={{ flex: 1 }}>
    <HeaderBar expanded={bian_liang_expanded} ref={tou_bu} onShowBound={() => { if (bian_liang_initialized.current) { animateLayoutChange(); ji_he_bian_liang_expanded(shu_zhi => !shu_zhi) } else void jia_zai_lai_yuan(xuan_qu.current.source, xuan_qu.current.id) }} onSourceChange={lai_yuan => { animateLayoutChange(); ji_he_bian_liang_expanded(false); void jia_zai_lai_yuan(lai_yuan) }} />
    <View style={{ height: bian_liang_expanded ? 240 : 0, overflow: 'hidden' }}>
      <BoardsList ref={bang_dan_lie_biao} onBoundChange={xuan_ze_bang_dan}
        onPlay={biao_shi_2 => { void handlePlay(biao_shi_2, biao_shi_2 == boardState.listDetailInfo.id ? boardState.listDetailInfo.list : []) }}
        onCollect={(biao_shi, ming_cheng) => { void handleCollect(biao_shi, ming_cheng, xuan_qu.current.source) }} />
    </View>
    <MusicList ref={yin_yue_lie_biao} />
  </View>
}

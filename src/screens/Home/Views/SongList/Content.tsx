import { getSongListSetting, saveSongListSetting } from '@/utils/data'
import { useEffect, useRef, useState } from 'react'
import { AppState, DeviceEventEmitter, StyleSheet, View } from 'react-native'
import commonState from '@/store/common/state'

// import List from './List/List'
import HeaderBar, { type HeaderBarProps, type HeaderBarType } from './HeaderBar'
import songlistState, { type InitState, type SortInfo } from '@/store/songlist/state'
import List, { type ListType } from './List'
import TagList from './TagList'
import { animateLayoutChange } from '@/components/common/InlineOptions'


interface SonglistInfo {
  source: InitState['sources'][number]
  sortId: SortInfo['id']
  tagId: string
}

export default () => {
  const [bian_liang_expanded, ji_he_bian_liang_expanded] = useState(false)
  useEffect(() => {
    const xian_shi = () => { animateLayoutChange(); ji_he_bian_liang_expanded(shu_zhi => !shu_zhi) }
    const yin_cang = () => { animateLayoutChange(); ji_he_bian_liang_expanded(false) }
    global.app_event.on('showSonglistTagList', xian_shi)
    global.app_event.on('hideSonglistTagList', yin_cang)
    return () => { global.app_event.off('showSonglistTagList', xian_shi); global.app_event.off('hideSonglistTagList', yin_cang) }
  }, [])
  const tou_bu_lan_yin_yong = useRef<HeaderBarType>(null)
  const lie_biao_yin_yong = useRef<ListType>(null)
  const ge_dan_xin_xi = useRef<SonglistInfo>({ source: 'wy', sortId: 'hot', tagId: '' })
  const mo_wei_shua_xin = useRef(0)

  useEffect(() => {
    let ji_huo = true
    void getSongListSetting().then(xin_xi_2 => {
      if (!ji_huo) return
      ge_dan_xin_xi.current.source = xin_xi_2.source
      ge_dan_xin_xi.current.sortId = xin_xi_2.sortId
      ge_dan_xin_xi.current.tagId = xin_xi_2.tagId
      tou_bu_lan_yin_yong.current?.setSource(xin_xi_2.source, xin_xi_2.sortId, xin_xi_2.tagName, xin_xi_2.tagId)
      lie_biao_yin_yong.current?.loadList(xin_xi_2.source, xin_xi_2.sortId, xin_xi_2.tagId, true)
      mo_wei_shua_xin.current = Date.now()
    })
    const shua_xin = () => {
      if (commonState.navActiveId != 'nav_songlist' || AppState.currentState != 'active' || Date.now() - mo_wei_shua_xin.current < 300_000) return
      const xin_xi = ge_dan_xin_xi.current
      lie_biao_yin_yong.current?.loadList(xin_xi.source, xin_xi.sortId, xin_xi.tagId, true)
      mo_wei_shua_xin.current = Date.now()
    }
    const dao_hang = (biao_shi_3: string) => { if (biao_shi_3 == 'nav_songlist') shua_xin() }
    global.state_event.on('navActiveIdUpdated', dao_hang)
    const ying_yong = AppState.addEventListener('change', zhuang_tai => { if (zhuang_tai == 'active') shua_xin() })
    const ding_shi_qi = setInterval(shua_xin, 300_000)
    return () => { ji_huo = false; clearInterval(ding_shi_qi); ying_yong.remove(); global.state_event.off('navActiveIdUpdated', dao_hang) }
  }, [])

  const chu_li_pai_xu_bian_geng: HeaderBarProps['onSortChange'] = (biao_shi_2) => {
    ge_dan_xin_xi.current.sortId = biao_shi_2
    void saveSongListSetting({ sortId: biao_shi_2 })
    lie_biao_yin_yong.current?.loadList(ge_dan_xin_xi.current.source, biao_shi_2, ge_dan_xin_xi.current.tagId)
  }

  const chu_li_biao_qian_bian_geng: HeaderBarProps['onTagChange'] = (ming_cheng, biao_shi) => {
    ge_dan_xin_xi.current.tagId = biao_shi
    void saveSongListSetting({ tagName: ming_cheng, tagId: biao_shi })
    lie_biao_yin_yong.current?.loadList(ge_dan_xin_xi.current.source, ge_dan_xin_xi.current.sortId, biao_shi)
  }

  const chu_li_lai_yuan_bian_geng: HeaderBarProps['onSourceChange'] = (lai_yuan) => {
    animateLayoutChange(); ji_he_bian_liang_expanded(false)
    ge_dan_xin_xi.current.source = lai_yuan
    ge_dan_xin_xi.current.tagId = ''
    ge_dan_xin_xi.current.sortId = songlistState.sortList[lai_yuan]![0].id
    void saveSongListSetting({ sortId: ge_dan_xin_xi.current.sortId, source: lai_yuan, tagId: '', tagName: '' }).then(() => { DeviceEventEmitter.emit('lx_discoveryPlatformChanged') })
    tou_bu_lan_yin_yong.current?.setSource(lai_yuan, ge_dan_xin_xi.current.sortId, '', ge_dan_xin_xi.current.tagId)
    lie_biao_yin_yong.current?.loadList(lai_yuan, ge_dan_xin_xi.current.sortId, ge_dan_xin_xi.current.tagId, true)
    mo_wei_shua_xin.current = Date.now()
  }

  return (
    <View style={yang_shi.container}>
      <HeaderBar
        ref={tou_bu_lan_yin_yong}
        expanded={bian_liang_expanded}
        onSortChange={chu_li_pai_xu_bian_geng}
        onTagChange={chu_li_biao_qian_bian_geng}
        onSourceChange={chu_li_lai_yuan_bian_geng}
      />
      <View style={{ height: bian_liang_expanded ? 240 : 0, overflow: 'hidden' }}><TagList /></View>
      <List ref={lie_biao_yin_yong} />
    </View>
  )
}

const yang_shi = StyleSheet.create({
  container: {
    position: 'relative',
    flex: 1,
  },
})


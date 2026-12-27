import { useCallback, useRef } from 'react'

import listState from '@/store/list/state'
import ListMenu, { type ListMenuType, type Position, type SelectInfo } from './ListMenu'
import { clearMusicUrl, handleDislikeMusic, handlePlay, handlePlayLater, handleRemove, handleShare, handleShowMusicSourceDetail, handleUpdateMusicInfo, handleUpdateMusicPosition } from './listAction'
import List, { type ListType } from './List'
import ListMusicAdd, { type MusicAddModalType as ListMusicAddType } from '@/components/MusicAddModal'
import ListMusicMultiAdd, { type MusicMultiAddModalType as ListAddMultiType } from '@/components/MusicMultiAddModal'
import { createStyle } from '@/utils/tools'
import { type LayoutChangeEvent, View } from 'react-native'
import ActiveList, { type ActiveListType } from './ActiveList'
import MultipleModeBar, { type SelectMode, type MultipleModeBarType } from './MultipleModeBar'
import ListSearchBar, { type ListSearchBarType } from './ListSearchBar'
import ListMusicSearch, { type ListMusicSearchType } from './ListMusicSearch'
import MusicPositionModal, { type MusicPositionModalType } from './MusicPositionModal'
import MetadataEditModal, { type MetadataEditType, type MetadataEditProps } from '@/components/MetadataEditModal'
import MusicToggleModal, { type MusicToggleModalType } from './MusicToggleModal'


export default () => {
  // const t = useI18n()
  const ji_huo_lie_biao_yin_yong = useRef<ActiveListType>(null)
  const lie_biao_yin_yue_sou_suo_yin_yong = useRef<ListMusicSearchType>(null)
  const lie_biao_yin_yong = useRef<ListType>(null)
  const bian_liang_multiple_mo_shi_lan_yin_yong = useRef<MultipleModeBarType>(null)
  const lie_biao_sou_suo_lan_yin_yong = useRef<ListSearchBarType>(null)
  const lie_biao_yin_yue_tian_jia_yin_yong = useRef<ListMusicAddType>(null)
  const lie_biao_yin_yue_duo_xiang_tian_jia_yin_yong = useRef<ListAddMultiType>(null)
  const yin_yue_wei_zhi_dan_chuang_yin_yong = useRef<MusicPositionModalType>(null)
  const yuan_shu_ju_bian_ji_lei_xing_yin_yong = useRef<MetadataEditType>(null)
  const lie_biao_cai_dan_yin_yong = useRef<ListMenuType>(null)
  const yin_yue_qie_huan_dan_chuang_yin_yong = useRef<MusicToggleModalType>(null)
  const bu_ju_gao_du_yin_yong = useRef<number>(0)
  const shi_fou_xian_shi_bian_liang_multiple_mo_shi_lan = useRef(false)
  const shi_fou_xian_shi_sou_suo_lan_mo_shi_lan = useRef(false)
  const xuan_zhong_xin_xi_yin_yong = useRef<SelectInfo>()
  // console.log('render index list')

  const bian_liang_hancel_duo_xiang_xuan_ze = useCallback(() => {
    if (shi_fou_xian_shi_sou_suo_lan_mo_shi_lan.current) {
      bian_liang_multiple_mo_shi_lan_yin_yong.current?.setVisibleBar(false)
    } else ji_huo_lie_biao_yin_yong.current?.setVisibleBar(false)
    shi_fou_xian_shi_bian_liang_multiple_mo_shi_lan.current = true
    bian_liang_multiple_mo_shi_lan_yin_yong.current?.show()
    lie_biao_yin_yong.current?.setIsMultiSelectMode(true)
  }, [])
  const bian_liang_hancel_tui_chu_xuan_ze = useCallback(() => {
    if (shi_fou_xian_shi_sou_suo_lan_mo_shi_lan.current) {
      bian_liang_multiple_mo_shi_lan_yin_yong.current?.setVisibleBar(true)
    } else ji_huo_lie_biao_yin_yong.current?.setVisibleBar(true)
    // console.log('hancelExitSelect', isShowSearchBarModeBar.current)
    bian_liang_multiple_mo_shi_lan_yin_yong.current?.exitSelectMode()
    lie_biao_yin_yong.current?.setIsMultiSelectMode(false)
    shi_fou_xian_shi_bian_liang_multiple_mo_shi_lan.current = false
  }, [])
  const bian_liang_hancel_qie_huan_xuan_ze_mo_shi = useCallback((mo_shi: SelectMode) => {
    bian_liang_multiple_mo_shi_lan_yin_yong.current?.setSwitchMode(mo_shi)
    lie_biao_yin_yong.current?.setSelectMode(mo_shi)
  }, [])
  const bian_liang_hancel_gun_dong_mu_biao_ding_bu = useCallback(() => {
    lie_biao_yin_yong.current?.scrollToTop()
  }, [])

  const xian_shi_cai_dan = useCallback((yin_yue_xin_xi: LX.Music.MusicInfo, suo_yin: number, wei_zhi: Position) => {
    lie_biao_cai_dan_yin_yong.current?.show({
      musicInfo: yin_yue_xin_xi,
      index: suo_yin,
      listId: listState.activeListId,
      single: false,
      selectedList: lie_biao_yin_yong.current!.getSelectedList(),
    }, wei_zhi)
  }, [])
  const chu_li_xian_shi_sou_suo = useCallback(() => {
    shi_fou_xian_shi_sou_suo_lan_mo_shi_lan.current = true
    if (shi_fou_xian_shi_bian_liang_multiple_mo_shi_lan.current) {
      bian_liang_multiple_mo_shi_lan_yin_yong.current?.setVisibleBar(false)
    } else ji_huo_lie_biao_yin_yong.current?.setVisibleBar(false)
    lie_biao_sou_suo_lan_yin_yong.current?.show()
  }, [])
  const chu_li_tui_chu_sou_suo = useCallback(() => {
    shi_fou_xian_shi_sou_suo_lan_mo_shi_lan.current = false
    lie_biao_yin_yue_sou_suo_yin_yong.current?.hide()
    lie_biao_sou_suo_lan_yin_yong.current?.hide()
    // console.log('handleExitSearch', isShowMultipleModeBar.current)
    if (shi_fou_xian_shi_bian_liang_multiple_mo_shi_lan.current) {
      bian_liang_multiple_mo_shi_lan_yin_yong.current?.setVisibleBar(true)
    } else ji_huo_lie_biao_yin_yong.current?.setVisibleBar(true)
  }, [])
  const chu_li_gun_dong_mu_biao_xin_xi = useCallback((xin_xi_15: LX.Music.MusicInfo) => {
    lie_biao_yin_yong.current?.scrollToInfo(xin_xi_15)
    chu_li_tui_chu_sou_suo()
  }, [chu_li_tui_chu_sou_suo])
  const xiang_ying_bu_ju = useCallback((shi_jian: LayoutChangeEvent) => {
    bu_ju_gao_du_yin_yong.current = shi_jian.nativeEvent.layout.height
  }, [])

  const chu_li_tian_jia_yin_yue = useCallback((xin_xi_14: SelectInfo) => {
    if (xin_xi_14.selectedList.length) {
      lie_biao_yin_yue_duo_xiang_tian_jia_yin_yong.current?.show({ selectedList: xin_xi_14.selectedList, listId: xin_xi_14.listId, isMove: false })
    } else {
      lie_biao_yin_yue_tian_jia_yin_yong.current?.show({ musicInfo: xin_xi_14.musicInfo, listId: xin_xi_14.listId, isMove: false })
    }
  }, [])
  const chu_li_yi_dong_yin_yue = useCallback((xin_xi_13: SelectInfo) => {
    if (xin_xi_13.selectedList.length) {
      lie_biao_yin_yue_duo_xiang_tian_jia_yin_yong.current?.show({ selectedList: xin_xi_13.selectedList, listId: xin_xi_13.listId, isMove: true })
    } else {
      lie_biao_yin_yue_tian_jia_yin_yong.current?.show({ musicInfo: xin_xi_13.musicInfo, listId: xin_xi_13.listId, isMove: true })
    }
  }, [])
  const chu_li_bian_ji_yuan_shu_ju = useCallback((xin_xi_12: SelectInfo) => {
    if (xin_xi_12.musicInfo.source != 'local') return
    xuan_zhong_xin_xi_yin_yong.current = xin_xi_12
    yuan_shu_ju_bian_ji_lei_xing_yin_yong.current?.show(xin_xi_12.musicInfo.meta.filePath)
  }, [])
  const chu_li_geng_xin_yuan_shu_ju = useCallback<MetadataEditProps['onUpdate']>((xin_xi_11) => {
    if (!xuan_zhong_xin_xi_yin_yong.current || xuan_zhong_xin_xi_yin_yong.current.musicInfo.source != 'local') return
    handleUpdateMusicInfo(xuan_zhong_xin_xi_yin_yong.current.listId, xuan_zhong_xin_xi_yin_yong.current.musicInfo, xin_xi_11)
  }, [])


  return (
    <View style={yang_shi.container}>
      <View style={{ zIndex: 2 }}>
        <ActiveList ref={ji_huo_lie_biao_yin_yong} onShowSearchBar={chu_li_xian_shi_sou_suo} onScrollToTop={bian_liang_hancel_gun_dong_mu_biao_ding_bu} />
        <MultipleModeBar
          ref={bian_liang_multiple_mo_shi_lan_yin_yong}
          onSwitchMode={bian_liang_hancel_qie_huan_xuan_ze_mo_shi}
          onSelectAll={shi_fou_quan_bu_2 => lie_biao_yin_yong.current?.selectAll(shi_fou_quan_bu_2)}
          onExitSelectMode={bian_liang_hancel_tui_chu_xuan_ze}
        />
        <ListSearchBar
          ref={lie_biao_sou_suo_lan_yin_yong}
          onSearch={guan_jian_ci => lie_biao_yin_yue_sou_suo_yin_yong.current?.search(guan_jian_ci, bu_ju_gao_du_yin_yong.current)}
          onExitSearch={chu_li_tui_chu_sou_suo}
        />
      </View>
      <View style={{ flex: 1 }} onLayout={xiang_ying_bu_ju}>
        <List
          ref={lie_biao_yin_yong}
          onShowMenu={xian_shi_cai_dan}
          onMuiltSelectMode={bian_liang_hancel_duo_xiang_xuan_ze}
          onSelectAll={shi_fou_quan_bu => bian_liang_multiple_mo_shi_lan_yin_yong.current?.setIsSelectAll(shi_fou_quan_bu)}
        />
        <ListMusicSearch
          ref={lie_biao_yin_yue_sou_suo_yin_yong}
          onScrollToInfo={chu_li_gun_dong_mu_biao_xin_xi}
        />
      </View>
      <ListMusicAdd ref={lie_biao_yin_yue_tian_jia_yin_yong} onAdded={bian_liang_hancel_tui_chu_xuan_ze} />
      <ListMusicMultiAdd ref={lie_biao_yin_yue_duo_xiang_tian_jia_yin_yong} onAdded={bian_liang_hancel_tui_chu_xuan_ze} />
      <MusicPositionModal ref={yin_yue_wei_zhi_dan_chuang_yin_yong}
        onUpdatePosition={(xin_xi_10, bian_liang_postion) => { handleUpdateMusicPosition(bian_liang_postion, xin_xi_10.listId, xin_xi_10.musicInfo, xin_xi_10.selectedList, bian_liang_hancel_tui_chu_xuan_ze) }} />
      <ListMenu
        ref={lie_biao_cai_dan_yin_yong}
        onPlay={xin_xi_9 => { handlePlay(xin_xi_9.listId, xin_xi_9.index) }}
        onPlayLater={xin_xi_8 => { bian_liang_hancel_tui_chu_xuan_ze(); handlePlayLater(xin_xi_8.listId, xin_xi_8.musicInfo, xin_xi_8.selectedList, bian_liang_hancel_tui_chu_xuan_ze) }}
        onRemove={xin_xi_7 => { bian_liang_hancel_tui_chu_xuan_ze(); handleRemove(xin_xi_7.listId, xin_xi_7.musicInfo, xin_xi_7.selectedList, bian_liang_hancel_tui_chu_xuan_ze) }}
        onDislikeMusic={xin_xi_6 => { void handleDislikeMusic(xin_xi_6.musicInfo) }}
        onCopyName={xin_xi_5 => { handleShare(xin_xi_5.musicInfo) }}
        onMusicSourceDetail={xin_xi_4 => { void handleShowMusicSourceDetail(xin_xi_4.musicInfo) }}
        onAdd={chu_li_tian_jia_yin_yue}
        onMove={chu_li_yi_dong_yin_yue}
        onEditMetadata={chu_li_bian_ji_yuan_shu_ju}
        onChangePosition={xin_xi_3 => yin_yue_wei_zhi_dan_chuang_yin_yong.current?.show(xin_xi_3)}
        onToggleSource={xin_xi_2 => yin_yue_qie_huan_dan_chuang_yin_yong.current?.show(xin_xi_2)}
        onRemoveCache={xin_xi => { void clearMusicUrl(xin_xi.musicInfo) }}
      />
      <MetadataEditModal
        ref={yuan_shu_ju_bian_ji_lei_xing_yin_yong}
        onUpdate={chu_li_geng_xin_yuan_shu_ju}
      />
      <MusicToggleModal ref={yin_yue_qie_huan_dan_chuang_yin_yong} />
    </View>
  )
}


const yang_shi = createStyle({
  container: {
    flex: 1,
    flexDirection: 'column',
  },
})

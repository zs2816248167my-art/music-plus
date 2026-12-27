import { useRef, forwardRef, useImperativeHandle } from 'react'
import { View } from 'react-native'
// import LoadingMask, { LoadingMaskType } from '@/components/common/LoadingMask'
import List, { type ListProps, type ListType, type Status, type RowInfoType } from './List'
import ListMenu, { type ListMenuType, type Position, type SelectInfo } from './ListMenu'
import ListMusicMultiAdd, { type MusicMultiAddModalType as ListAddMultiType } from '@/components/MusicMultiAddModal'
import ListMusicAdd, { type MusicAddModalType as ListMusicAddType } from '@/components/MusicAddModal'
import MultipleModeBar, { type MultipleModeBarType, type SelectMode } from './MultipleModeBar'
import { clearMusicUrl, handleDislikeMusic, handlePlay, handlePlayLater, handleShare, handleShowMusicSourceDetail } from './listAction'
import { createStyle } from '@/utils/tools'

export interface OnlineListProps {
  onRefresh: ListProps['onRefresh']
  onLoadMore: ListProps['onLoadMore']
  onPlayList?: ListProps['onPlayList']
  progressViewOffset?: ListProps['progressViewOffset']
  ListHeaderComponent?: ListProps['ListHeaderComponent']
  checkHomePagerIdle?: boolean
  rowType?: RowInfoType
}
export interface OnlineListType {
  setList: (list: LX.Music.MusicInfoOnline[], isAppend?: boolean, showSource?: boolean) => void
  setStatus: (val: Status) => void
}

export default forwardRef<OnlineListType, OnlineListProps>(({
  onRefresh: xiang_ying_shua_xin,
  onLoadMore: xiang_ying_jia_zai_geng_duo,
  onPlayList: xiang_ying_bo_fang_lie_biao,
  progressViewOffset: jin_du_shi_tu_pian_yi,
  ListHeaderComponent,
  checkHomePagerIdle: jian_cha_bian_liang_home_bian = false,
  rowType: hang_lei_xing,
}, yin_yong) => {
  const lie_biao_yin_yong = useRef<ListType>(null)
  const bian_liang_multiple_mo_shi_lan_yin_yong = useRef<MultipleModeBarType>(null)
  const lie_biao_yin_yue_tian_jia_yin_yong = useRef<ListMusicAddType>(null)
  const lie_biao_yin_yue_duo_xiang_tian_jia_yin_yong = useRef<ListAddMultiType>(null)
  const lie_biao_cai_dan_yin_yong = useRef<ListMenuType>(null)
  // const loadingMaskRef = useRef<LoadingMaskType>(null)

  useImperativeHandle(yin_yong, () => ({
    setList(lie_biao, shi_fou_zhui_jia = false, xian_shi_lai_yuan = false) {
      lie_biao_yin_yong.current?.setList(lie_biao, shi_fou_zhui_jia, xian_shi_lai_yuan)
      bian_liang_multiple_mo_shi_lan_yin_yong.current?.setIsSelectAll(false)
    },
    setStatus(shu_zhi) {
      lie_biao_yin_yong.current?.setStatus(shu_zhi)
    },
  }))

  const bian_liang_hancel_duo_xiang_xuan_ze = () => {
    bian_liang_multiple_mo_shi_lan_yin_yong.current?.show()
    lie_biao_yin_yong.current?.setIsMultiSelectMode(true)
  }
  const bian_liang_hancel_qie_huan_xuan_ze_mo_shi = (mo_shi: SelectMode) => {
    bian_liang_multiple_mo_shi_lan_yin_yong.current?.setSwitchMode(mo_shi)
    lie_biao_yin_yong.current?.setSelectMode(mo_shi)
  }
  const bian_liang_hancel_tui_chu_xuan_ze = () => {
    bian_liang_multiple_mo_shi_lan_yin_yong.current?.exitSelectMode()
    lie_biao_yin_yong.current?.setIsMultiSelectMode(false)
  }

  const xian_shi_cai_dan = (yin_yue_xin_xi: LX.Music.MusicInfoOnline, suo_yin: number, wei_zhi: Position) => {
    lie_biao_cai_dan_yin_yong.current?.show({
      musicInfo: yin_yue_xin_xi,
      index: suo_yin,
      single: false,
      selectedList: lie_biao_yin_yong.current!.getSelectedList(),
    }, wei_zhi)
  }
  const chu_li_tian_jia_yin_yue = (xin_xi_7: SelectInfo) => {
    if (xin_xi_7.selectedList.length) {
      lie_biao_yin_yue_duo_xiang_tian_jia_yin_yong.current?.show({ selectedList: xin_xi_7.selectedList, listId: '', isMove: false })
    } else {
      lie_biao_yin_yue_tian_jia_yin_yong.current?.show({ musicInfo: xin_xi_7.musicInfo, listId: '', isMove: false })
    }
  }

  return (
    <View style={yang_shi.container}>
      <View style={{ flex: 1 }}>
        <List
          ref={lie_biao_yin_yong}
          onShowMenu={xian_shi_cai_dan}
          onMuiltSelectMode={bian_liang_hancel_duo_xiang_xuan_ze}
          onSelectAll={shi_fou_quan_bu_2 => bian_liang_multiple_mo_shi_lan_yin_yong.current?.setIsSelectAll(shi_fou_quan_bu_2)}
          onRefresh={xiang_ying_shua_xin}
          onLoadMore={xiang_ying_jia_zai_geng_duo}
          onPlayList={xiang_ying_bo_fang_lie_biao}
          progressViewOffset={jin_du_shi_tu_pian_yi}
          ListHeaderComponent={ListHeaderComponent}
          checkHomePagerIdle={jian_cha_bian_liang_home_bian}
          rowType={hang_lei_xing}
        />
        <MultipleModeBar
          ref={bian_liang_multiple_mo_shi_lan_yin_yong}
          onSwitchMode={bian_liang_hancel_qie_huan_xuan_ze_mo_shi}
          onSelectAll={shi_fou_quan_bu => lie_biao_yin_yong.current?.selectAll(shi_fou_quan_bu)}
          onExitSelectMode={bian_liang_hancel_tui_chu_xuan_ze}
        />
      </View>
      <ListMusicAdd ref={lie_biao_yin_yue_tian_jia_yin_yong} onAdded={() => { bian_liang_hancel_tui_chu_xuan_ze() }} />
      <ListMusicMultiAdd ref={lie_biao_yin_yue_duo_xiang_tian_jia_yin_yong} onAdded={() => { bian_liang_hancel_tui_chu_xuan_ze() }} />
      <ListMenu
        ref={lie_biao_cai_dan_yin_yong}
        onPlay={xin_xi_6 => { handlePlay(xin_xi_6.musicInfo) }}
        onPlayLater={xin_xi_5 => { bian_liang_hancel_tui_chu_xuan_ze(); handlePlayLater(xin_xi_5.musicInfo, xin_xi_5.selectedList, bian_liang_hancel_tui_chu_xuan_ze) }}
        onCopyName={xin_xi_4 => { handleShare(xin_xi_4.musicInfo) }}
        onAdd={chu_li_tian_jia_yin_yue}
        onMusicSourceDetail={xin_xi_3 => { void handleShowMusicSourceDetail(xin_xi_3.musicInfo) }}
        onRemoveCache={xin_xi_2 => { void clearMusicUrl(xin_xi_2.musicInfo) }}
        onDislikeMusic={xin_xi => { void handleDislikeMusic(xin_xi.musicInfo) }}
      />
      {/* <LoadingMask ref={loadingMaskRef} /> */}
    </View>
  )
})


const yang_shi = createStyle({
  container: {
    flex: 1,
    overflow: 'hidden',
  },
  list: {
    flex: 1,
  },
  exitMultipleModeBtn: {
    height: 40,
  },
})


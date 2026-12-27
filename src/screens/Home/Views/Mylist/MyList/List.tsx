import { memo, useEffect, useMemo, useRef } from 'react'
import { View, TouchableOpacity, FlatList, type NativeScrollEvent, type NativeSyntheticEvent, type FlatListProps } from 'react-native'

import { Icon } from '@/components/common/Icon'

import { useTheme } from '@/store/theme/hook'
import { useActiveListId, useListFetching, useMyList } from '@/store/list/hook'
import { createStyle } from '@/utils/tools'
import { LIST_SCROLL_POSITION_KEY, LIST_IDS } from '@/config/constant'
import { getListPosition, saveListPosition } from '@/utils/data'
import { setActiveList } from '@/core/list'
import Text from '@/components/common/Text'
import { type Position } from './ListMenu'
import { scaleSizeH } from '@/utils/pixelRatio'
import Loading from '@/components/common/Loading'

type FlatListType = FlatListProps<LX.List.MyListInfo>

const tiao_mu_gao_du = scaleSizeH(40)

const ListItem = memo(({ item: tiao_mu_6, index: suo_yin_4, activeId: ji_huo_biao_shi, onPress: xiang_ying_an_xia, onShowMenu: xiang_ying_xian_shi_cai_dan_2 }: {
  onPress: (item: LX.List.MyListInfo) => void
  index: number
  activeId: string
  item: LX.List.MyListInfo
  onShowMenu: (item: LX.List.MyListInfo, index: number, position: { x: number, y: number, w: number, h: number }) => void
}) => {
  const zhu_ti = useTheme()
  const geng_duo_an_niu_yin_yong = useRef<TouchableOpacity>(null)
  const la_qu_zhong = useListFetching(tiao_mu_6.id)

  const ji_huo = ji_huo_biao_shi == tiao_mu_6.id

  const chu_li_xian_shi_cai_dan = () => {
    if (geng_duo_an_niu_yin_yong.current?.measure) {
      geng_duo_an_niu_yin_yong.current.measure((bian_liang_fx, bian_liang_fy, kuan_du, gao_du, xiang_su, bian_liang_py) => {
        // console.log(fx, fy, width, height, px, py)
        xiang_ying_xian_shi_cai_dan_2(tiao_mu_6, suo_yin_4, { x: Math.ceil(xiang_su), y: Math.ceil(bian_liang_py), w: Math.ceil(kuan_du), h: Math.ceil(gao_du) })
      })
    }
  }

  const chu_li_an_xia = () => {
    xiang_ying_an_xia(tiao_mu_6)
  }

  return (
    <View style={{ ...yang_shi.listItem, height: tiao_mu_gao_du }}>
      {
        ji_huo
          ? <Icon style={yang_shi.listActiveIcon} name="chevron-right" size={12} color={zhu_ti['c-primary-font']} />
          : null
      }
      { la_qu_zhong ? <Loading color={ji_huo ? zhu_ti['c-primary-font'] : zhu_ti['c-font']} style={yang_shi.loading} /> : null }
      <TouchableOpacity style={yang_shi.listName} onPress={chu_li_an_xia}>
        <Text numberOfLines={1} color={ji_huo ? zhu_ti['c-primary-font'] : zhu_ti['c-font']}>{tiao_mu_6.name}</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={chu_li_xian_shi_cai_dan} ref={geng_duo_an_niu_yin_yong} style={yang_shi.listMoreBtn}>
        <Icon name="dots-vertical" color={zhu_ti['c-350']} size={12} />
      </TouchableOpacity>
    </View>
  )
}, (shang_yi_shu_xing, xia_yi_shu_xing) => {
  return !!(shang_yi_shu_xing.item === xia_yi_shu_xing.item &&
    shang_yi_shu_xing.index === xia_yi_shu_xing.index &&
    shang_yi_shu_xing.item.name == xia_yi_shu_xing.item.name &&
    shang_yi_shu_xing.activeId != xia_yi_shu_xing.item.id &&
    xia_yi_shu_xing.activeId != xia_yi_shu_xing.item.id
  )
})


export default ({ onShowMenu: xiang_ying_xian_shi_cai_dan }: {
  onShowMenu: (info: { listInfo: LX.List.MyListInfo, index: number }, position: Position) => void
}) => {
  const bian_liang_flat_lie_biao_yin_yong = useRef<FlatList>(null)
  const quan_bu = useMyList()
  const quan_bu_lie_biao = useMemo(() => quan_bu.filter(tiao_mu_5 => tiao_mu_5.id != LIST_IDS.DEFAULT), [quan_bu])
  const ji_huo_lie_biao_shi = useActiveListId()

  const chu_li_qie_huan_lie_biao = (tiao_mu_4: LX.List.MyListInfo) => {
    // setVisiblePanel(false)
    global.app_event.changeLoveListVisible(false)
    requestAnimationFrame(() => {
      setActiveList(tiao_mu_4.id)
    })
  }


  const chu_li_gun_dong = ({ nativeEvent: bian_liang_native_shi_jian }: NativeSyntheticEvent<NativeScrollEvent>) => {
    void saveListPosition(LIST_SCROLL_POSITION_KEY, bian_liang_native_shi_jian.contentOffset.y)
  }

  const xian_shi_cai_dan = (lie_biao_xin_xi: LX.List.MyListInfo, suo_yin_3: number, wei_zhi: Position) => {
    xiang_ying_xian_shi_cai_dan({ listInfo: lie_biao_xin_xi, index: quan_bu.findIndex(tiao_mu_3 => tiao_mu_3.id == lie_biao_xin_xi.id) }, wei_zhi)
  }

  useEffect(() => {
    void getListPosition(LIST_SCROLL_POSITION_KEY).then((pian_yi) => {
      bian_liang_flat_lie_biao_yin_yong.current?.scrollToOffset({ offset: pian_yi, animated: false })
    })
  }, [])

  const xuan_ran_tiao_mu: FlatListType['renderItem'] = ({ item: tiao_mu_2, index: suo_yin_2 }) => (
    <ListItem
      key={tiao_mu_2.id}
      item={tiao_mu_2}
      index={suo_yin_2}
      activeId={ji_huo_lie_biao_shi}
      onPress={chu_li_qie_huan_lie_biao}
      onShowMenu={xian_shi_cai_dan}
    />
  )
  const huo_qu_jian: FlatListType['keyExtractor'] = tiao_mu => tiao_mu.id
  const huo_qu_tiao_mu_bu_ju: FlatListType['getItemLayout'] = (shu_ju, suo_yin) => {
    return { length: tiao_mu_gao_du, offset: tiao_mu_gao_du * suo_yin, index: suo_yin }
  }

  return (
    <FlatList
      ref={bian_liang_flat_lie_biao_yin_yong}
      onScroll={chu_li_gun_dong}
      style={yang_shi.container}
      data={quan_bu_lie_biao}
      maxToRenderPerBatch={9}
      // updateCellsBatchingPeriod={80}
      windowSize={9}
      removeClippedSubviews={true}
      initialNumToRender={18}
      renderItem={xuan_ran_tiao_mu}
      keyExtractor={huo_qu_jian}
      // extraData={activeIndex}
      getItemLayout={huo_qu_tiao_mu_bu_ju}
    />
  )
}


const yang_shi = createStyle({
  container: {
    flexShrink: 1,
    flexGrow: 0,
  },
  // listContainer: {
  //   // borderBottomWidth: BorderWidths.normal2,
  // },

  listItem: {
    height: 'auto',
    flexDirection: 'row',
    alignItems: 'center',
    paddingRight: 5,
    paddingLeft: 5,
    // borderBottomWidth: BorderWidths.normal,
  },
  listActiveIcon: {
    // width: 18,
    marginLeft: 3,
    // paddingRight: 5,
    textAlign: 'center',
  },
  loading: {
    marginLeft: 5,
  },
  listName: {
    height: '100%',
    // height: 46,
    // paddingTop: 12,
    // paddingBottom: 12,
    justifyContent: 'center',
    flexGrow: 1,
    flexShrink: 1,
    paddingLeft: 5,
    // backgroundColor: 'rgba(0,0,0,0.1)',
  },
  // listNameText: {
  //   // height: 46,
  //   fontSize: 14,
  // },
  listMoreBtn: {
    height: '100%',
    width: 36,
    // height: 46,
    // paddingTop: 12,
    // paddingBottom: 12,
    justifyContent: 'center',
    alignItems: 'center',
    // backgroundColor: 'rgba(0,0,0,0.1)',
  },
})


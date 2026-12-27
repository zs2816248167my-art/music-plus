import { memo, useRef, useState } from 'react'
import { View, TouchableOpacity, FlatList, type FlatListProps } from 'react-native'

import { Icon } from '@/components/common/Icon'

import { useTheme } from '@/store/theme/hook'
import { createStyle } from '@/utils/tools'
import Text from '@/components/common/Text'
import { scaleSizeH } from '@/utils/pixelRatio'
import { SETTING_SCREENS, type SettingScreenIds } from '../Main'
import { useI18n } from '@/lang'

type FlatListType = FlatListProps<SettingScreenIds>

const tiao_mu_gao_du = scaleSizeH(40)

const ListItem = memo(({ id: biao_shi_2, activeId: ji_huo_biao_shi_2, onPress: xiang_ying_an_xia }: {
  onPress: (item: SettingScreenIds) => void
  activeId: string
  id: SettingScreenIds
}) => {
  const zhu_ti = useTheme()
  const fan_yi = useI18n()

  const ji_huo = ji_huo_biao_shi_2 == biao_shi_2

  const chu_li_an_xia = () => {
    xiang_ying_an_xia(biao_shi_2)
  }

  return (
    <View style={{ ...yang_shi.listItem, height: tiao_mu_gao_du }}>
      {
        ji_huo
          ? <Icon style={yang_shi.listActiveIcon} name="chevron-right" size={12} color={zhu_ti['c-primary-font']} />
          : null
      }
      <TouchableOpacity style={yang_shi.listName} onPress={chu_li_an_xia}>
        <Text numberOfLines={1} size={16} color={ji_huo ? zhu_ti['c-primary-font'] : zhu_ti['c-font']}>{fan_yi(`setting_${biao_shi_2}`)}</Text>
      </TouchableOpacity>
    </View>
  )
}, (shang_yi_shu_xing, xia_yi_shu_xing) => {
  return !!(shang_yi_shu_xing.id === xia_yi_shu_xing.id &&
    shang_yi_shu_xing.activeId != xia_yi_shu_xing.id &&
    xia_yi_shu_xing.activeId != xia_yi_shu_xing.id
  )
})


export default ({ onChangeId: xiang_ying_bian_geng_biao_shi }: {
  onChangeId: (id: SettingScreenIds) => void
}) => {
  const bian_liang_flat_lie_biao_yin_yong = useRef<FlatList>(null)
  const [ji_huo_biao_shi, ji_he_ji_huo_biao_shi] = useState(global.lx.settingActiveId)

  const chu_li_bian_geng_biao_shi = (biao_shi: SettingScreenIds) => {
    xiang_ying_bian_geng_biao_shi(biao_shi)
    ji_he_ji_huo_biao_shi(biao_shi)
    global.lx.settingActiveId = biao_shi
  }

  const xuan_ran_tiao_mu: FlatListType['renderItem'] = ({ item: tiao_mu_2, index: suo_yin_2 }) => (
    <ListItem
      key={tiao_mu_2}
      id={tiao_mu_2}
      activeId={ji_huo_biao_shi}
      onPress={chu_li_bian_geng_biao_shi}
    />
  )
  const huo_qu_jian: FlatListType['keyExtractor'] = tiao_mu => tiao_mu
  const huo_qu_tiao_mu_bu_ju: FlatListType['getItemLayout'] = (shu_ju, suo_yin) => {
    return { length: tiao_mu_gao_du, offset: tiao_mu_gao_du * suo_yin, index: suo_yin }
  }

  return (
    <FlatList
      ref={bian_liang_flat_lie_biao_yin_yong}
      style={yang_shi.container}
      data={SETTING_SCREENS}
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
    paddingRight: 10,
    paddingLeft: 10,
    // borderBottomWidth: BorderWidths.normal,
  },
  listActiveIcon: {
    // width: 18,
    marginLeft: 3,
    // paddingRight: 5,
    textAlign: 'center',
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
})


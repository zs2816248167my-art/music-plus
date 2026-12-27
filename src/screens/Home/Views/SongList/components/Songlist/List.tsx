import { useRef, useState, useMemo, forwardRef, useImperativeHandle } from 'react'
import { FlatList, View, RefreshControl, type FlatListProps } from 'react-native'

import ListItem from './ListItem'
// import { navigations } from '@/navigation'
import { type ListInfoItem } from '@/store/songlist/state'
import { useLayout } from '@/utils/hooks'
import { useTheme } from '@/store/theme/hook'
import { useI18n } from '@/lang'
import { scaleSizeW } from '@/utils/pixelRatio'
import { createStyle } from '@/utils/tools'
import Text from '@/components/common/Text'

type FlatListType = FlatListProps<ListInfoItem>

// const MAX_WIDTH = scaleSizeW(110)
const zui_xiao_kuan_du = scaleSizeW(110)
const jian_ju = scaleSizeW(20)

export interface ListProps {
  onRefresh: () => void
  onLoadMore: () => void
  onOpenDetail: (item: ListInfoItem, index: number) => void
}
export type Status = 'loading' | 'refreshing' | 'end' | 'error' | 'idle'

export interface ListType {
  setList: (list: ListInfoItem[], showSource?: boolean) => void
  setStatus: (val: Status) => void
}

export default forwardRef<ListType, ListProps>(({ onRefresh: xiang_ying_shua_xin, onLoadMore: xiang_ying_jia_zai_geng_duo_2, onOpenDetail: xiang_ying_da_kai_xiang_qing }, yin_yong) => {
  const bian_liang_flat_lie_biao_yin_yong = useRef<FlatList>(null)
  const [dang_qian_lie_biao, ji_he_lie_biao] = useState<ListInfoItem[]>([])
  const [xian_shi_lai_yuan_2, ji_he_xian_shi_lai_yuan] = useState(false)
  const [zhuang_tai, ji_he_zhuang_tai] = useState<Status>('idle')
  const { onLayout: xiang_ying_bu_ju, width: kuan_du_2 } = useLayout()
  const zhu_ti_2 = useTheme()
  // console.log('render songlist')

  useImperativeHandle(yin_yong, () => ({
    setList(lie_biao_3, xian_shi_lai_yuan = false) {
      // rawListRef.current = list
      ji_he_lie_biao(lie_biao_3)
      ji_he_xian_shi_lai_yuan(xian_shi_lai_yuan)
    },
    setStatus(shu_zhi) {
      ji_he_zhuang_tai(shu_zhi)
    },
  }))

  const chu_li_jia_zai_geng_duo = () => {
    if (zhuang_tai != 'idle') return
    xiang_ying_jia_zai_geng_duo_2()
  }

  const xuan_ran_tiao_mu: FlatListType['renderItem'] = ({ item: tiao_mu_2, index: suo_yin_2 }) => (
    <ListItem
      item={tiao_mu_2}
      index={suo_yin_2}
      width={hang_xin_xi.width}
      showSource={xian_shi_lai_yuan_2}
      onPress={xiang_ying_da_kai_xiang_qing}
    />
  )
  const huo_qu_jian: FlatListType['keyExtractor'] = tiao_mu => tiao_mu.id
  // const getItemLayout: FlatListType['getItemLayout'] = (data, index) => {
  //   return { length: ITEM_HEIGHT, offset: ITEM_HEIGHT * index, index }
  // }
  const shua_xin_bian_liang_control = useMemo(() => (
    <RefreshControl
      colors={[zhu_ti_2['c-primary']]}
      // progressBackgroundColor={theme.primary}
      refreshing={zhuang_tai == 'refreshing'}
      onRefresh={xiang_ying_shua_xin} />
  ), [zhuang_tai, xiang_ying_shua_xin, zhu_ti_2])
  const di_bu_zu_jian = useMemo(() => {
    let biao_qian_2: FooterLabel
    switch (zhuang_tai) {
      case 'refreshing': return null
      case 'loading':
        biao_qian_2 = 'list_loading'
        break
      case 'end':
        biao_qian_2 = 'list_end'
        break
      case 'error':
        biao_qian_2 = 'list_error'
        break
      case 'idle':
        biao_qian_2 = null
        break
    }
    return (
      <View style={{ width: '100%' }}>
        <Footer label={biao_qian_2} onLoadMore={xiang_ying_jia_zai_geng_duo_2} />
      </View>
    )
  }, [xiang_ying_jia_zai_geng_duo_2, zhuang_tai])


  // const itemWidth = useMemo(() => {
  //   let itemWidth = Math.max(Math.trunc(width * 0.125), MAX_WIDTH)
  //   // if (itemWidth < )
  // }, [width])
  // const computedItemWidth = useMemo(() => {
  //   let w = width - GAP
  //   let n = width / (MIN_WIDTH + GAP)
  //   if (n > 10) n = 10
  //   return Math.floor(w / n)
  // }, [width])
  // console.log(Math.trunc(width * 0.125), itemWidth)
  // console.log(itemWidth, MIN_WIDTH, GAP, width)
  const hang_xin_xi = useMemo(() => {
    let kuan_du = kuan_du_2 - jian_ju
    let shu_liang = kuan_du_2 / (zui_xiao_kuan_du + jian_ju)
    if (shu_liang > 10) shu_liang = 10
    let bian_liang_computed_tiao_mu_kuan_du = Math.floor(kuan_du / shu_liang)
    const shu_zi = Math.max(Math.floor(kuan_du_2 / bian_liang_computed_tiao_mu_kuan_du), 2)
    return {
      num: shu_zi,
      width: (kuan_du_2 - jian_ju) / shu_zi,
    }
  }, [kuan_du_2])
  // console.log(rowNum)
  const lie_biao_2 = useMemo(() => {
    const lie_biao = [...dang_qian_lie_biao]
    let bian_liang_white_tiao_mu_shu_zi = (lie_biao.length % hang_xin_xi.num)
    if (bian_liang_white_tiao_mu_shu_zi > 0) bian_liang_white_tiao_mu_shu_zi = hang_xin_xi.num - bian_liang_white_tiao_mu_shu_zi
    for (let suo_yin = 0; suo_yin < bian_liang_white_tiao_mu_shu_zi; suo_yin++) {
      lie_biao.push({
        id: `white__${suo_yin}`,
        play_count: '',
        author: '',
        name: '',
        img: '',
        desc: '',
        // @ts-expect-error
        source: '',
      })
    }
    return lie_biao
  }, [dang_qian_lie_biao, hang_xin_xi])
  // console.log(listInfo.list.map((item) => item.id))

  return (
    <View style={yang_shi.container} onLayout={xiang_ying_bu_ju}>
      {
        kuan_du_2 == 0
          ? null
          : (
              <FlatList
                key={String(hang_xin_xi.num)}
                ref={bian_liang_flat_lie_biao_yin_yong}
                style={yang_shi.list}
                columnWrapperStyle={{ justifyContent: 'space-evenly' }}
                numColumns={hang_xin_xi.num}
                data={lie_biao_2}
                maxToRenderPerBatch={4}
                // updateCellsBatchingPeriod={80}
                windowSize={8}
                removeClippedSubviews={true}
                // initialNumToRender={12}
                renderItem={xuan_ran_tiao_mu}
                keyExtractor={huo_qu_jian}
                // getItemLayout={getItemLayout}
                // onRefresh={onRefresh}
                // refreshing={refreshing}
                onEndReachedThreshold={0.6}
                onEndReached={chu_li_jia_zai_geng_duo}
                refreshControl={shua_xin_bian_liang_control}
                ListFooterComponent={di_bu_zu_jian}
              />
            )
      }
    </View>
  )
})

type FooterLabel = 'list_loading' | 'list_end' | 'list_error' | null
const Footer = ({ label: biao_qian, onLoadMore: xiang_ying_jia_zai_geng_duo }: {
  label: FooterLabel
  onLoadMore: () => void
}) => {
  const zhu_ti = useTheme()
  const fan_yi = useI18n()
  const chu_li_an_xia = () => {
    if (biao_qian != 'list_error') return
    xiang_ying_jia_zai_geng_duo()
  }
  return (
    biao_qian
      ? (
          <View>
            <Text onPress={chu_li_an_xia} style={yang_shi.footer} color={zhu_ti['c-font-label']}>{fan_yi(biao_qian)}</Text>
          </View>
        )
      : null
  )
}


const yang_shi = createStyle({
  container: {
    flex: 1,
    overflow: 'hidden',
  },
  list: {
    flex: 1,
    paddingLeft: 10,
    paddingRight: 10,
  },
  footer: {
    textAlign: 'center',
    padding: 10,
  },
})

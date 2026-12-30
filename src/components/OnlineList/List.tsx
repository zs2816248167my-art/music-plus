import { useCallback, useMemo, useRef, useState, forwardRef, useImperativeHandle } from 'react'
import { FlatList, type FlatListProps, RefreshControl, View } from 'react-native'

// import { useMusicList } from '@/store/list/hook'
import ListItem, { ITEM_HEIGHT } from './ListItem'
import { createStyle, getRowInfo, type RowInfoType } from '@/utils/tools'
import type { Position } from './ListMenu'
import type { SelectMode } from './MultipleModeBar'
import { useTheme } from '@/store/theme/hook'
import settingState from '@/store/setting/state'
import { MULTI_SELECT_BAR_HEIGHT } from './MultipleModeBar'
import { useI18n } from '@/lang'
import Text from '@/components/common/Text'
import { handlePlay as playOnlineMusic } from './listAction'
import { useSettingValue } from '@/store/setting/hook'
import { useHorizontalMode } from '@/utils/hooks'

type FlatListType = FlatListProps<LX.Music.MusicInfoOnline>

export type {
  RowInfoType,
}

export interface ListProps {
  onShowMenu: (musicInfo: LX.Music.MusicInfoOnline, index: number, position: Position) => void
  onMuiltSelectMode: () => void
  onSelectAll: (isAll: boolean) => void
  onRefresh: () => void
  onLoadMore: () => void
  onPlayList?: (index: number) => void
  progressViewOffset?: number
  ListHeaderComponent?: FlatListType['ListEmptyComponent']
  checkHomePagerIdle: boolean
  rowType?: RowInfoType
}
export interface ListType {
  setList: (list: LX.Music.MusicInfoOnline[], isAppend: boolean, showSource: boolean) => void
  setIsMultiSelectMode: (isMultiSelectMode: boolean) => void
  setSelectMode: (mode: SelectMode) => void
  selectAll: (isAll: boolean) => void
  getSelectedList: () => LX.Music.MusicInfoOnline[]
  getList: () => LX.Music.MusicInfoOnline[]
  setStatus: (val: Status) => void
}
export type Status = 'loading' | 'refreshing' | 'end' | 'error' | 'idle'


const List = forwardRef<ListType, ListProps>(({
  onShowMenu: xiang_ying_xian_shi_cai_dan,
  onMuiltSelectMode: xiang_ying_bian_liang_muilt_xuan_ze_mo_shi,
  onSelectAll: xiang_ying_xuan_ze_quan_bu,
  onRefresh: xiang_ying_shua_xin,
  onLoadMore: xiang_ying_jia_zai_geng_duo_2,
  onPlayList: xiang_ying_bo_fang_lie_biao,
  progressViewOffset: jin_du_shi_tu_pian_yi,
  ListHeaderComponent,
  checkHomePagerIdle: jian_cha_bian_liang_home_bian,
  rowType: hang_lei_xing,
}, yin_yong) => {
  // const t = useI18n()
  const zhu_ti_2 = useTheme()
  const bian_liang_flat_lie_biao_yin_yong = useRef<FlatList>(null)
  const [dang_qian_lie_biao, ji_he_lie_biao] = useState<LX.Music.MusicInfoOnline[]>([])
  const [xian_shi_lai_yuan_2, ji_he_xian_shi_lai_yuan] = useState(false)
  const shi_fou_duo_xiang_xuan_ze_mo_shi_yin_yong = useRef(false)
  const xuan_ze_mo_shi_yin_yong = useRef<SelectMode>('single')
  const shang_yi_xuan_ze_suo_yin_yong = useRef(-1)
  const [xuan_zhong_lie_biao, ji_he_xuan_zhong_lie_biao] = useState<LX.Music.MusicInfoOnline[]>([])
  const xuan_zhong_lie_biao_yin_yong = useRef<LX.Music.MusicInfoOnline[]>([])
  const xuan_zhong_biao_shi_ji_he = useMemo(() => new Set(xuan_zhong_lie_biao.map(tiao_mu_6 => tiao_mu_6.id)), [xuan_zhong_lie_biao])
  const [ke_jian_duo_xiang_xuan_ze, ji_he_ke_jian_duo_xiang_xuan_ze] = useState(false)
  const [zhuang_tai, ji_he_zhuang_tai] = useState<Status>('idle')
  const hang_xin_xi = useRef(getRowInfo(hang_lei_xing))
  const shi_fou_xian_shi_zhuan_ji_ming_cheng = useSettingValue('list.isShowAlbumName')
  const shi_fou_xian_shi_chang = useSettingValue('list.isShowInterval')
  const shi_fou_heng_xiang_mo_shi = useHorizontalMode()
  // const currentListIdRef = useRef('')
  // console.log('render music list')

  useImperativeHandle(yin_yong, () => ({
    setList(lie_biao_2, shi_fou_zhui_jia, xian_shi_lai_yuan) {
      ji_he_lie_biao(lie_biao_2)
      if (!shi_fou_zhui_jia) requestAnimationFrame(() => bian_liang_flat_lie_biao_yin_yong.current?.scrollToOffset({ offset: 0, animated: false }))
      ji_he_xian_shi_lai_yuan(xian_shi_lai_yuan)
      if (!shi_fou_zhui_jia && xuan_zhong_lie_biao_yin_yong.current.length) ji_he_xuan_zhong_lie_biao(xuan_zhong_lie_biao_yin_yong.current = [])
    },
    setIsMultiSelectMode(shi_fou_duo_xiang_xuan_ze_mo_shi) {
      shi_fou_duo_xiang_xuan_ze_mo_shi_yin_yong.current = shi_fou_duo_xiang_xuan_ze_mo_shi
      if (!shi_fou_duo_xiang_xuan_ze_mo_shi) {
        shang_yi_xuan_ze_suo_yin_yong.current = -1
        chu_li_geng_xin_xuan_zhong_lie_biao([])
      }
      ji_he_ke_jian_duo_xiang_xuan_ze(shi_fou_duo_xiang_xuan_ze_mo_shi)
    },
    setSelectMode(mo_shi) {
      xuan_ze_mo_shi_yin_yong.current = mo_shi
    },
    selectAll(shi_fou_quan_bu) {
      let lie_biao: LX.Music.MusicInfoOnline[]
      if (shi_fou_quan_bu) {
        lie_biao = [...dang_qian_lie_biao]
      } else {
        lie_biao = []
      }
      xuan_zhong_lie_biao_yin_yong.current = lie_biao
      ji_he_xuan_zhong_lie_biao(lie_biao)
    },
    getSelectedList() {
      return xuan_zhong_lie_biao_yin_yong.current
    },
    getList() {
      return dang_qian_lie_biao
    },
    setStatus(shu_zhi) {
      ji_he_zhuang_tai(shu_zhi)
    },
  }))


  const chu_li_geng_xin_xuan_zhong_lie_biao = useCallback((xin_lie_biao_2: LX.Music.MusicInfoOnline[]) => {
    if (xuan_zhong_lie_biao_yin_yong.current.length && xin_lie_biao_2.length == dang_qian_lie_biao.length) xiang_ying_xuan_ze_quan_bu(true)
    else if (xuan_zhong_lie_biao_yin_yong.current.length == dang_qian_lie_biao.length) xiang_ying_xuan_ze_quan_bu(false)
    xuan_zhong_lie_biao_yin_yong.current = xin_lie_biao_2
    ji_he_xuan_zhong_lie_biao(xin_lie_biao_2)
  }, [dang_qian_lie_biao.length, xiang_ying_xuan_ze_quan_bu])
  const chu_li_xuan_ze = useCallback((tiao_mu_5: LX.Music.MusicInfoOnline, an_xia_suo_yin: number) => {
    let xin_lie_biao: LX.Music.MusicInfoOnline[]
    if (xuan_ze_mo_shi_yin_yong.current == 'single') {
      shang_yi_xuan_ze_suo_yin_yong.current = an_xia_suo_yin
      const suo_yin_6 = xuan_zhong_lie_biao_yin_yong.current.indexOf(tiao_mu_5)
      if (suo_yin_6 < 0) {
        xin_lie_biao = [...xuan_zhong_lie_biao_yin_yong.current, tiao_mu_5]
      } else {
        xin_lie_biao = [...xuan_zhong_lie_biao_yin_yong.current]
        xin_lie_biao.splice(suo_yin_6, 1)
      }
    } else {
      if (xuan_zhong_lie_biao_yin_yong.current.length) {
        const shang_yi_suo_yin = shang_yi_xuan_ze_suo_yin_yong.current
        const dang_qian_suo_yin = an_xia_suo_yin
        if (shang_yi_suo_yin == dang_qian_suo_yin) {
          xin_lie_biao = []
        } else if (dang_qian_suo_yin > shang_yi_suo_yin) {
          xin_lie_biao = dang_qian_lie_biao.slice(shang_yi_suo_yin, dang_qian_suo_yin + 1)
        } else {
          xin_lie_biao = dang_qian_lie_biao.slice(dang_qian_suo_yin, shang_yi_suo_yin + 1)
          xin_lie_biao.reverse()
        }
      } else {
        xin_lie_biao = [tiao_mu_5]
        shang_yi_xuan_ze_suo_yin_yong.current = an_xia_suo_yin
      }
    }

    chu_li_geng_xin_xuan_zhong_lie_biao(xin_lie_biao)
  }, [dang_qian_lie_biao, chu_li_geng_xin_xuan_zhong_lie_biao])

  const chu_li_bo_fang = useCallback((suo_yin_5: number) => {
    if (settingState.setting['list.isClickPlayList'] && xiang_ying_bo_fang_lie_biao != null) {
      xiang_ying_bo_fang_lie_biao(suo_yin_5)
    } else {
      playOnlineMusic(dang_qian_lie_biao[suo_yin_5])
    }
  }, [dang_qian_lie_biao, xiang_ying_bo_fang_lie_biao])

  const chu_li_an_xia_2 = useCallback((tiao_mu_4: LX.Music.MusicInfoOnline, suo_yin_4: number) => {
    requestAnimationFrame(() => {
      if (jian_cha_bian_liang_home_bian && !shi_fou_heng_xiang_mo_shi && !global.lx.homePagerIdle) return
      if (shi_fou_duo_xiang_xuan_ze_mo_shi_yin_yong.current) {
        chu_li_xuan_ze(tiao_mu_4, suo_yin_4)
      } else {
        chu_li_bo_fang(suo_yin_4)
      }
    })
  }, [jian_cha_bian_liang_home_bian, shi_fou_heng_xiang_mo_shi, chu_li_bo_fang, chu_li_xuan_ze])

  const chu_li_chang_an_xia = useCallback((tiao_mu_3: LX.Music.MusicInfoOnline, suo_yin_3: number) => {
    if (shi_fou_duo_xiang_xuan_ze_mo_shi_yin_yong.current) return
    shang_yi_xuan_ze_suo_yin_yong.current = suo_yin_3
    chu_li_geng_xin_xuan_zhong_lie_biao([tiao_mu_3])
    xiang_ying_bian_liang_muilt_xuan_ze_mo_shi()
  }, [chu_li_geng_xin_xuan_zhong_lie_biao, xiang_ying_bian_liang_muilt_xuan_ze_mo_shi])

  const chu_li_jia_zai_geng_duo = useCallback(() => {
    if (zhuang_tai != 'idle') return
    xiang_ying_jia_zai_geng_duo_2()
  }, [xiang_ying_jia_zai_geng_duo_2, zhuang_tai])


  const xuan_ran_tiao_mu = useCallback<NonNullable<FlatListType['renderItem']>>(({ item: tiao_mu_2, index: suo_yin_2 }) => (
    <ListItem
      item={tiao_mu_2}
      index={suo_yin_2}
      showSource={xian_shi_lai_yuan_2}
      onPress={chu_li_an_xia_2}
      onLongPress={chu_li_chang_an_xia}
      onShowMenu={xiang_ying_xian_shi_cai_dan}
      isSelected={xuan_zhong_biao_shi_ji_he.has(tiao_mu_2.id)}
      rowInfo={hang_xin_xi.current}
      isShowAlbumName={shi_fou_xian_shi_zhuan_ji_ming_cheng}
      isShowInterval={shi_fou_xian_shi_chang}
    />
  ), [chu_li_chang_an_xia, chu_li_an_xia_2, shi_fou_xian_shi_zhuan_ji_ming_cheng, shi_fou_xian_shi_chang, xiang_ying_xian_shi_cai_dan, xuan_zhong_biao_shi_ji_he, xian_shi_lai_yuan_2])
  const huo_qu_jian = useCallback<NonNullable<FlatListType['keyExtractor']>>(tiao_mu => tiao_mu.id, [])
  const huo_qu_tiao_mu_bu_ju = useCallback<NonNullable<FlatListType['getItemLayout']>>((shu_ju, suo_yin) => {
    return { length: ITEM_HEIGHT, offset: ITEM_HEIGHT * suo_yin, index: suo_yin }
  }, [])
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
      <View style={{ width: '100%', paddingBottom: ke_jian_duo_xiang_xuan_ze ? MULTI_SELECT_BAR_HEIGHT : 0 }} >
        <Footer label={biao_qian_2} onLoadMore={xiang_ying_jia_zai_geng_duo_2} />
      </View>
    )
  }, [xiang_ying_jia_zai_geng_duo_2, zhuang_tai, ke_jian_duo_xiang_xuan_ze])

  return (
    <FlatList
      ref={bian_liang_flat_lie_biao_yin_yong}
      style={yang_shi.list}
      data={dang_qian_lie_biao}
      numColumns={hang_xin_xi.current.rowNum}
      horizontal={false}
      maxToRenderPerBatch={4}
      updateCellsBatchingPeriod={32}
      windowSize={6}
      removeClippedSubviews={true}
      initialNumToRender={10}
      renderItem={xuan_ran_tiao_mu}
      keyExtractor={huo_qu_jian}
      getItemLayout={huo_qu_tiao_mu_bu_ju}
      // onRefresh={onRefresh}
      // refreshing={refreshing}
      onEndReachedThreshold={0.5}
      onEndReached={chu_li_jia_zai_geng_duo}
      progressViewOffset={jin_du_shi_tu_pian_yi}
      ListHeaderComponent={ListHeaderComponent}
      refreshControl={shua_xin_bian_liang_control}
      ListFooterComponent={di_bu_zu_jian}
    />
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
  },
  list: {
    flexGrow: 1,
    flexShrink: 1,
  },
  footer: {
    textAlign: 'center',
    padding: 10,
  },
})

export default List

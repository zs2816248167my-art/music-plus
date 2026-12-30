import { playList } from '@/core/player/player'
import { useCallback, useMemo, useRef, useState, useEffect, forwardRef, useImperativeHandle } from 'react'
import { FlatList, type NativeScrollEvent, type NativeSyntheticEvent, type FlatListProps } from 'react-native'

import listState from '@/store/list/state'
import playerState from '@/store/player/state'
import { getListPosition, saveListPosition } from '@/utils/data'
// import { useMusicList } from '@/store/list/hook'
import { getListMusics, setActiveList } from '@/core/list'
import ListItem, { ITEM_HEIGHT } from './ListItem'
import { createStyle, getRowInfo } from '@/utils/tools'
import { usePlayInfo, usePlayMusicInfo } from '@/store/player/hook'
import type { Position } from './ListMenu'
import type { SelectMode } from './MultipleModeBar'
import { useActiveListId } from '@/store/list/hook'
import { useSettingValue } from '@/store/setting/hook'
import { useHorizontalMode } from '@/utils/hooks'

type FlatListType = FlatListProps<LX.Music.MusicInfo>

export interface ListProps {
  onShowMenu: (musicInfo: LX.Music.MusicInfo, index: number, position: Position) => void
  onMuiltSelectMode: () => void
  onSelectAll: (isAll: boolean) => void
}
export interface ListType {
  setIsMultiSelectMode: (isMultiSelectMode: boolean) => void
  setSelectMode: (mode: SelectMode) => void
  selectAll: (isAll: boolean) => void
  getSelectedList: () => LX.List.ListMusics
  scrollToInfo: (info: LX.Music.MusicInfo) => void
  scrollToTop: () => void
}

const usePlayIndex = () => {
  const ji_huo_lie_biao_shi = useActiveListId()
  const bo_fang_yin_yue_xin_xi = usePlayMusicInfo()
  const bo_fang_xin_xi = usePlayInfo()

  const bo_fang_suo_yin = useMemo(() => {
    return bo_fang_yin_yue_xin_xi.listId == ji_huo_lie_biao_shi ? bo_fang_xin_xi.playIndex : -1
  }, [ji_huo_lie_biao_shi, bo_fang_xin_xi.playIndex, bo_fang_yin_yue_xin_xi.listId])

  return bo_fang_suo_yin
}


const List = forwardRef<ListType, ListProps>(({ onShowMenu: xiang_ying_xian_shi_cai_dan, onMuiltSelectMode: xiang_ying_bian_liang_muilt_xuan_ze_mo_shi, onSelectAll: xiang_ying_xuan_ze_quan_bu }, yin_yong) => {
  // const t = useI18n()
  const bian_liang_flat_lie_biao_yin_yong = useRef<FlatList>(null)
  const [dang_qian_lie_biao, ji_he_lie_biao] = useState<LX.List.ListMusics>([])
  const lie_biao_shou_ge_gun_dong_yin_yong = useRef(false)
  const shi_fou_duo_xiang_xuan_ze_mo_shi_yin_yong = useRef(false)
  const xuan_ze_mo_shi_yin_yong = useRef<SelectMode>('single')
  const shang_yi_xuan_ze_suo_yin_yong = useRef(-1)
  const [xuan_zhong_lie_biao, ji_he_xuan_zhong_lie_biao] = useState<LX.List.ListMusics>([])
  const xuan_zhong_lie_biao_yin_yong = useRef<LX.List.ListMusics>([])
  const xuan_zhong_biao_shi_ji_he = useMemo(() => new Set(xuan_zhong_lie_biao.map(tiao_mu_6 => tiao_mu_6.id)), [xuan_zhong_lie_biao])
  const dang_qian_lie_biao_shi_yin_yong = useRef('')
  const deng_dai_bian_liang_jump_lie = useRef(false)
  const hang_xin_xi = useRef(getRowInfo())
  const shi_fou_xian_shi_zhuan_ji_ming_cheng = useSettingValue('list.isShowAlbumName')
  const shi_fou_xian_shi_chang = useSettingValue('list.isShowInterval')
  const shi_fou_heng_xiang_mo_shi = useHorizontalMode()
  // console.log('render music list')

  useImperativeHandle(yin_yong, () => ({
    setIsMultiSelectMode(shi_fou_duo_xiang_xuan_ze_mo_shi) {
      shi_fou_duo_xiang_xuan_ze_mo_shi_yin_yong.current = shi_fou_duo_xiang_xuan_ze_mo_shi
      if (!shi_fou_duo_xiang_xuan_ze_mo_shi) {
        shang_yi_xuan_ze_suo_yin_yong.current = -1
        chu_li_geng_xin_xuan_zhong_lie_biao([])
      }
    },
    setSelectMode(mo_shi) {
      xuan_ze_mo_shi_yin_yong.current = mo_shi
    },
    selectAll(shi_fou_quan_bu) {
      let lie_biao_4: LX.List.ListMusics
      if (shi_fou_quan_bu) {
        lie_biao_4 = [...dang_qian_lie_biao]
      } else {
        lie_biao_4 = []
      }
      xuan_zhong_lie_biao_yin_yong.current = lie_biao_4
      ji_he_xuan_zhong_lie_biao(lie_biao_4)
    },
    getSelectedList() {
      return xuan_zhong_lie_biao_yin_yong.current
    },
    scrollToInfo(xin_xi) {
      void getListMusics(listState.activeListId).then((lie_biao_3) => {
        const suo_yin_7 = lie_biao_3.findIndex(qu_mu => qu_mu.id == xin_xi.id)
        if (suo_yin_7 < 0) return
        bian_liang_flat_lie_biao_yin_yong.current?.scrollToIndex({ index: Math.floor(suo_yin_7 / (hang_xin_xi.current.rowNum ?? 1)), viewPosition: 0.3, animated: true })
      })
    },
    scrollToTop() {
      bian_liang_flat_lie_biao_yin_yong.current?.scrollToOffset({
        offset: 0,
        animated: true,
      })
    },
  }))

  useEffect(() => {
    let shi_fou_geng_xin_zhong_lie_biao = true
    const geng_xin_lie_biao = (biao_shi_2: string) => {
      if (dang_qian_lie_biao_shi_yin_yong.current == biao_shi_2) return
      shi_fou_geng_xin_zhong_lie_biao = true
      ji_he_lie_biao([])
      dang_qian_lie_biao_shi_yin_yong.current = biao_shi_2
      void Promise.all([getListMusics(biao_shi_2), getListPosition(biao_shi_2)]).then(([lie_biao_2, wei_zhi]) => {
        requestAnimationFrame(() => {
          if (dang_qian_lie_biao_shi_yin_yong.current != biao_shi_2) return
          xuan_zhong_lie_biao_yin_yong.current = []
          ji_he_xuan_zhong_lie_biao([])
          ji_he_lie_biao([...lie_biao_2])
          requestAnimationFrame(() => {
            shi_fou_geng_xin_zhong_lie_biao = false
            lie_biao_shou_ge_gun_dong_yin_yong.current = true
            if (deng_dai_bian_liang_jump_lie.current) {
              deng_dai_bian_liang_jump_lie.current = false
              if (playerState.playMusicInfo.listId == biao_shi_2 && playerState.playInfo.playIndex > -1) {
                try {
                  bian_liang_flat_lie_biao_yin_yong.current?.scrollToIndex({ index: Math.floor(playerState.playInfo.playIndex / (hang_xin_xi.current.rowNum ?? 1)), viewPosition: 0.3, animated: false })
                  return
                } catch {}
              }
            }
            bian_liang_flat_lie_biao_yin_yong.current?.scrollToOffset({ offset: wei_zhi, animated: false })
          })
        })
      })
    }
    const chu_li_bian_geng = (biao_shi_zu: string[]) => {
      if (!biao_shi_zu.includes(listState.activeListId)) return
      const biao_shi = listState.activeListId
      void getListMusics(biao_shi).then((lie_biao) => {
        if (dang_qian_lie_biao_shi_yin_yong.current != biao_shi) return
        xuan_zhong_lie_biao_yin_yong.current = []
        ji_he_xuan_zhong_lie_biao([])
        ji_he_lie_biao([...lie_biao])
      })
    }

    const chu_li_bian_liang_jump_wei_zhi = () => {
      requestAnimationFrame(() => {
        const lie_biao_shi = playerState.playMusicInfo.listId
        if (!lie_biao_shi) return
        if (lie_biao_shi != listState.activeListId) {
          setActiveList(lie_biao_shi)
          if (dang_qian_lie_biao_shi_yin_yong.current != lie_biao_shi) deng_dai_bian_liang_jump_lie.current = true
        } else if (playerState.playInfo.playIndex > -1) {
          if (shi_fou_geng_xin_zhong_lie_biao) deng_dai_bian_liang_jump_lie.current = true
          else {
            try {
              bian_liang_flat_lie_biao_yin_yong.current?.scrollToIndex({ index: Math.floor(playerState.playInfo.playIndex / (hang_xin_xi.current.rowNum ?? 1)), viewPosition: 0.3, animated: true })
            } catch {}
          }
        }
      })
    }
    if (global.lx.jumpMyListPosition) {
      global.lx.jumpMyListPosition = false
      if (playerState.playMusicInfo.listId) {
        deng_dai_bian_liang_jump_lie.current = true
        geng_xin_lie_biao(playerState.playMusicInfo.listId)
      } else geng_xin_lie_biao(listState.activeListId)
    } else geng_xin_lie_biao(listState.activeListId)

    global.state_event.on('mylistToggled', geng_xin_lie_biao)
    global.app_event.on('myListMusicUpdate', chu_li_bian_geng)
    global.app_event.on('jumpListPosition', chu_li_bian_liang_jump_wei_zhi)

    return () => {
      global.state_event.off('mylistToggled', geng_xin_lie_biao)
      global.app_event.off('myListMusicUpdate', chu_li_bian_geng)
      global.app_event.off('jumpListPosition', chu_li_bian_liang_jump_wei_zhi)
    }
  }, [])

  const ji_huo_suo_yin = usePlayIndex()
  const chu_li_bo_fang = useCallback((suo_yin_6: number) => {
    void playList(listState.activeListId, suo_yin_6)
  }, [])

  const chu_li_geng_xin_xuan_zhong_lie_biao = useCallback((xin_lie_biao_2: LX.List.ListMusics) => {
    if (xuan_zhong_lie_biao_yin_yong.current.length && xin_lie_biao_2.length == dang_qian_lie_biao.length) xiang_ying_xuan_ze_quan_bu(true)
    else if (xuan_zhong_lie_biao_yin_yong.current.length == dang_qian_lie_biao.length) xiang_ying_xuan_ze_quan_bu(false)
    xuan_zhong_lie_biao_yin_yong.current = xin_lie_biao_2
    ji_he_xuan_zhong_lie_biao(xin_lie_biao_2)
  }, [dang_qian_lie_biao.length, xiang_ying_xuan_ze_quan_bu])
  const chu_li_xuan_ze = useCallback((tiao_mu_5: LX.Music.MusicInfo, an_xia_suo_yin: number) => {
    let xin_lie_biao: LX.List.ListMusics
    if (xuan_ze_mo_shi_yin_yong.current == 'single') {
      shang_yi_xuan_ze_suo_yin_yong.current = an_xia_suo_yin
      const suo_yin_5 = xuan_zhong_lie_biao_yin_yong.current.indexOf(tiao_mu_5)
      if (suo_yin_5 < 0) {
        xin_lie_biao = [...xuan_zhong_lie_biao_yin_yong.current, tiao_mu_5]
      } else {
        xin_lie_biao = [...xuan_zhong_lie_biao_yin_yong.current]
        xin_lie_biao.splice(suo_yin_5, 1)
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

  const chu_li_an_xia = useCallback((tiao_mu_4: LX.Music.MusicInfo, suo_yin_4: number) => {
    // console.log(global.lx.homePagerIdle)
    requestAnimationFrame(() => {
      // console.log(global.lx.homePagerIdle)
      if (!shi_fou_heng_xiang_mo_shi && !global.lx.homePagerIdle) return
      if (shi_fou_duo_xiang_xuan_ze_mo_shi_yin_yong.current) {
        chu_li_xuan_ze(tiao_mu_4, suo_yin_4)
      } else {
        chu_li_bo_fang(suo_yin_4)
      }
    })
  }, [shi_fou_heng_xiang_mo_shi, chu_li_bo_fang, chu_li_xuan_ze])

  const chu_li_chang_an_xia = useCallback((tiao_mu_3: LX.Music.MusicInfo, suo_yin_3: number) => {
    if (shi_fou_duo_xiang_xuan_ze_mo_shi_yin_yong.current) return
    shang_yi_xuan_ze_suo_yin_yong.current = suo_yin_3
    chu_li_geng_xin_xuan_zhong_lie_biao([tiao_mu_3])
    xiang_ying_bian_liang_muilt_xuan_ze_mo_shi()
  }, [chu_li_geng_xin_xuan_zhong_lie_biao, xiang_ying_bian_liang_muilt_xuan_ze_mo_shi])

  const chu_li_gun_dong = useCallback(({ nativeEvent: bian_liang_native_shi_jian }: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (lie_biao_shou_ge_gun_dong_yin_yong.current) {
      lie_biao_shou_ge_gun_dong_yin_yong.current = false
      return
    }
    void saveListPosition(listState.activeListId, bian_liang_native_shi_jian.contentOffset.y)
  }, [])


  const xuan_ran_tiao_mu = useCallback<NonNullable<FlatListType['renderItem']>>(({ item: tiao_mu_2, index: suo_yin_2 }) => (
    <ListItem
      item={tiao_mu_2}
      index={suo_yin_2}
      activeIndex={ji_huo_suo_yin}
      onPress={chu_li_an_xia}
      onLongPress={chu_li_chang_an_xia}
      onShowMenu={xiang_ying_xian_shi_cai_dan}
      isSelected={xuan_zhong_biao_shi_ji_he.has(tiao_mu_2.id)}
      rowInfo={hang_xin_xi.current}
      isShowAlbumName={shi_fou_xian_shi_zhuan_ji_ming_cheng}
      isShowInterval={shi_fou_xian_shi_chang}
    />
  ), [ji_huo_suo_yin, chu_li_chang_an_xia, chu_li_an_xia, shi_fou_xian_shi_zhuan_ji_ming_cheng, shi_fou_xian_shi_chang, xiang_ying_xian_shi_cai_dan, xuan_zhong_biao_shi_ji_he])
  const huo_qu_jian = useCallback<NonNullable<FlatListType['keyExtractor']>>(tiao_mu => tiao_mu.id, [])
  const huo_qu_tiao_mu_bu_ju = useCallback<NonNullable<FlatListType['getItemLayout']>>((shu_ju, suo_yin) => {
    return { length: ITEM_HEIGHT, offset: ITEM_HEIGHT * suo_yin, index: suo_yin }
  }, [])

  return (
    <FlatList
      ref={bian_liang_flat_lie_biao_yin_yong}
      onScroll={chu_li_gun_dong}
      style={yang_shi.list}
      data={dang_qian_lie_biao}
      maxToRenderPerBatch={6}
      updateCellsBatchingPeriod={32}
      numColumns={hang_xin_xi.current.rowNum}
      horizontal={false}
      // updateCellsBatchingPeriod={80}
      windowSize={6}
      removeClippedSubviews={true}
      initialNumToRender={10}
      renderItem={xuan_ran_tiao_mu}
      keyExtractor={huo_qu_jian}
      extraData={ji_huo_suo_yin}
      getItemLayout={huo_qu_tiao_mu_bu_ju}
    />
  )
})

const yang_shi = createStyle({
  container: {
    flex: 1,
  },
  list: {
    flexGrow: 1,
    flexShrink: 1,
  },
})

export default List

import { useRef, useImperativeHandle, forwardRef, useState, useEffect } from 'react'
import SearchTipList, { type SearchTipListProps as _SearchTipListProps, type SearchTipListType } from '@/components/SearchTipList'
import { debounce } from '@/utils'
import { searchListMusic } from './listAction'
import Button from '@/components/common/Button'
import { createStyle } from '@/utils/tools'
import Text from '@/components/common/Text'
import { useTheme } from '@/store/theme/hook'
import { View } from 'react-native'
import { scaleSizeH } from '@/utils/pixelRatio'
import { getListMusics } from '@/core/list'
import listState from '@/store/list/state'

type SearchTipListProps = _SearchTipListProps<LX.Music.MusicInfo>
interface ListMusicSearchProps {
  onScrollToInfo: (info: LX.Music.MusicInfo) => void
}
export const ITEM_HEIGHT = scaleSizeH(46)

export interface ListMusicSearchType {
  search: (keyword: string, height: number) => void
  hide: () => void
}

export const debounceSearchList = debounce((wen_ben: string, lie_biao_5: LX.List.ListMusics, hui_diao: (list: LX.List.ListMusics) => void) => {
  // console.log(reslutList)
  hui_diao(searchListMusic(lie_biao_5, wen_ben))
}, 200)


export default forwardRef<ListMusicSearchType, ListMusicSearchProps>(({ onScrollToInfo: xiang_ying_gun_dong_mu_biao_xin_xi }, yin_yong) => {
  const sou_suo_ti_shi_lie_biao_yin_yong = useRef<SearchTipListType<LX.Music.MusicInfo>>(null)
  const [ke_jian, ji_he_ke_jian] = useState(false)
  const dang_qian_lie_biao_shi_yin_yong = useRef('')
  const dang_qian_guan_jian_ci_yin_yong = useRef('')
  const sou_suo_xu_hao_yin_yong = useRef(0)
  const zhu_ti = useTheme()

  const chu_li_xian_shi_lie_biao = (guan_jian_ci_2: string, gao_du_2: number) => {
    const qing_qiu_xu_hao = ++sou_suo_xu_hao_yin_yong.current
    sou_suo_ti_shi_lie_biao_yin_yong.current?.setHeight(gao_du_2)
    dang_qian_guan_jian_ci_yin_yong.current = guan_jian_ci_2
    const biao_shi_2 = dang_qian_lie_biao_shi_yin_yong.current = listState.activeListId
    if (guan_jian_ci_2) {
      void getListMusics(biao_shi_2).then(lie_biao_4 => {
        if (sou_suo_xu_hao_yin_yong.current != qing_qiu_xu_hao) return
        debounceSearchList(guan_jian_ci_2, lie_biao_4, (lie_biao_3) => {
          if (sou_suo_xu_hao_yin_yong.current != qing_qiu_xu_hao || dang_qian_lie_biao_shi_yin_yong.current != biao_shi_2 || !dang_qian_guan_jian_ci_yin_yong.current) return
          sou_suo_ti_shi_lie_biao_yin_yong.current?.setList(lie_biao_3)
        })
      })
    } else {
      sou_suo_ti_shi_lie_biao_yin_yong.current?.setList([])
    }
  }

  useImperativeHandle(yin_yong, () => ({
    search(guan_jian_ci, gao_du) {
      if (ke_jian) chu_li_xian_shi_lie_biao(guan_jian_ci, gao_du)
      else {
        ji_he_ke_jian(true)
        requestAnimationFrame(() => {
          chu_li_xian_shi_lie_biao(guan_jian_ci, gao_du)
        })
      }
    },
    hide() {
      sou_suo_xu_hao_yin_yong.current++
      dang_qian_guan_jian_ci_yin_yong.current = ''
      dang_qian_lie_biao_shi_yin_yong.current = ''
      sou_suo_ti_shi_lie_biao_yin_yong.current?.setList([])
    },
  }))

  useEffect(() => {
    const geng_xin_lie_biao = (biao_shi: string) => {
      dang_qian_lie_biao_shi_yin_yong.current = biao_shi
      if (!dang_qian_guan_jian_ci_yin_yong.current) return
      const qing_qiu_xu_hao = ++sou_suo_xu_hao_yin_yong.current
      const mu_biao_guan_jian_ci = dang_qian_guan_jian_ci_yin_yong.current
      void getListMusics(listState.activeListId).then(lie_biao_2 => {
        if (sou_suo_xu_hao_yin_yong.current != qing_qiu_xu_hao) return
        debounceSearchList(mu_biao_guan_jian_ci, lie_biao_2, (lie_biao) => {
          if (sou_suo_xu_hao_yin_yong.current != qing_qiu_xu_hao || dang_qian_lie_biao_shi_yin_yong.current != biao_shi || !dang_qian_guan_jian_ci_yin_yong.current) return
          sou_suo_ti_shi_lie_biao_yin_yong.current?.setList(lie_biao)
        })
      })
    }
    const chu_li_bian_geng = (biao_shi_zu: string[]) => {
      if (!biao_shi_zu.includes(listState.activeListId)) return
      geng_xin_lie_biao(listState.activeListId)
    }

    global.state_event.on('mylistToggled', geng_xin_lie_biao)
    global.app_event.on('myListMusicUpdate', chu_li_bian_geng)

    return () => {
      global.state_event.off('mylistToggled', geng_xin_lie_biao)
      global.app_event.off('myListMusicUpdate', chu_li_bian_geng)
    }
  }, [])

  const xuan_ran_tiao_mu = ({ item: tiao_mu_2, index: suo_yin_2 }: { item: LX.Music.MusicInfo, index: number }) => {
    return (
      <Button style={yang_shi.item} onPress={() => { xiang_ying_gun_dong_mu_biao_xin_xi(tiao_mu_2) }} key={suo_yin_2}>
        <View style={yang_shi.itemName}>
          <Text numberOfLines={1}>{tiao_mu_2.name}</Text>
          <Text style={yang_shi.subName} numberOfLines={1} size={12} color={zhu_ti['c-font-label']}>{tiao_mu_2.singer} ({tiao_mu_2.meta.albumName})</Text>
        </View>
        <Text style={yang_shi.itemSource} size={12} color={zhu_ti['c-font-label']}>{tiao_mu_2.source}</Text>
      </Button>
    )
  }
  const huo_qu_jian: SearchTipListProps['keyExtractor'] = tiao_mu => tiao_mu.id
  const huo_qu_tiao_mu_bu_ju: SearchTipListProps['getItemLayout'] = (shu_ju, suo_yin) => {
    return { length: ITEM_HEIGHT, offset: ITEM_HEIGHT * suo_yin, index: suo_yin }
  }

  return (
    ke_jian
      ? <SearchTipList
          ref={sou_suo_ti_shi_lie_biao_yin_yong}
          renderItem={xuan_ran_tiao_mu}
          onPressBg={() => sou_suo_ti_shi_lie_biao_yin_yong.current?.setList([])}
          keyExtractor={huo_qu_jian}
          getItemLayout={huo_qu_tiao_mu_bu_ju}
        />
      : null
  )
})


const yang_shi = createStyle({
  item: {
    height: ITEM_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 15,
    paddingRight: 15,
    // backgroundColor: 'rgba(0, 0, 0, 0.2)',
  },
  itemName: {
    flexGrow: 1,
    flexShrink: 1,
  },
  subName: {
    marginTop: 2,
  },
  itemSource: {
    flexGrow: 0,
    flexShrink: 0,
  },
})


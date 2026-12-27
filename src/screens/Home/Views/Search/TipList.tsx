import { useRef, useImperativeHandle, forwardRef, useState, useEffect } from 'react'
import SearchTipList, { type SearchTipListProps as _SearchTipListProps, type SearchTipListType as _SearchTipListType } from '@/components/SearchTipList'
import Button from '@/components/common/Button'
import { createStyle } from '@/utils/tools'
import Text from '@/components/common/Text'
import { scaleSizeH } from '@/utils/pixelRatio'
import searchState, { type InitState as SearchState } from '@/store/search/state'
import { searchTip, setSearchText, setTipList, setTipListInfo } from '@/core/search/search'
import { debounce } from '@/utils'

export const ITEM_HEIGHT = scaleSizeH(36)

export const debounceTipSearch = debounce((guan_jian_ci_3: string, lai_yuan: SearchState['temp_source'], hui_diao: (list: string[]) => void) => {
  void searchTip(guan_jian_ci_3, lai_yuan).then(hui_diao).catch(() => { hui_diao([]) })
}, 200)


export type SearchTipListProps = _SearchTipListProps<string>
export type SearchTipListType = _SearchTipListType<string>

interface TipListProps {
  onSearch: (keyword: string) => void
}
export interface TipListType {
  search: (keyword: string, height: number) => void
  show: (height: number) => void
  hide: () => void
}

export default forwardRef<TipListType, TipListProps>(({ onSearch: xiang_ying_sou_suo }, yin_yong) => {
  const sou_suo_ti_shi_lie_biao_yin_yong = useRef<SearchTipListType>(null)
  const [ke_jian, ji_he_ke_jian] = useState(false)
  const ke_jian_lie_biao_yin_yong = useRef(false)
  const shi_fou_yi_xie_zai_yin_yong = useRef(false)

  useEffect(() => {
    shi_fou_yi_xie_zai_yin_yong.current = false
    return () => {
      shi_fou_yi_xie_zai_yin_yong.current = true
    }
  }, [])

  const chu_li_sou_suo = (guan_jian_ci_2: string, gao_du_4: number) => {
    sou_suo_ti_shi_lie_biao_yin_yong.current?.setHeight(gao_du_4)
    setSearchText(guan_jian_ci_2)
    if (guan_jian_ci_2) {
      setTipListInfo(guan_jian_ci_2, searchState.temp_source)
      debounceTipSearch(guan_jian_ci_2, searchState.temp_source, (lie_biao) => {
        if (guan_jian_ci_2 != searchState.tipListInfo.text) return
        setTipList(lie_biao)
        if (!ke_jian_lie_biao_yin_yong.current || shi_fou_yi_xie_zai_yin_yong.current) return
        sou_suo_ti_shi_lie_biao_yin_yong.current?.setList(lie_biao)
      })
    } else {
      setTipListInfo(guan_jian_ci_2, searchState.temp_source)
      setTipList([])
      sou_suo_ti_shi_lie_biao_yin_yong.current?.setList([])
    }
  }

  const chu_li_xian_shi_lie_biao = (gao_du_3: number) => {
    sou_suo_ti_shi_lie_biao_yin_yong.current?.setHeight(gao_du_3)
    if (searchState.tipListInfo.list.length) {
      ke_jian_lie_biao_yin_yong.current = true
      sou_suo_ti_shi_lie_biao_yin_yong.current?.setList([...searchState.tipListInfo.list])
    }
  }

  useImperativeHandle(yin_yong, () => ({
    search(guan_jian_ci, gao_du_2) {
      ke_jian_lie_biao_yin_yong.current = true
      if (ke_jian) chu_li_sou_suo(guan_jian_ci, gao_du_2)
      else {
        ji_he_ke_jian(true)
        requestAnimationFrame(() => {
          chu_li_sou_suo(guan_jian_ci, gao_du_2)
        })
      }
    },
    show(gao_du) {
      ke_jian_lie_biao_yin_yong.current = true
      if (ke_jian) chu_li_xian_shi_lie_biao(gao_du)
      else {
        ji_he_ke_jian(true)
        requestAnimationFrame(() => {
          chu_li_xian_shi_lie_biao(gao_du)
        })
      }
    },
    hide() {
      ke_jian_lie_biao_yin_yong.current = false
      sou_suo_ti_shi_lie_biao_yin_yong.current?.setList([])
    },
  }), [ke_jian])

  const xuan_ran_tiao_mu: SearchTipListProps['renderItem'] = ({ item: tiao_mu_2, index: suo_yin_3 }) => {
    return (
      <Button style={yang_shi.item} onPress={() => { xiang_ying_sou_suo(tiao_mu_2) }} key={suo_yin_3}>
        <Text numberOfLines={1}>{tiao_mu_2}</Text>
      </Button>
    )
  }
  const huo_qu_jian: SearchTipListProps['keyExtractor'] = (tiao_mu, suo_yin_2) => String(suo_yin_2)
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
})


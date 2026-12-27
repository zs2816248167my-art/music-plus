import { useCallback, useRef } from 'react'
import Text from '@/components/common/Text'
import { useTheme } from '@/store/theme/hook'
import Button, { type BtnType } from '@/components/common/Button'
import { createStyle } from '@/utils/tools'
import { type BoardItem } from '@/store/leaderboard/state'
import { Icon } from '@/components/common/Icon'

// index={index}
// longPressIndex={longPressIndex}
// activeId={activeId}
// showMenu={showMenu}
// onBoundChange={handleBoundChange}
export interface ListItemProps {
  item: BoardItem
  index: number
  longPressIndex: number
  activeId: string
  onShowMenu: (id: string, name: string, index: number, position: { x: number, y: number, w: number, h: number }) => void
  onBoundChange: (item: BoardItem) => void
}

export default ({ item: tiao_mu, activeId: ji_huo_biao_shi, index: suo_yin, longPressIndex: chang_an_xia_suo_yin, onBoundChange: xiang_ying_bian_liang_bound_bian_geng, onShowMenu: xiang_ying_xian_shi_cai_dan }: ListItemProps) => {
  const zhu_ti = useTheme()
  const an_niu_yin_yong = useRef<BtnType>(null)

  const ji_he_wei_zhi = useCallback(() => {
    if (an_niu_yin_yong.current?.measure) {
      an_niu_yin_yong.current.measure((bian_liang_fx, bian_liang_fy, kuan_du, gao_du, xiang_su, bian_liang_py) => {
        // console.log(fx, fy, width, height, px, py)
        xiang_ying_xian_shi_cai_dan(tiao_mu.id, tiao_mu.name, suo_yin, { x: Math.ceil(xiang_su), y: Math.ceil(bian_liang_py), w: Math.ceil(kuan_du), h: Math.ceil(gao_du) })
      })
    }
  }, [suo_yin, tiao_mu, xiang_ying_xian_shi_cai_dan])

  const ji_huo = ji_huo_biao_shi == tiao_mu.id

  return (
    <Button
      ref={an_niu_yin_yong}
      style={{ ...yang_shi.button, backgroundColor: suo_yin == chang_an_xia_suo_yin ? zhu_ti['c-button-background-active'] : undefined }}
      key={tiao_mu.id} onLongPress={ji_he_wei_zhi}
      onPress={() => { xiang_ying_bian_liang_bound_bian_geng(tiao_mu) }}
    >
      {
        ji_huo
          ? <Icon style={yang_shi.listActiveIcon} name="chevron-right" size={12} color={zhu_ti['c-primary-font']} />
          : null
      }
      <Text style={yang_shi.listName} size={14} textBreakStrategy="simple" color={ji_huo ? zhu_ti['c-primary-font-active'] : zhu_ti['c-font']} numberOfLines={1}>{tiao_mu.name}</Text>
    </Button>
  )
}

const yang_shi = createStyle({
  button: {
    paddingLeft: 5,
    paddingRight: 10,
    paddingTop: 10,
    paddingBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
  },
  listActiveIcon: {
    // width: 18,
    marginLeft: 3,
    // paddingRight: 5,
    textAlign: 'center',
  },
  listName: {
    height: '100%',
    justifyContent: 'center',
    paddingLeft: 6,
    // backgroundColor: 'rgba(0,0,0,0.1)',
  },
})

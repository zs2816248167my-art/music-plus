import { useRef } from 'react'
// import { View } from 'react-native'

import Menu, { type MenuType, type MenuProps, type Menus } from './Menu'
import Button, { type BtnType, type BtnProps } from './Button'
// import { useLayout } from '@/utils/hooks'

export interface DorpDownMenuProps<T extends Menus> extends Omit<MenuProps<T>, 'width'> {
  children: React.ReactNode
  btnStyle?: BtnProps['style']
}

export default <T extends Menus>({
  menus: cai_dan_zu,
  onPress: xiang_ying_an_xia,
  height: gao_du_2,
  fontSize: zi_ti_da_xiao,
  center: zhong_xin,
  children: zi_jie_dian,
  activeId: ji_huo_biao_shi,
  btnStyle: an_niu_feng_ge,
}: DorpDownMenuProps<T>) => {
  const an_niu_yin_yong = useRef<BtnType>(null)
  const cai_dan_yin_yong = useRef<MenuType>(null)

  const xian_shi_cai_dan = () => {
    an_niu_yin_yong.current?.measure((bian_liang_fx, bian_liang_fy, kuan_du, gao_du, xiang_su, bian_liang_py) => {
      // console.log(fx, fy, width, height, px, py)
      cai_dan_yin_yong.current?.show({ x: Math.ceil(xiang_su), y: Math.ceil(bian_liang_py), w: Math.ceil(kuan_du), h: Math.ceil(gao_du) }, {
        width: kuan_du,
        height: gao_du,
      })
    })
  }

  return (
    <Button style={an_niu_feng_ge} ref={an_niu_yin_yong} onPress={xian_shi_cai_dan}>
      {zi_jie_dian}
      <Menu
        ref={cai_dan_yin_yong}
        menus={cai_dan_zu}
        center={zhong_xin}
        onPress={xiang_ying_an_xia}
        fontSize={zi_ti_da_xiao}
        height={gao_du_2}
        activeId={ji_huo_biao_shi}
      />
    </Button>
  )
}

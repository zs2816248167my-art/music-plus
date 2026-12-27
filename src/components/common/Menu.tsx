import { useImperativeHandle, forwardRef, useMemo, useRef, useState, type Ref } from 'react'
import { View, Animated, TouchableHighlight } from 'react-native'
import { useWindowSize } from '@/utils/hooks'

import Modal, { type ModalType } from './Modal'

import { createStyle } from '@/utils/tools'
import { useTheme } from '@/store/theme/hook'
import Text from './Text'
import { scaleSizeH, scaleSizeW } from '@/utils/pixelRatio'

const cai_dan_tiao_mu_gao_du = scaleSizeH(40)
const cai_dan_tiao_mu_kuan_du = scaleSizeW(100)

export interface Position { w: number, h: number, x: number, y: number, menuWidth?: number, menuHeight?: number }
export interface MenuSize { width?: number, height?: number }
export type Menus = Readonly<Array<{ action: string, label: string, disabled?: boolean }>>

const yang_shi = createStyle({
  mask: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    opacity: 0,
    backgroundColor: 'black',
  },
  menu: {
    position: 'absolute',
    // borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'lightgray',
    borderRadius: 2,
    backgroundColor: 'white',
    elevation: 3,
  },
  menuItem: {
    paddingLeft: 10,
    paddingRight: 10,
    // height: menuItemHeight,
    // width: menuItemWidth,
    // alignItems: 'center',
    justifyContent: 'center',
    // backgroundColor: '#ccc',
  },
  // menuText: {
  //   // textAlign: 'center',
  //   fontSize: 14,
  // },
})

interface Props<M extends Menus = Menus> {
  menus: Readonly<M>
  onPress?: (menu: M[number]) => void
  buttonPosition: Position
  menuSize: MenuSize
  onHide: () => void
  width?: number
  height?: number
  fontSize?: number
  center?: boolean
  activeId?: M[number]['action'] | null
}

const Menu = ({
  buttonPosition: an_niu_wei_zhi,
  menuSize: cai_dan_da_xiao_3,
  menus: cai_dan_zu_2,
  width: kuan_du_2,
  height: gao_du_2,
  onPress: xiang_ying_an_xia_2 = () => {},
  onHide: xiang_ying_yin_cang_2,
  activeId: ji_huo_biao_shi_2,
  fontSize: zi_ti_da_xiao_2 = 15,
  center: zhong_xin_2 = false,
}: Props) => {
  const zhu_ti = useTheme()
  const chuang_kou_da_xiao = useWindowSize()
  // const fadeAnim = useRef(new Animated.Value(0)).current
  // console.log(buttonPosition)

  const cai_dan_tiao_mu_feng_ge = useMemo(() => {
    return {
      width: kuan_du_2 ?? cai_dan_da_xiao_3.width ?? cai_dan_tiao_mu_kuan_du,
      height: gao_du_2 ?? cai_dan_da_xiao_3.height ?? cai_dan_tiao_mu_gao_du,
    }
  }, [cai_dan_da_xiao_3, kuan_du_2, gao_du_2])

  const cai_dan_feng_ge = useMemo(() => {
    let cai_dan_gao_du = cai_dan_zu_2.length * cai_dan_tiao_mu_feng_ge.height
    const ding_bu_gao_du = an_niu_wei_zhi.y - 20
    const di_bu_gao_du = chuang_kou_da_xiao.height - an_niu_wei_zhi.y - an_niu_wei_zhi.h - 20
    if (cai_dan_gao_du > ding_bu_gao_du && cai_dan_gao_du > di_bu_gao_du) cai_dan_gao_du = Math.max(ding_bu_gao_du, di_bu_gao_du)

    const cai_dan_kuan_du = cai_dan_tiao_mu_feng_ge.width
    const di_bu_bian_liang_space = chuang_kou_da_xiao.height - an_niu_wei_zhi.y - an_niu_wei_zhi.h - 20
    const you_bian_liang_space = chuang_kou_da_xiao.width - an_niu_wei_zhi.x - cai_dan_kuan_du
    const xian_shi_nei_di_bu = di_bu_bian_liang_space >= cai_dan_gao_du
    const xian_shi_nei_you = you_bian_liang_space >= cai_dan_kuan_du
    const zhen_feng_ge: {
      height: number
      width: number
      top: number
      left?: number
      right?: number
    } = {
      height: cai_dan_gao_du,
      top: xian_shi_nei_di_bu ? an_niu_wei_zhi.y + an_niu_wei_zhi.h : an_niu_wei_zhi.y - cai_dan_gao_du,
      width: cai_dan_kuan_du,
    }
    if (xian_shi_nei_you) {
      zhen_feng_ge.left = an_niu_wei_zhi.x
    } else {
      zhen_feng_ge.right = chuang_kou_da_xiao.width - an_niu_wei_zhi.x - an_niu_wei_zhi.w
    }
    return zhen_feng_ge
  }, [cai_dan_zu_2.length, cai_dan_tiao_mu_feng_ge, an_niu_wei_zhi, chuang_kou_da_xiao])

  const cai_dan_an_xia = (cai_dan_2: Menus[number]) => {
    // if (menu.disabled) return
    xiang_ying_an_xia_2(cai_dan_2)
    xiang_ying_yin_cang_2()
  }

  // console.log('render menu')
  // console.log(activeId)
  // console.log(menuStyle)
  // console.log(menuItemStyle)
  return (
    <View style={{ ...yang_shi.menu, ...cai_dan_feng_ge, backgroundColor: zhu_ti['c-content-background'] }} onStartShouldSetResponder={() => true}>
      <Animated.ScrollView keyboardShouldPersistTaps={'always'}>
        {
          cai_dan_zu_2.map((cai_dan, suo_yin) => (
            cai_dan.disabled
              ? (
                  <View
                    key={cai_dan.action}
                    style={{ ...yang_shi.menuItem, width: cai_dan_tiao_mu_feng_ge.width, height: cai_dan_tiao_mu_feng_ge.height, opacity: 0.4 }}
                  >
                    <Text style={{ textAlign: zhong_xin_2 ? 'center' : 'left' }} size={zi_ti_da_xiao_2} numberOfLines={1}>{cai_dan.label}</Text>
                  </View>
                )
              : cai_dan.action == ji_huo_biao_shi_2
                ? (
                    <View
                      key={cai_dan.action}
                      style={{ ...yang_shi.menuItem, width: cai_dan_tiao_mu_feng_ge.width, height: cai_dan_tiao_mu_feng_ge.height }}
                    >
                      <Text style={{ textAlign: zhong_xin_2 ? 'center' : 'left' }} color={zhu_ti['c-primary-font-active']} size={zi_ti_da_xiao_2} numberOfLines={1}>{cai_dan.label}</Text>
                    </View>
                  )
                : (
                    <TouchableHighlight
                      key={cai_dan.action}
                      style={{ ...yang_shi.menuItem, width: cai_dan_tiao_mu_feng_ge.width, height: cai_dan_tiao_mu_feng_ge.height }}
                      underlayColor={zhu_ti['c-primary-background-active']}
                      onPress={() => { cai_dan_an_xia(cai_dan) }}
                    >
                      <Text style={{ textAlign: zhong_xin_2 ? 'center' : 'left' }} size={zi_ti_da_xiao_2} numberOfLines={1}>{cai_dan.label}</Text>
                    </TouchableHighlight>
                  )

          ))
        }
      </Animated.ScrollView>
    </View>
  )
}

export interface MenuProps<M extends Menus = Menus> {
  menus: M
  onPress: (menu: M[number]) => void
  onHide?: () => void
  width?: number
  height?: number
  fontSize?: number
  center?: boolean
  activeId?: M[number]['action'] | null
}

export interface MenuType {
  show: (position: Position, menuSize?: MenuSize) => void
  hide: () => void
}

const Component = <M extends Menus>({ menus: cai_dan_zu, width: kuan_du, height: gao_du, activeId: ji_huo_biao_shi, onHide: xiang_ying_yin_cang, onPress: xiang_ying_an_xia, fontSize: zi_ti_da_xiao, center: zhong_xin }: MenuProps<M>, yin_yong: Ref<MenuType>) => {
  // console.log(visible)
  const dan_chuang_yin_yong = useRef<ModalType>(null)
  const [wei_zhi, ji_he_wei_zhi] = useState<Position>({ w: 0, h: 0, x: 0, y: 0 })
  const [cai_dan_da_xiao_2, ji_he_cai_dan_da_xiao] = useState<MenuSize>({ })
  const yin_cang = () => {
    dan_chuang_yin_yong.current?.setVisible(false)
  }
  useImperativeHandle(yin_yong, () => ({
    show(xin_wei_zhi, cai_dan_da_xiao) {
      ji_he_wei_zhi(xin_wei_zhi)
      if (cai_dan_da_xiao) ji_he_cai_dan_da_xiao(cai_dan_da_xiao)
      dan_chuang_yin_yong.current?.setVisible(true)
    },
    hide() {
      yin_cang()
    },
  }))

  return (
    <Modal onHide={xiang_ying_yin_cang} ref={dan_chuang_yin_yong}>
      <Menu menus={cai_dan_zu} width={kuan_du} height={gao_du} activeId={ji_huo_biao_shi} buttonPosition={wei_zhi} menuSize={cai_dan_da_xiao_2} onPress={xiang_ying_an_xia} onHide={yin_cang} fontSize={zi_ti_da_xiao} center={zhong_xin} />
    </Modal>
  )
}

// export default forwardRef(Component) as ForwardRefFn<MenuType>
export default forwardRef(Component) as <M extends Menus>(p: MenuProps<M> & { ref?: Ref<MenuType> }) => JSX.Element | null

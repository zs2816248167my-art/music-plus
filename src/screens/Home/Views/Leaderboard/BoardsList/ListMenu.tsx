import { useMemo, useRef, useImperativeHandle, forwardRef, useState } from 'react'
import { useI18n } from '@/lang'
import Menu, { type MenuType, type Position } from '@/components/common/Menu'

export interface SelectInfo {
  listId: string
  name: string
  index: number
}
const chu_shi_hua_xuan_ze_xin_xi = {}

export interface ListMenuProps {
  onPlay: (selectInfo: SelectInfo) => void
  onCollect: (selectInfo: SelectInfo) => void
  onHideMenu: () => void
}
export interface ListMenuType {
  show: (selectInfo: SelectInfo, position: Position) => void
}

export type {
  Position,
}

export default forwardRef<ListMenuType, ListMenuProps>((shu_xing, yin_yong) => {
  const fan_yi = useI18n()
  const [ke_jian, ji_he_ke_jian] = useState(false)
  const cai_dan_yin_yong = useRef<MenuType>(null)
  const xuan_ze_xin_xi_yin_yong = useRef<SelectInfo>(chu_shi_hua_xuan_ze_xin_xi as SelectInfo)

  useImperativeHandle(yin_yong, () => ({
    show(xuan_ze_xin_xi_2, wei_zhi) {
      xuan_ze_xin_xi_yin_yong.current = xuan_ze_xin_xi_2
      if (ke_jian) cai_dan_yin_yong.current?.show(wei_zhi)
      else {
        ji_he_ke_jian(true)
        requestAnimationFrame(() => {
          cai_dan_yin_yong.current?.show(wei_zhi)
        })
      }
    },
  }))

  const cai_dan_zu = useMemo(() => {
    return [
      { action: 'play', label: fan_yi('play') },
      { action: 'collect', label: fan_yi('collect') },
    ] as const
  }, [fan_yi])

  const chu_li_cai_dan_an_xia = ({ action: dong_zuo }: typeof cai_dan_zu[number]) => {
    const xuan_ze_xin_xi = xuan_ze_xin_xi_yin_yong.current
    switch (dong_zuo) {
      case 'play':
        shu_xing.onPlay(xuan_ze_xin_xi)
        break
      case 'collect':
        shu_xing.onCollect(xuan_ze_xin_xi)
        break
      default:
        break
    }
  }

  return (
    ke_jian
      ? <Menu ref={cai_dan_yin_yong} menus={cai_dan_zu} onPress={chu_li_cai_dan_an_xia} onHide={shu_xing.onHideMenu} />
      : null
  )
})


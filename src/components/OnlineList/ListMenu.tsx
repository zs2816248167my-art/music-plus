import { useRef, useImperativeHandle, forwardRef, useState } from 'react'
import { useI18n } from '@/lang'
import Menu, { type Menus, type MenuType, type Position } from '@/components/common/Menu'
import { hasDislike } from '@/core/dislikeList'
import { hasMusicUrlByMusic } from '@/utils/data'

export interface SelectInfo {
  musicInfo: LX.Music.MusicInfoOnline
  selectedList: LX.Music.MusicInfoOnline[]
  index: number
  single: boolean
}
const chu_shi_hua_xuan_ze_xin_xi = {}

const you_di_zhi_huan_cun_2 = async(yin_yue_xin_xi_2: LX.Music.MusicInfo) => {
  return hasMusicUrlByMusic(yin_yue_xin_xi_2)
}
export interface ListMenuProps {
  onPlay: (selectInfo: SelectInfo) => void
  onPlayLater: (selectInfo: SelectInfo) => void
  onAdd: (selectInfo: SelectInfo) => void
  onCopyName: (selectInfo: SelectInfo) => void
  onMusicSourceDetail: (selectInfo: SelectInfo) => void
  onRemoveCache: (selectInfo: SelectInfo) => void
  onDislikeMusic: (selectInfo: SelectInfo) => void
}
export interface ListMenuType {
  show: (selectInfo: SelectInfo, position: Position) => void
}

export type {
  Position,
}

export default forwardRef<ListMenuType, ListMenuProps>((shu_xing: ListMenuProps, yin_yong) => {
  const fan_yi = useI18n()
  const [ke_jian, ji_he_ke_jian] = useState(false)
  const cai_dan_yin_yong = useRef<MenuType>(null)
  const xuan_ze_xin_xi_yin_yong = useRef<SelectInfo>(chu_shi_hua_xuan_ze_xin_xi as SelectInfo)
  const [cai_dan_zu, ji_he_cai_dan_zu] = useState<Menus>([])

  useImperativeHandle(yin_yong, () => ({
    show(xuan_ze_xin_xi_2, wei_zhi) {
      xuan_ze_xin_xi_yin_yong.current = xuan_ze_xin_xi_2
      chu_li_ji_he_cai_dan(xuan_ze_xin_xi_2.musicInfo)
      if (ke_jian) cai_dan_yin_yong.current?.show(wei_zhi)
      else {
        ji_he_ke_jian(true)
        requestAnimationFrame(() => {
          cai_dan_yin_yong.current?.show(wei_zhi)
        })
      }
    },
  }))

  const chu_li_ji_he_cai_dan = (yin_yue_xin_xi: LX.Music.MusicInfo) => {
    let you_di_zhi_huan_cun = false
    const cai_dan = [
      { action: 'play', label: fan_yi('play') },
      { action: 'playLater', label: fan_yi('play_later') },
      // { action: 'download', label: '下载' },
      { action: 'add', label: fan_yi('add_to') },
      { action: 'copyName', label: fan_yi('copy_name') },
      { action: 'musicSourceDetail', label: fan_yi('music_source_detail') },
      { action: 'removeCache', disabled: !you_di_zhi_huan_cun, label: fan_yi('list_remove_cache') },
      { action: 'dislike', label: fan_yi('dislike'), disabled: hasDislike(yin_yue_xin_xi) },
    ]
    ji_he_cai_dan_zu(cai_dan)
    void you_di_zhi_huan_cun_2(yin_yue_xin_xi).then((nei_bu_you_di_zhi_huan_cun) => {
      let shi_fou_yi_geng_xin = false
      if (you_di_zhi_huan_cun != nei_bu_you_di_zhi_huan_cun) {
        you_di_zhi_huan_cun = nei_bu_you_di_zhi_huan_cun
        cai_dan[cai_dan.findIndex(qu_mu => qu_mu.action == 'removeCache')].disabled = !you_di_zhi_huan_cun
        shi_fou_yi_geng_xin ||= true
      }

      if (shi_fou_yi_geng_xin) ji_he_cai_dan_zu([...cai_dan])
    })
  }

  const chu_li_cai_dan_an_xia = ({ action: dong_zuo }: typeof cai_dan_zu[number]) => {
    const xuan_ze_xin_xi = xuan_ze_xin_xi_yin_yong.current
    switch (dong_zuo) {
      case 'play':
        shu_xing.onPlay(xuan_ze_xin_xi)
        break
      case 'playLater':
        shu_xing.onPlayLater(xuan_ze_xin_xi)
        break
      case 'add':
        shu_xing.onAdd(xuan_ze_xin_xi)
        break
      case 'copyName':
        shu_xing.onCopyName(xuan_ze_xin_xi)
        break
      case 'musicSourceDetail':
        shu_xing.onMusicSourceDetail(xuan_ze_xin_xi)
        // setVIsibleMusicPosition(true)
        break
      case 'removeCache':
        shu_xing.onRemoveCache(xuan_ze_xin_xi)
        break
      case 'dislike':
        shu_xing.onDislikeMusic(xuan_ze_xin_xi)
        break
      default:
        break
    }
  }

  return (
    ke_jian
      ? <Menu ref={cai_dan_yin_yong} menus={cai_dan_zu} onPress={chu_li_cai_dan_an_xia} />
      : null
  )
})

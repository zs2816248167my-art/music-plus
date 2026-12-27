import { useRef, useImperativeHandle, forwardRef, useState } from 'react'
import { useI18n } from '@/lang'
import Menu, { type Menus, type MenuType, type Position } from '@/components/common/Menu'
import { hasDislike } from '@/core/dislikeList'
import { existsFile } from '@/utils/fs'
import { hasMusicUrlByMusic } from '@/utils/data'

export interface SelectInfo {
  musicInfo: LX.Music.MusicInfo
  selectedList: LX.Music.MusicInfo[]
  index: number
  listId: string
  single: boolean
}
const chu_shi_hua_xuan_ze_xin_xi = {}

export interface ListMenuProps {
  onPlay: (selectInfo: SelectInfo) => void
  onPlayLater: (selectInfo: SelectInfo) => void
  onAdd: (selectInfo: SelectInfo) => void
  onMove: (selectInfo: SelectInfo) => void
  onEditMetadata: (selectInfo: SelectInfo) => void
  onCopyName: (selectInfo: SelectInfo) => void
  onChangePosition: (selectInfo: SelectInfo) => void
  onToggleSource: (selectInfo: SelectInfo) => void
  onMusicSourceDetail: (selectInfo: SelectInfo) => void
  onRemoveCache: (selectInfo: SelectInfo) => void
  onDislikeMusic: (selectInfo: SelectInfo) => void
  onRemove: (selectInfo: SelectInfo) => void
}
export interface ListMenuType {
  show: (selectInfo: SelectInfo, position: Position) => void
}

export type {
  Position,
}

const you_bian_ji_yuan_shu_ju = async(yin_yue_xin_xi_3: LX.Music.MusicInfo) => {
  if (yin_yue_xin_xi_3.source != 'local') return false
  return existsFile(yin_yue_xin_xi_3.meta.filePath)
}
const you_di_zhi_huan_cun_2 = async(yin_yue_xin_xi_2: LX.Music.MusicInfo) => {
  return hasMusicUrlByMusic(yin_yue_xin_xi_2)
}
export default forwardRef<ListMenuType, ListMenuProps>((shu_xing, yin_yong) => {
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
    let edit_metadata = false
    let you_di_zhi_huan_cun = false
    const shi_fou_ben_di = yin_yue_xin_xi.source == 'local'
    const cai_dan = [
      { action: 'play', label: fan_yi('play') },
      { action: 'playLater', label: fan_yi('play_later') },
      // { action: 'download', label: '下载' },
      { action: 'add', label: fan_yi('add_to') },
      { action: 'move', label: fan_yi('move_to') },
      { action: 'changePosition', label: fan_yi('change_position') },
      { action: 'toggleSource', label: fan_yi('toggle_source') },
      { action: 'copyName', label: fan_yi('copy_name') },
      { action: 'musicSourceDetail', disabled: shi_fou_ben_di, label: fan_yi('music_source_detail') },
      { action: 'removeCache', disabled: !you_di_zhi_huan_cun, label: fan_yi('list_remove_cache') },
      // { action: 'musicSearch', label: t('music_search') },
      { action: 'dislike', disabled: hasDislike(yin_yue_xin_xi), label: fan_yi('dislike') },
      { action: 'remove', label: fan_yi('delete') },
    ]
    if (shi_fou_ben_di) cai_dan.splice(5, 0, { action: 'editMetadata', disabled: !edit_metadata, label: fan_yi('edit_metadata') })
    ji_he_cai_dan_zu(cai_dan)
    void Promise.all([shi_fou_ben_di ? you_bian_ji_yuan_shu_ju(yin_yue_xin_xi) : Promise.resolve(false), you_di_zhi_huan_cun_2(yin_yue_xin_xi)]).then(([nei_bu_bian_ji_yuan_shu_ju, nei_bu_you_di_zhi_huan_cun]) => {
      // console.log(_edit_metadata)
      let shi_fou_yi_geng_xin = false
      if (edit_metadata != nei_bu_bian_ji_yuan_shu_ju) {
        edit_metadata = nei_bu_bian_ji_yuan_shu_ju
        cai_dan[cai_dan.findIndex(qu_mu_2 => qu_mu_2.action == 'editMetadata')].disabled = !edit_metadata
        shi_fou_yi_geng_xin ||= true
      }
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
        // isMoveRef.current = false
        // selectedListRef.current.length
        //   ? setVisibleMusicMultiAddModal(true)
        //   : setVisibleMusicAddModal(true)
        break
      case 'move':
        shu_xing.onMove(xuan_ze_xin_xi)
        // isMoveRef.current = true
        // selectedListRef.current.length
        //   ? setVisibleMusicMultiAddModal(true)
        //   : setVisibleMusicAddModal(true)
        break
      case 'editMetadata':
        shu_xing.onEditMetadata(xuan_ze_xin_xi)
        break
      case 'copyName':
        shu_xing.onCopyName(xuan_ze_xin_xi)
        break
      case 'changePosition':
        shu_xing.onChangePosition(xuan_ze_xin_xi)
        // setVIsibleMusicPosition(true)
        break
      case 'toggleSource':
        shu_xing.onToggleSource(xuan_ze_xin_xi)
        // setVIsibleMusicPosition(true)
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
      case 'remove':
        shu_xing.onRemove(xuan_ze_xin_xi)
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

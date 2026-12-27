import { useRef, useImperativeHandle, forwardRef, useState } from 'react'
import { useI18n } from '@/lang'
import Menu, { type Menus, type MenuType, type Position } from '@/components/common/Menu'
import { LIST_IDS } from '@/config/constant'
import musicSdk from '@/utils/musicSdk'
import { scaleSizeW } from '@/utils/pixelRatio'
import listState from '@/store/list/state'
import { getListUpdateInfo } from '@/utils/data'
import { toggleAutoListSync } from '@/core/autoListSync'
import { toast } from '@/utils/tools'

export interface SelectInfo {
  listInfo: LX.List.MyListInfo
  // selectedList: LX.Music.MusicInfo[]
  index: number
  // listId: string
  // single: boolean
}
const chu_shi_hua_xuan_ze_xin_xi = {}

const cai_dan_tiao_mu_kuan_du = scaleSizeW(110)


export interface ListMenuProps {
  onNew: (position: number) => void
  onRename: (listInfo: LX.List.UserListInfo) => void
  onCover?: (listInfo: LX.List.MyListInfo) => void
  onSort: (listInfo: LX.List.MyListInfo) => void
  onDuplicateMusic: (listInfo: LX.List.MyListInfo) => void
  onImport: (listInfo: LX.List.MyListInfo, index: number) => void
  onExport: (listInfo: LX.List.MyListInfo, index: number) => void
  onSync: (listInfo: LX.List.UserListInfo) => void
  onSelectLocalFile: (listInfo: LX.List.MyListInfo, index: number) => void
  onRemove: (listInfo: LX.List.UserListInfo) => void
}
export interface ListMenuType {
  show: (selectInfo: SelectInfo, position: Position) => void
}

export type {
  Position,
}

export default forwardRef<ListMenuType, ListMenuProps>(({
  onNew: xiang_ying_xin,
  onRename: xiang_ying_chong_ming,
  onCover: xiang_ying_feng_mian,
  onSort: xiang_ying_pai_xu,
  onDuplicateMusic: xiang_ying_bian_liang_duplicate_yin_yue,
  onImport: xiang_ying_dao_ru,
  onExport: xiang_ying_dao_chu,
  onSync: xiang_ying_tong_bu,
  onSelectLocalFile: xiang_ying_xuan_ze_ben_di_wen_jian,
  onRemove: xiang_ying_yi_chu,
}, yin_yong) => {
  const fan_yi = useI18n()
  const cai_dan_yin_yong = useRef<MenuType>(null)
  const xuan_ze_xin_xi_yin_yong = useRef<SelectInfo>(chu_shi_hua_xuan_ze_xin_xi as SelectInfo)
  const [cai_dan_zu, ji_he_cai_dan_zu] = useState<Menus>([])
  const [ke_jian, ji_he_ke_jian] = useState(false)

  useImperativeHandle(yin_yong, () => ({
    show(xuan_ze_xin_xi_2, wei_zhi) {
      xuan_ze_xin_xi_yin_yong.current = xuan_ze_xin_xi_2
      ji_he_cai_dan_zu([])
      void chu_li_ji_he_cai_dan(xuan_ze_xin_xi_2.listInfo)
      if (ke_jian) cai_dan_yin_yong.current?.show(wei_zhi)
      else {
        ji_he_ke_jian(true)
        requestAnimationFrame(() => {
          cai_dan_yin_yong.current?.show(wei_zhi)
        })
      }
    },
  }))

  const chu_li_ji_he_cai_dan = async(lie_biao_xin_xi: LX.List.MyListInfo) => {
    const geng_xin_xi = await getListUpdateInfo().catch(() => { const kong: LX.List.ListUpdateInfo = {}; return kong })
    if (xuan_ze_xin_xi_yin_yong.current.listInfo.id != lie_biao_xin_xi.id) return
    let chong_ming = false
    let tong_bu = false
    let yi_chu = false
    let ben_di_wen_jian = !listState.fetchingListStatus[lie_biao_xin_xi.id]
    let yong_hu_lie_biao: LX.List.UserListInfo
    switch (lie_biao_xin_xi.id) {
      case LIST_IDS.DEFAULT:
      case LIST_IDS.LOVE:
        break
      default:
        yong_hu_lie_biao = lie_biao_xin_xi as LX.List.UserListInfo
        chong_ming = true
        yi_chu = true
        tong_bu = !!(yong_hu_lie_biao.source && yong_hu_lie_biao.sourceListId && (yong_hu_lie_biao.sourceListId.startsWith('board__') || musicSdk[yong_hu_lie_biao.source]?.songList))
        break
    }

    ji_he_cai_dan_zu([
      { action: 'new', label: fan_yi('list_create') },
      { action: 'rename', disabled: !chong_ming, label: fan_yi('list_rename') },
      ...(xiang_ying_feng_mian ? [{ action: 'cover', label: '更换封面' }] : []),
      { action: 'sort', label: fan_yi('list_sort') },
      { action: 'duplicateMusic', label: fan_yi('lists__duplicate') },
      { action: 'local_file', disabled: !ben_di_wen_jian, label: fan_yi('list_select_local_file') },
      { action: 'sync', disabled: !tong_bu || !ben_di_wen_jian, label: fan_yi('list_sync') },
      { action: 'autoSync', disabled: !tong_bu, label: geng_xin_xi[lie_biao_xin_xi.id]?.isAutoUpdate ? '关闭自动同步' : '开启自动同步' },
      { action: 'import', label: '导入备份文件' },
      { action: 'export', label: fan_yi('list_export') },
      // { action: 'changePosition', label: t('change_position') },
      { action: 'remove', disabled: !yi_chu, label: fan_yi('list_remove') },
    ])
  }

  const chu_li_cai_dan_an_xia = ({ action: dong_zuo }: typeof cai_dan_zu[number]) => {
    const xuan_ze_xin_xi = xuan_ze_xin_xi_yin_yong.current
    switch (dong_zuo) {
      case 'new':
        xiang_ying_xin(Math.max(xuan_ze_xin_xi.index - 1, 0))
        break
      case 'rename':
        xiang_ying_chong_ming(xuan_ze_xin_xi.listInfo as LX.List.UserListInfo)
        break
      case 'cover':
        xiang_ying_feng_mian?.(xuan_ze_xin_xi.listInfo)
        break
      case 'sort':
        xiang_ying_pai_xu(xuan_ze_xin_xi.listInfo)
        break
      case 'duplicateMusic':
        xiang_ying_bian_liang_duplicate_yin_yue(xuan_ze_xin_xi.listInfo)
        break
      case 'import':
        xiang_ying_dao_ru(xuan_ze_xin_xi.listInfo, xuan_ze_xin_xi.index)
        break
      case 'export':
        xiang_ying_dao_chu(xuan_ze_xin_xi.listInfo, xuan_ze_xin_xi.index)
        break
      case 'sync':
        xiang_ying_tong_bu(xuan_ze_xin_xi.listInfo as LX.List.UserListInfo)
        break
      case 'autoSync':
        void toggleAutoListSync(xuan_ze_xin_xi.listInfo as LX.List.UserListInfo).catch(() => { toast('自动同步设置失败，请重试') })
        break
        // case 'changePosition':

        //   break
      case 'local_file':
        xiang_ying_xuan_ze_ben_di_wen_jian(xuan_ze_xin_xi.listInfo, xuan_ze_xin_xi.index)
        break
      case 'remove':
        xiang_ying_yi_chu(xuan_ze_xin_xi.listInfo as LX.List.UserListInfo)
        break

      default:
        break
    }
  }

  return (
    ke_jian
      ? <Menu
          ref={cai_dan_yin_yong}
          menus={cai_dan_zu}
          onPress={chu_li_cai_dan_an_xia}
          width={cai_dan_tiao_mu_kuan_du}
        />
      : null
  )
})

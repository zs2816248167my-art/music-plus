import { forwardRef, useImperativeHandle, useRef, useState } from 'react'
import Dialog, { type DialogType } from '@/components/common/Dialog'
import { toast } from '@/utils/tools'
import Title from './Title'
import List from './List'
import { useI18n } from '@/lang'
import { addListMusics, moveListMusics } from '@/core/list'
import settingState from '@/store/setting/state'

export interface SelectInfo {
  selectedList: LX.Music.MusicInfo[]
  listId: string
  isMove: boolean
  // single: boolean
}
const chu_shi_hua_xuan_ze_xin_xi = { selectedList: [], listId: '', isMove: false }

export interface MusicMultiAddModalProps {
  onAdded?: () => void
  // onRename: (listInfo: LX.List.UserListInfo) => void
  // onImport: (listInfo: LX.List.MyListInfo, index: number) => void
  // onExport: (listInfo: LX.List.MyListInfo, index: number) => void
  // onSync: (listInfo: LX.List.UserListInfo) => void
  // onRemove: (listInfo: LX.List.UserListInfo) => void
}
export interface MusicMultiAddModalType {
  show: (info: SelectInfo) => void
}

export default forwardRef<MusicMultiAddModalType, MusicMultiAddModalProps>(({ onAdded: xiang_ying_yi_tian_jia }, yin_yong) => {
  const fan_yi = useI18n()
  const dui_hua_kuang_yin_yong = useRef<DialogType>(null)
  const [xuan_ze_xin_xi_2, ji_he_xuan_ze_xin_xi] = useState<SelectInfo>(chu_shi_hua_xuan_ze_xin_xi)

  useImperativeHandle(yin_yong, () => ({
    show(xuan_ze_xin_xi) {
      ji_he_xuan_ze_xin_xi(xuan_ze_xin_xi)

      requestAnimationFrame(() => {
        dui_hua_kuang_yin_yong.current?.setVisible(true)
      })
    },
  }))

  const chu_li_yin_cang = () => {
    requestAnimationFrame(() => {
      ji_he_xuan_ze_xin_xi({ ...xuan_ze_xin_xi_2, selectedList: [] })
    })
  }

  const chu_li_xuan_ze = (lie_biao_xin_xi: LX.List.MyListInfo) => {
    dui_hua_kuang_yin_yong.current?.setVisible(false)
    if (xuan_ze_xin_xi_2.isMove) {
      void moveListMusics(xuan_ze_xin_xi_2.listId, lie_biao_xin_xi.id,
        [...xuan_ze_xin_xi_2.selectedList],
        settingState.setting['list.addMusicLocationType'],
      ).then(() => {
        xiang_ying_yi_tian_jia?.()
        toast(fan_yi('list_edit_action_tip_move_success'))
      }).catch(() => {
        toast(fan_yi('list_edit_action_tip_move_failed'))
      })
    } else {
      void addListMusics(lie_biao_xin_xi.id,
        [...xuan_ze_xin_xi_2.selectedList],
        settingState.setting['list.addMusicLocationType'],
      ).then(() => {
        xiang_ying_yi_tian_jia?.()
        toast(fan_yi('list_edit_action_tip_add_success'))
      }).catch(() => {
        toast(fan_yi('list_edit_action_tip_add_failed'))
      })
    }
  }

  return (
    <Dialog ref={dui_hua_kuang_yin_yong} onHide={chu_li_yin_cang}>
      {
        xuan_ze_xin_xi_2.selectedList.length
          ? (<>
              <Title selectedList={xuan_ze_xin_xi_2.selectedList} isMove={xuan_ze_xin_xi_2.isMove} />
              <List listId={xuan_ze_xin_xi_2.listId} onPress={chu_li_xuan_ze} />
            </>)
          : null
      }
    </Dialog>
  )
})


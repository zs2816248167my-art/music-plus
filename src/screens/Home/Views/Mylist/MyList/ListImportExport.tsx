import ChoosePath, { type ChoosePathType } from '@/components/common/ChoosePath'
import { LXM_FILE_EXT_RXP } from '@/config/constant'
import { forwardRef, useImperativeHandle, useRef, useState } from 'react'
import { handleExport, handleImport, handleImportMediaFile } from './listAction'

export interface SelectInfo {
  listInfo: LX.List.MyListInfo
  // selectedList: LX.Music.MusicInfo[]
  index: number
  // listId: string
  // single: boolean
  action: 'import' | 'export' | 'selectFile'
}
const chu_shi_hua_xuan_ze_xin_xi = {}

// export interface ListImportExportProps {
//   // onRename: (listInfo: LX.List.UserListInfo) => void
//   // onImport: (index: number) => void
//   // onExport: (listInfo: LX.List.MyListInfo) => void
//   // onSync: (listInfo: LX.List.UserListInfo) => void
//   // onRemove: (listInfo: LX.List.MyListInfo) => void
// }
export interface ListImportExportType {
  import: (listInfo: LX.List.MyListInfo, index: number) => void
  export: (listInfo: LX.List.MyListInfo, index: number) => void
  selectFile: (listInfo: LX.List.MyListInfo, index: number) => void
}

export default forwardRef<ListImportExportType, {}>((shu_xing, yin_yong) => {
  const [ke_jian, ji_he_ke_jian] = useState(false)
  const xuan_ze_lu_jing_yin_yong = useRef<ChoosePathType>(null)
  const xuan_ze_xin_xi_yin_yong = useRef<SelectInfo>((chu_shi_hua_xuan_ze_xin_xi as SelectInfo))
  // console.log('render import export')

  useImperativeHandle(yin_yong, () => ({
    import(lie_biao_xin_xi_3, suo_yin_3) {
      xuan_ze_xin_xi_yin_yong.current = {
        action: 'import',
        listInfo: lie_biao_xin_xi_3,
        index: suo_yin_3,
      }
      if (ke_jian) {
        xuan_ze_lu_jing_yin_yong.current?.show({
          title: global.i18n.t('list_import_part_desc'),
          dirOnly: false,
          filter: LXM_FILE_EXT_RXP,
        })
      } else {
        ji_he_ke_jian(true)
        requestAnimationFrame(() => {
          xuan_ze_lu_jing_yin_yong.current?.show({
            title: global.i18n.t('list_import_part_desc'),
            dirOnly: false,
            filter: LXM_FILE_EXT_RXP,
          })
        })
      }
    },
    export(lie_biao_xin_xi_2, suo_yin_2) {
      xuan_ze_xin_xi_yin_yong.current = {
        action: 'export',
        listInfo: lie_biao_xin_xi_2,
        index: suo_yin_2,
      }
      if (ke_jian) {
        xuan_ze_lu_jing_yin_yong.current?.show({
          title: global.i18n.t('list_export_part_desc'),
          dirOnly: true,
          filter: LXM_FILE_EXT_RXP,
        })
      } else {
        ji_he_ke_jian(true)
        requestAnimationFrame(() => {
          xuan_ze_lu_jing_yin_yong.current?.show({
            title: global.i18n.t('list_export_part_desc'),
            dirOnly: true,
            filter: LXM_FILE_EXT_RXP,
          })
        })
      }
    },
    selectFile(lie_biao_xin_xi, suo_yin) {
      xuan_ze_xin_xi_yin_yong.current = {
        action: 'selectFile',
        listInfo: lie_biao_xin_xi,
        index: suo_yin,
      }
      if (ke_jian) {
        xuan_ze_lu_jing_yin_yong.current?.show({
          title: global.i18n.t('list_select_local_file_desc'),
          dirOnly: true,
          isPersist: true,
        })
      } else {
        ji_he_ke_jian(true)
        requestAnimationFrame(() => {
          xuan_ze_lu_jing_yin_yong.current?.show({
            title: global.i18n.t('list_select_local_file_desc'),
            dirOnly: true,
            isPersist: true,
          })
        })
      }
    },
  }))


  const xiang_ying_que_ren_lu_jing = (lu_jing: string) => {
    switch (xuan_ze_xin_xi_yin_yong.current.action) {
      case 'import':
        handleImport(lu_jing, xuan_ze_xin_xi_yin_yong.current.index)
        break
      case 'export':
        handleExport(xuan_ze_xin_xi_yin_yong.current.listInfo, lu_jing)
        break
      case 'selectFile':
        void handleImportMediaFile(xuan_ze_xin_xi_yin_yong.current.listInfo, lu_jing)
        break
    }
  }

  return (
    ke_jian
      ? <ChoosePath ref={xuan_ze_lu_jing_yin_yong} onConfirm={xiang_ying_que_ren_lu_jing} />
      : null
  )
})

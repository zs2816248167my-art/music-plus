import ChoosePath, { type ChoosePathType } from '@/components/common/ChoosePath'
import { USER_API_SOURCE_FILE_EXT_RXP } from '@/config/constant'
import { forwardRef, useImperativeHandle, useRef, useState } from 'react'
import { handleImportLocalFile } from './action'

export interface SelectInfo {
  // listInfo: LX.List.MyListInfo
  // selectedList: LX.Music.MusicInfo[]
  // index: number
  // listId: string
  // single: boolean
  action: 'import'
}
const chu_shi_hua_xuan_ze_xin_xi = {}

// export interface ScriptImportExportProps {
//   // onRename: (listInfo: LX.List.UserListInfo) => void
//   // onImport: (index: number) => void
//   // onExport: (listInfo: LX.List.MyListInfo) => void
//   // onSync: (listInfo: LX.List.UserListInfo) => void
//   // onRemove: (listInfo: LX.List.MyListInfo) => void
// }
export interface ScriptImportExportType {
  import: () => void
  // export: (listInfo: LX.List.MyListInfo, index: number) => void
}

export default forwardRef<ScriptImportExportType, {}>((shu_xing, yin_yong) => {
  const [ke_jian, ji_he_ke_jian] = useState(false)
  const xuan_ze_lu_jing_yin_yong = useRef<ChoosePathType>(null)
  const xuan_ze_xin_xi_yin_yong = useRef<SelectInfo>((chu_shi_hua_xuan_ze_xin_xi as SelectInfo))
  // console.log('render import export')

  useImperativeHandle(yin_yong, () => ({
    import() {
      xuan_ze_xin_xi_yin_yong.current = {
        action: 'import',
      }
      if (ke_jian) {
        xuan_ze_lu_jing_yin_yong.current?.show({
          title: global.i18n.t('user_api_import_desc'),
          dirOnly: false,
          filter: USER_API_SOURCE_FILE_EXT_RXP,
        })
      } else {
        ji_he_ke_jian(true)
        requestAnimationFrame(() => {
          xuan_ze_lu_jing_yin_yong.current?.show({
            title: global.i18n.t('user_api_import_desc'),
            dirOnly: false,
            filter: USER_API_SOURCE_FILE_EXT_RXP,
          })
        })
      }
    },
    // export(listInfo, index) {
    //   selectInfoRef.current = {
    //     action: 'export',
    //     listInfo,
    //     index,
    //   }
    //   if (visible) {
    //     choosePathRef.current?.show({
    //       title: global.i18n.t('list_export_part_desc'),
    //       dirOnly: true,
    //       filter: LXM_FILE_EXT_RXP,
    //     })
    //   } else {
    //     setVisible(true)
    //     requestAnimationFrame(() => {
    //       choosePathRef.current?.show({
    //         title: global.i18n.t('list_export_part_desc'),
    //         dirOnly: true,
    //         filter: LXM_FILE_EXT_RXP,
    //       })
    //     })
    //   }
    // },
  }))


  const xiang_ying_que_ren_lu_jing = (lu_jing: string) => {
    switch (xuan_ze_xin_xi_yin_yong.current.action) {
      case 'import':
        handleImportLocalFile(lu_jing)
        break
      // case 'export':
      //   handleExport(selectInfoRef.current.listInfo, path)
      //   break
    }
  }

  return (
    ke_jian
      ? <ChoosePath ref={xuan_ze_lu_jing_yin_yong} onConfirm={xiang_ying_que_ren_lu_jing} />
      : null
  )
})

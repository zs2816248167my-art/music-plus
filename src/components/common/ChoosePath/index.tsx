import { useState, useRef, forwardRef, useImperativeHandle } from 'react'
// import { StyleSheet, View, Text, StatusBar, ScrollView } from 'react-native'

// import { useGetter, useDispatch } from '@/store'
import List, { type ListType } from './List'

import ConfirmAlert, { type ConfirmAlertType } from '@/components/common/ConfirmAlert'
import { toast, TEMP_FILE_PATH, checkStoragePermissions, requestStoragePermission, confirmDialog } from '@/utils/tools'
import { useI18n } from '@/lang'
import { selectFile, unlink } from '@/utils/fs'
import { useUnmounted } from '@/utils/hooks'
import settingState from '@/store/setting/state'
import { log } from '@/utils/log'
import { updateSetting } from '@/core/common'

export interface ReadOptions {
  title: string
  isPersist?: boolean
  dirOnly?: boolean
  filter?: string[]
}
const chu_shi_hua_du_qu_xuan_xiang = {}

interface ChoosePathProps {
  onConfirm: (path: string) => void
}

export interface ChoosePathType {
  show: (options: ReadOptions) => void
}

export default forwardRef<ChoosePathType, ChoosePathProps>(({
  onConfirm: xiang_ying_que_ren = () => {},
}: ChoosePathProps, yin_yong) => {
  const fan_yi = useI18n()
  const lie_biao_yin_yong = useRef<ListType>(null)
  const que_ren_jing_gao_yin_yong = useRef<ConfirmAlertType>(null)
  const [bian_liang_deny, ji_he_bian_liang_deny] = useState(false)
  const du_qu_xuan_xiang = useRef<ReadOptions>(chu_shi_hua_du_qu_xuan_xiang as ReadOptions)
  const shi_fou_yi_xie_zai = useUnmounted()

  const chu_li_da_kai_bian_liang_external_cun_chu = async(xuan_xiang_2: ReadOptions) => {
    return checkStoragePermissions().then(shi_fou_bian_liang_granted => {
      du_qu_xuan_xiang.current = xuan_xiang_2
      if (shi_fou_bian_liang_granted) {
        lie_biao_yin_yong.current?.show(xuan_xiang_2.title, '', xuan_xiang_2.dirOnly, xuan_xiang_2.filter)
      } else {
        que_ren_jing_gao_yin_yong.current?.setVisible(true)
      }
    })
  }

  useImperativeHandle(yin_yong, () => ({
    show(xuan_xiang) {
      if (!settingState.setting['common.useSystemFileSelector'] || xuan_xiang.dirOnly) {
        // if (options.isPersist) {
        void chu_li_da_kai_bian_liang_external_cun_chu(xuan_xiang)
        // } else {
        //   void selectManagedFolder().then((dir) => {
        //     if (!dir || isUnmounted.current) return
        //     listRef.current?.show(options.title, dir.path, options.dirOnly, options.filter)
        //   })
        // }
      } else {
        void selectFile({
          extTypes: xuan_xiang.filter,
          toPath: TEMP_FILE_PATH,
        }).then((wen_jian) => {
          // console.log(file)
          if (!wen_jian || shi_fou_yi_xie_zai.current) return
          if (xuan_xiang.filter && !xuan_xiang.filter.some(kuo_zhan_ming => wen_jian.data.toLowerCase().endsWith('.' + kuo_zhan_ming))) {
            toast(fan_yi('storage_file_no_match'), 'long')
            void unlink(wen_jian.data)
            return
          }
          xiang_ying_que_ren(wen_jian.data)
        }).catch(cuo_wu => {
          if (shi_fou_yi_xie_zai.current) return
          log.warn('open document failed: ' + cuo_wu.message)
          void confirmDialog({
            message: fan_yi('storage_file_no_select_file_failed_tip'),
            bgClose: false,
          }).then((que_ren) => {
            if (!que_ren) {
              toast(fan_yi('disagree_tip'), 'long')
              return
            }
            updateSetting({ 'common.useSystemFileSelector': false })
            void chu_li_da_kai_bian_liang_external_cun_chu(xuan_xiang)
          })
        })
      }
    },
  }))

  const chu_li_lian_xiang_zu_qu_xiao = () => {
    toast(fan_yi('disagree_tip'), 'long')
  }
  const chu_li_lian_xiang_zu_que_ren = () => {
    que_ren_jing_gao_yin_yong.current?.setVisible(false)
    void requestStoragePermission().then(jie_guo => {
      // console.log(result)
      ji_he_bian_liang_deny(jie_guo == null)
      if (jie_guo) {
        lie_biao_yin_yong.current?.show(du_qu_xuan_xiang.current.title, '', du_qu_xuan_xiang.current.dirOnly, du_qu_xuan_xiang.current.filter)
      } else {
        toast(fan_yi('storage_permission_tip_disagree'), 'long')
      }
    })
  }
  const xiang_ying_lu_jing_que_ren = (lu_jing: string) => {
    lie_biao_yin_yong.current?.hide()
    xiang_ying_que_ren(lu_jing)
  }

  return (
    <>
      <List ref={lie_biao_yin_yong} onConfirm={xiang_ying_lu_jing_que_ren} />
      <ConfirmAlert
        ref={que_ren_jing_gao_yin_yong}
        onCancel={chu_li_lian_xiang_zu_qu_xiao}
        onConfirm={chu_li_lian_xiang_zu_que_ren}
        bgHide={false}
        closeBtn={false}
        showConfirm={!bian_liang_deny}
        cancelText={fan_yi('disagree')}
        confirmText={fan_yi('agree')}
        text={fan_yi(bian_liang_deny ? 'storage_permission_tip_disagree_ask_again' : 'storage_permission_tip_request')} />
    </>
  )
})

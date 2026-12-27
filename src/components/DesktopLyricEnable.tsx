import { forwardRef, useImperativeHandle, useRef, useState } from 'react'

import ConfirmAlert, { type ConfirmAlertType } from '@/components/common/ConfirmAlert'

import { toast } from '@/utils/tools'

import { useI18n } from '@/lang'
import { checkDesktopLyricOverlayPermission, hideDesktopLyric, openDesktopLyricOverlayPermissionActivity, showDesktopLyric } from '@/core/desktopLyric'
import { updateSetting } from '@/core/common'

export interface DesktopLyricEnableType {
  setEnabled: (enabled: boolean) => void
}

export default forwardRef<DesktopLyricEnableType, {}>((shu_xing, yin_yong) => {
  const fan_yi = useI18n()
  const [ke_jian, ji_he_ke_jian] = useState(false)
  // const setIsShowDesktopLyric = useDispatch('common', 'setIsShowDesktopLyric')
  const que_ren_jing_gao_yin_yong = useRef<ConfirmAlertType>(null)

  useImperativeHandle(yin_yong, () => ({
    setEnabled(yi_qi_yong) {
      void chu_li_bian_geng_qi_yong_zhuo_mian_ge_ci(yi_qi_yong)
    },
  }))

  const chu_li_xian_shi_dan_chuang = () => {
    if (ke_jian) que_ren_jing_gao_yin_yong.current?.setVisible(true)
    else {
      ji_he_ke_jian(true)
      requestAnimationFrame(() => {
        que_ren_jing_gao_yin_yong.current?.setVisible(true)
      })
    }
  }
  const chu_li_bian_geng_qi_yong_zhuo_mian_ge_ci = async(shi_fou_qi_yong: boolean) => {
    if (shi_fou_qi_yong) {
      try {
        await checkDesktopLyricOverlayPermission()
        await showDesktopLyric()
      } catch (cuo_wu) {
        console.log(cuo_wu)
        chu_li_xian_shi_dan_chuang()
        // return false
      }
    } else await hideDesktopLyric()
    // return true
    updateSetting({ 'desktopLyric.enable': shi_fou_qi_yong })
  }

  const chu_li_lian_xiang_zu_qu_xiao = () => {
    updateSetting({ 'desktopLyric.enable': false })
    toast(fan_yi('disagree_tip'), 'long')
  }
  const chu_li_lian_xiang_zu_que_ren = () => {
    que_ren_jing_gao_yin_yong.current?.setVisible(false)
    void openDesktopLyricOverlayPermissionActivity()
  }

  return (
    ke_jian
      ? (
          <ConfirmAlert
            ref={que_ren_jing_gao_yin_yong}
            onCancel={chu_li_lian_xiang_zu_qu_xiao}
            onConfirm={chu_li_lian_xiang_zu_que_ren}
            bgHide={false}
            closeBtn={false}
            cancelText={fan_yi('disagree')}
            confirmText={fan_yi('agree_go')}
            text={fan_yi('setting_lyric_desktop_permission_tip')} />
        )
      : null
  )
})

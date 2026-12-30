// import { createStyle } from '@/utils/tools'
import { useImperativeHandle, forwardRef, useState, useMemo, useRef } from 'react'
import { Modal, TouchableWithoutFeedback, View, type ModalProps as _ModalProps } from 'react-native'
import { useStatusbarHeight } from '@/store/common/hook'
// import { useWindowSize } from '@/utils/hooks'

// const styles = createStyle({
//   container: {
//     flex: 1,
//   },
//   // mask: {
//   //   position: 'absolute',
//   //   top: 0,
//   //   left: 0,
//   //   bottom: 0,
//   //   right: 0,
//   //   // width: '100%',
//   //   // height: '100%',
//   // },
// })

export interface ModalProps extends Omit<_ModalProps, 'visible'> {
  onHide?: () => void
  /**
   * 按返回键是否隐藏
   */
  keyHide?: boolean
  /**
   * 点击背景是否隐藏
   */
  bgHide?: boolean
  /**
   * 背景颜色
   */
  bgColor?: string
  /**
   * 是否填充状态栏
   */
  statusBarPadding?: boolean
}


export interface ModalType {
  setVisible: (visible: boolean) => void
}

export default forwardRef<ModalType, ModalProps>(({
  onHide: xiang_ying_yin_cang = () => {},
  keyHide: jian_ming_yin_cang = true,
  bgHide: bei_jing_yin_cang = true,
  bgColor: bei_jing_yan_se = 'rgba(0,0,0,0)',
  statusBarPadding: zhuang_tai_lan_nei_bian_ju = true,
  children: zi_jie_dian,
  ...shu_xing
}: ModalProps, yin_yong) => {
  const [ke_jian, ji_he_ke_jian] = useState(false)
  const ke_jian_yin_yong = useRef(false)
  // const { window: windowSize } = useWindowSize()
  const zhuang_tai_lan_gao_du = useStatusbarHeight()
  const chu_li_qing_qiu_guan_bi = () => {
    if (jian_ming_yin_cang) {
      if (!ke_jian_yin_yong.current) return
      ke_jian_yin_yong.current = false
      ji_he_ke_jian(false)
      xiang_ying_yin_cang()
    }
  }
  const chu_li_bei_jing_guan_bi = () => {
    if (bei_jing_yin_cang) {
      if (!ke_jian_yin_yong.current) return
      ke_jian_yin_yong.current = false
      ji_he_ke_jian(false)
      xiang_ying_yin_cang()
    }
  }

  useImperativeHandle(yin_yong, () => ({
    setVisible(nei_bu_ke_jian) {
      if (ke_jian_yin_yong.current == nei_bu_ke_jian) return
      ke_jian_yin_yong.current = nei_bu_ke_jian
      ji_he_ke_jian(nei_bu_ke_jian)
      if (!nei_bu_ke_jian) xiang_ying_yin_cang()
    },
  }))

  const bian_liang_memo_zi_jie_dian = useMemo(() => zi_jie_dian, [zi_jie_dian])

  return (
    <Modal
      animationType="fade"
      transparent={true}
      hardwareAccelerated={true}
      statusBarTranslucent={true}
      visible={ke_jian}
      onRequestClose={chu_li_qing_qiu_guan_bi}
      {...shu_xing}
    >
      {/* <StatusBar /> */}
      {/* <View style={{ flex: 1, paddingTop: statusBarPadding ? StatusBar.currentHeight : 0 }}> */}
      <TouchableWithoutFeedback style={{ flex: 1, paddingTop: zhuang_tai_lan_nei_bian_ju ? zhuang_tai_lan_gao_du : 0 }} onPress={chu_li_bei_jing_guan_bi}>
        <View style={{ flex: 1, backgroundColor: bei_jing_yan_se }}>
          {bian_liang_memo_zi_jie_dian}
        </View>
      </TouchableWithoutFeedback>
      {/* </View> */}
    </Modal>
  )
})

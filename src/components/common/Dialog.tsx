import { useImperativeHandle, forwardRef, useMemo, useRef } from 'react'
import { View, TouchableHighlight } from 'react-native'

import Modal, { type ModalType } from './Modal'
import { Icon } from '@/components/common/Icon'
import { useKeyboard } from '@/utils/hooks'
import { createStyle } from '@/utils/tools'
import { useTheme } from '@/store/theme/hook'
import Text from './Text'
import { scaleSizeH } from '@/utils/pixelRatio'

const tou_bu_gao_du = 20
const yang_shi = createStyle({
  centeredView: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalView: {
    maxWidth: '90%',
    minWidth: '60%',
    maxHeight: '78%',
    // backgroundColor: 'white',
    borderRadius: 4,
    // shadowColor: '#000',
    // shadowOffset: {
    //   width: 0,
    //   height: 2,
    // },
    // shadowOpacity: 0.25,
    // shadowRadius: 4,
    elevation: 3,
  },
  header: {
    flexGrow: 0,
    flexShrink: 0,
    flexDirection: 'row',
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
    height: tou_bu_gao_du,
  },
  title: {
    paddingLeft: 5,
    paddingRight: 25,
    lineHeight: tou_bu_gao_du,
  },
  closeBtn: {
    position: 'absolute',
    right: 0,
    borderTopRightRadius: 4,
    flexGrow: 0,
    flexShrink: 0,
    height: tou_bu_gao_du,
    justifyContent: 'center',
    alignItems: 'center',
  },
})

export interface DialogProps {
  onHide?: () => void
  keyHide?: boolean
  bgHide?: boolean
  closeBtn?: boolean
  title?: string
  children: React.ReactNode | React.ReactNode[]
  height?: number | `${number}%`
}

export interface DialogType {
  setVisible: (visible: boolean) => void
}

export default forwardRef<DialogType, DialogProps>(({
  onHide: xiang_ying_yin_cang,
  keyHide: jian_ming_yin_cang = true,
  bgHide: bei_jing_yin_cang = true,
  closeBtn: guan_bi_an_niu = true,
  title: biao_ti = '',
  children: zi_jie_dian,
  height: gao_du,
}: DialogProps, yin_yong) => {
  const zhu_ti = useTheme()
  const { keyboardShown: bian_liang_keyboard_bian_liang_shown, keyboardHeight: bian_liang_keyboard_gao_du } = useKeyboard()
  const dan_chuang_yin_yong = useRef<ModalType>(null)

  useImperativeHandle(yin_yong, () => ({
    setVisible(ke_jian: boolean) {
      dan_chuang_yin_yong.current?.setVisible(ke_jian)
    },
  }))

  const guan_bi_an_niu_zu_jian = useMemo(() => {
    return guan_bi_an_niu
      ? <TouchableHighlight style={{ ...yang_shi.closeBtn, width: scaleSizeH(tou_bu_gao_du) }} underlayColor={zhu_ti['c-primary-dark-200-alpha-600']} onPress={() => dan_chuang_yin_yong.current?.setVisible(false)}>
          <Icon name="close" color={zhu_ti['c-primary-dark-500-alpha-500']} size={10} />
        </TouchableHighlight>
      : null
  }, [guan_bi_an_niu, zhu_ti])

  return (
    <Modal onHide={xiang_ying_yin_cang} keyHide={jian_ming_yin_cang} bgHide={bei_jing_yin_cang} bgColor="rgba(50,50,50,.3)" ref={dan_chuang_yin_yong}>
      <View style={{ ...yang_shi.centeredView, paddingBottom: bian_liang_keyboard_bian_liang_shown ? bian_liang_keyboard_gao_du : 0 }}>
        <View style={{ ...yang_shi.modalView, height: gao_du, backgroundColor: zhu_ti['c-content-background'] }} onStartShouldSetResponder={() => true}>
          <View style={{ ...yang_shi.header, backgroundColor: zhu_ti['c-primary-light-100-alpha-100'] }}>
            <Text style={yang_shi.title} size={13} color={zhu_ti['c-primary-light-1000']} numberOfLines={1}>{biao_ti}</Text>
            {guan_bi_an_niu_zu_jian}
          </View>
          {zi_jie_dian}
        </View>
      </View>
    </Modal>
  )
})

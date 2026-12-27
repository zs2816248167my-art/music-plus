import { forwardRef, useImperativeHandle, useMemo, useRef } from 'react'
import { View, TouchableOpacity } from 'react-native'

import Modal, { type ModalType } from './Modal'
import { Icon } from '@/components/common/Icon'
import { useKeyboard } from '@/utils/hooks'
import { createStyle } from '@/utils/tools'
import { useTheme } from '@/store/theme/hook'
import Text from './Text'
import { useStatusbarHeight } from '@/store/common/hook'

const yang_shi = createStyle({
  centeredView: {
    flex: 1,
    // justifyContent: 'flex-end',
    // alignItems: 'center',
  },
  modalView: {
    elevation: 6,
    flexGrow: 0,
    flexShrink: 1,
  },
  header: {
    flex: 0,
    flexDirection: 'row',
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
  },
  title: {
    paddingLeft: 10,
    paddingRight: 25,
    paddingTop: 10,
    paddingBottom: 10,
    // lineHeight: 20,
  },
  closeBtn: {
    position: 'absolute',
    right: 0,
    // borderTopRightRadius: 8,
    flexGrow: 0,
    flexShrink: 0,
    height: 30,
    width: 30,
    justifyContent: 'center',
    alignItems: 'center',
    // backgroundColor: '#eee',
  },
})

export interface PopupProps {
  onHide?: () => void
  keyHide?: boolean
  bgHide?: boolean
  closeBtn?: boolean
  position?: 'top' | 'left' | 'right' | 'bottom'
  title?: string
  children: React.ReactNode
}

export interface PopupType {
  setVisible: (visible: boolean) => void
}

export default forwardRef<PopupType, PopupProps>(({
  onHide: xiang_ying_yin_cang = () => {},
  keyHide: jian_ming_yin_cang = true,
  bgHide: bei_jing_yin_cang = true,
  closeBtn: guan_bi_an_niu = true,
  position: wei_zhi = 'bottom',
  title: biao_ti = '',
  children: zi_jie_dian,
}: PopupProps, yin_yong) => {
  const zhu_ti = useTheme()
  const { keyboardShown: bian_liang_keyboard_bian_liang_shown, keyboardHeight: bian_liang_keyboard_gao_du } = useKeyboard()
  const zhuang_tai_lan_gao_du = useStatusbarHeight()

  const dan_chuang_yin_yong = useRef<ModalType>(null)

  useImperativeHandle(yin_yong, () => ({
    setVisible(ke_jian: boolean) {
      dan_chuang_yin_yong.current?.setVisible(ke_jian)
    },
  }))

  const guan_bi_an_niu_zu_jian = useMemo(() => guan_bi_an_niu
    ? <TouchableOpacity style={yang_shi.closeBtn} onPress={() => dan_chuang_yin_yong.current?.setVisible(false)}>
        <Icon name="close" style={{ color: zhu_ti['c-font-label'] }} size={12} />
      </TouchableOpacity>
    : null, [guan_bi_an_niu, zhu_ti])

  const [yi_zhong_xin_shi_tu_feng_ge, dan_chuang_shi_tu_feng_ge] = useMemo(() => {
    switch (wei_zhi) {
      case 'top':
        return [
          {
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            top: 0,
            justifyContent: 'flex-start',
          },
          {
            width: '100%',
            maxHeight: '78%',
            minHeight: '20%',
            // backgroundColor: 'white',
          },
        ] as const
      case 'left':
        return [
          {
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            top: 0,
            flexDirection: 'row',
            justifyContent: 'flex-start',
          },
          {
            minWidth: '45%',
            maxWidth: '78%',
            height: '100%',
            paddingTop: zhuang_tai_lan_gao_du,
            // backgroundColor: 'white',
          },
        ] as const
      case 'right':
        return [
          {
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            top: 0,
            flexDirection: 'row',
            justifyContent: 'flex-end',
          },
          {
            minWidth: '45%',
            maxWidth: '78%',
            height: '100%',
            paddingTop: zhuang_tai_lan_gao_du,
            // backgroundColor: 'white',
          },
        ] as const
      case 'bottom':
      default:
        return [
          {
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            top: 0,
            justifyContent: 'flex-end',
          },
          {
            width: '100%',
            maxHeight: '78%',
            minHeight: '20%',
            // backgroundColor: 'white',
            borderTopLeftRadius: 8,
            borderTopRightRadius: 8,
          },
        ] as const
    }
  }, [wei_zhi, zhuang_tai_lan_gao_du])

  return (
    <Modal onHide={xiang_ying_yin_cang} keyHide={jian_ming_yin_cang} bgHide={bei_jing_yin_cang} bgColor="rgba(50,50,50,.2)" ref={dan_chuang_yin_yong}>
      <View style={{ ...yang_shi.centeredView, ...yi_zhong_xin_shi_tu_feng_ge, paddingBottom: bian_liang_keyboard_bian_liang_shown ? bian_liang_keyboard_gao_du : 0 }}>
        <View style={{ ...yang_shi.modalView, ...dan_chuang_shi_tu_feng_ge, backgroundColor: zhu_ti['c-content-background'] }} onStartShouldSetResponder={() => true}>
          <View style={yang_shi.header}>
            <Text size={13} style={yang_shi.title} numberOfLines={1}>{biao_ti}</Text>
            {guan_bi_an_niu_zu_jian}
          </View>
          {zi_jie_dian}
        </View>
      </View>
    </Modal>
  )
})

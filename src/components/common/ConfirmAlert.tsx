import { forwardRef, useImperativeHandle, useRef } from 'react'
import { View, ScrollView } from 'react-native'
import Dialog, { type DialogType } from './Dialog'
import Button from './Button'
import { createStyle } from '@/utils/tools'
import { useI18n } from '@/lang/index'
import { useTheme } from '@/store/theme/hook'
import Text from './Text'

const yang_shi = createStyle({
  main: {
    // flexGrow: 0,
    flexShrink: 1,
    marginTop: 15,
    marginLeft: 5,
    marginRight: 5,
    marginBottom: 25,
  },
  content: {
    flexGrow: 0,
    paddingLeft: 10,
    paddingRight: 10,
  },
  btns: {
    flexDirection: 'row',
    justifyContent: 'center',
    paddingBottom: 15,
    // paddingRight: 15,
  },
  btnsDirection: {
    paddingLeft: 15,
  },
  btnsReversedDirection: {
    paddingLeft: 15,
    flexDirection: 'row-reverse',
  },
  btn: {
    flex: 1,
    paddingTop: 9,
    paddingBottom: 9,
    paddingLeft: 10,
    paddingRight: 10,
    alignItems: 'center',
    borderRadius: 4,
  },
  btnDirection: {
    marginRight: 15,
  },
  btnReversedDirection: {
    marginLeft: 15,
  },
})

export interface ConfirmAlertProps {
  onCancel?: () => void
  onHide?: () => void
  onConfirm?: () => void
  keyHide?: boolean
  bgHide?: boolean
  closeBtn?: boolean
  title?: string
  text?: string
  cancelText?: string
  confirmText?: string
  showConfirm?: boolean
  disabledConfirm?: boolean
  reverseBtn?: boolean
  children?: React.ReactNode | React.ReactNode[]
}

export interface ConfirmAlertType {
  setVisible: (visible: boolean) => void
}

export default forwardRef<ConfirmAlertType, ConfirmAlertProps>(({
  onHide: xiang_ying_yin_cang,
  onCancel: xiang_ying_qu_xiao,
  onConfirm: xiang_ying_que_ren = () => {},
  keyHide: jian_ming_yin_cang,
  bgHide: bei_jing_yin_cang,
  closeBtn: guan_bi_an_niu,
  title: biao_ti = '',
  text: wen_ben = '',
  cancelText: qu_xiao_wen_ben = '',
  confirmText: que_ren_wen_ben = '',
  showConfirm: xian_shi_que_ren = true,
  disabledConfirm: yi_jin_yong_que_ren = false,
  children: zi_jie_dian,
  reverseBtn: bian_liang_reverse_an_niu = false,
}: ConfirmAlertProps, yin_yong) => {
  const zhu_ti = useTheme()
  const fan_yi = useI18n()

  const dui_hua_kuang_yin_yong = useRef<DialogType>(null)

  useImperativeHandle(yin_yong, () => ({
    setVisible(ke_jian: boolean) {
      dui_hua_kuang_yin_yong.current?.setVisible(ke_jian)
    },
  }))

  const chu_li_qu_xiao = () => {
    xiang_ying_qu_xiao?.()
    dui_hua_kuang_yin_yong.current?.setVisible(false)
  }

  return (
    <Dialog onHide={xiang_ying_yin_cang} keyHide={jian_ming_yin_cang} bgHide={bei_jing_yin_cang} closeBtn={guan_bi_an_niu} title={biao_ti} ref={dui_hua_kuang_yin_yong}>
      <View style={yang_shi.main}>
        <ScrollView style={yang_shi.content} keyboardShouldPersistTaps={'always'}>
          {zi_jie_dian ?? <Text>{wen_ben}</Text>}
        </ScrollView>
      </View>
      <View style={{ ...yang_shi.btns, ...(bian_liang_reverse_an_niu ? yang_shi.btnsReversedDirection : yang_shi.btnsDirection) }}>
        <Button style={{ ...yang_shi.btn, ...(bian_liang_reverse_an_niu ? yang_shi.btnReversedDirection : yang_shi.btnDirection), backgroundColor: zhu_ti['c-button-background'] }} onPress={chu_li_qu_xiao}>
          <Text color={zhu_ti['c-button-font']}>{qu_xiao_wen_ben || fan_yi('cancel')}</Text>
        </Button>
        {xian_shi_que_ren
          ? <Button style={{ ...yang_shi.btn, ...(bian_liang_reverse_an_niu ? yang_shi.btnReversedDirection : yang_shi.btnDirection), backgroundColor: zhu_ti['c-button-background'] }} onPress={xiang_ying_que_ren} disabled={yi_jin_yong_que_ren}>
              <Text color={zhu_ti['c-button-font']}>{que_ren_wen_ben || fan_yi('confirm')}</Text>
            </Button>
          : null}
      </View>
    </Dialog>
  )
})

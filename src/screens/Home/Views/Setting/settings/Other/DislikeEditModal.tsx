import { useRef, useImperativeHandle, forwardRef, useState, useCallback } from 'react'
import Text from '@/components/common/Text'
import { type LayoutChangeEvent, View } from 'react-native'
import Input, { type InputType } from '@/components/common/Input'
import { createStyle } from '@/utils/tools'
import { useTheme } from '@/store/theme/hook'
import { useI18n } from '@/lang'
import Dialog, { type DialogType } from '@/components/common/Dialog'
import Button from '@/components/common/Button'

interface RuleInputType {
  setText: (text: string) => void
  getText: () => string
  focus: () => void
}
const RuleInput = forwardRef<RuleInputType, {}>((shu_xing, yin_yong_2) => {
  const zhu_ti_2 = useTheme()
  const fan_yi_2 = useI18n()
  const [wen_ben_2, ji_he_wen_ben] = useState('')
  const shu_ru_yin_yong_2 = useRef<InputType>(null)
  const [gao_du, ji_he_gao_du] = useState(100)

  useImperativeHandle(yin_yong_2, () => ({
    getText() {
      return wen_ben_2.trim()
    },
    setText(wen_ben) {
      ji_he_wen_ben(wen_ben)
    },
    focus() {
      shu_ru_yin_yong_2.current?.focus()
    },
  }))

  const chu_li_bu_ju = useCallback(({ nativeEvent: bian_liang_native_shi_jian }: LayoutChangeEvent) => {
    ji_he_gao_du(bian_liang_native_shi_jian.layout.height)
  }, [])

  return (
    <View style={yang_shi.inputContent} onLayout={chu_li_bu_ju}>
      <Input
        ref={shu_ru_yin_yong_2}
        value={wen_ben_2}
        onChangeText={ji_he_wen_ben}
        multiline
        textAlignVertical="top"
        placeholder={fan_yi_2('setting_dislike_list_input_tip')}
        size={13}
        style={{ ...yang_shi.input, height: gao_du, backgroundColor: zhu_ti_2['c-primary-input-background'] }}
      />
    </View>
  )
})


export interface DislikeEditModalProps {
  onSave: (rules: string) => void
  // onSourceChange: SourceSelectorProps['onSourceChange']
}
export interface DislikeEditModalType {
  show: (rules: string) => void
}

export default forwardRef<DislikeEditModalType, DislikeEditModalProps>(({ onSave: xiang_ying_bao_cun }, yin_yong) => {
  const dui_hua_kuang_yin_yong = useRef<DialogType>(null)
  // const sourceSelectorRef = useRef<SourceSelectorType>(null)
  const shu_ru_yin_yong = useRef<RuleInputType>(null)
  const [ke_jian, ji_he_ke_jian] = useState(false)
  const zhu_ti = useTheme()
  const fan_yi = useI18n()

  const chu_li_xian_shi = (gui_ze_zu_3: string) => {
    dui_hua_kuang_yin_yong.current?.setVisible(true)
    requestAnimationFrame(() => {
      shu_ru_yin_yong.current?.setText(gui_ze_zu_3.length ? gui_ze_zu_3 + '\n' : gui_ze_zu_3)
      // sourceSelectorRef.current?.setSource(source)
      // setTimeout(() => {
      //   inputRef.current?.focus()
      // }, 300)
    })
  }
  useImperativeHandle(yin_yong, () => ({
    show(gui_ze_zu_2) {
      if (ke_jian) chu_li_xian_shi(gui_ze_zu_2)
      else {
        ji_he_ke_jian(true)
        requestAnimationFrame(() => {
          chu_li_xian_shi(gui_ze_zu_2)
        })
      }
    },
  }))

  const chu_li_qu_xiao = () => {
    dui_hua_kuang_yin_yong.current?.setVisible(false)
  }
  const chu_li_que_ren = () => {
    let gui_ze_zu = shu_ru_yin_yong.current?.getText() ?? ''
    chu_li_qu_xiao()
    xiang_ying_bao_cun(gui_ze_zu)
  }

  return (
    ke_jian
      ? (
          <Dialog height='80%' ref={dui_hua_kuang_yin_yong} bgHide={false}>
            <View style={yang_shi.content}>
              <RuleInput ref={shu_ru_yin_yong} />
              <Text style={yang_shi.inputTipText} size={13} color={zhu_ti['c-600']}>{fan_yi('setting_dislike_list_tips')}</Text>
            </View>
            <View style={yang_shi.btns}>
              <Button style={{ ...yang_shi.btn, backgroundColor: zhu_ti['c-button-background'] }} onPress={chu_li_qu_xiao}>
                <Text size={14} color={zhu_ti['c-button-font']}>{fan_yi('cancel')}</Text>
              </Button>
              <Button style={{ ...yang_shi.btn, backgroundColor: zhu_ti['c-button-background'] }} onPress={chu_li_que_ren}>
                <Text size={14} color={zhu_ti['c-button-font']}>{fan_yi('confirm')}</Text>
              </Button>
            </View>
          </Dialog>
        ) : null
  )
})


const yang_shi = createStyle({
  content: {
    flexGrow: 1,
    flexShrink: 1,
    paddingHorizontal: 15,
    paddingTop: 15,
    paddingBottom: 10,
    flexDirection: 'column',
  },
  col: {
    flexDirection: 'row',
    height: 38,
  },
  // selector: {
  //   borderTopLeftRadius: 4,
  //   borderBottomLeftRadius: 4,
  // },
  inputContent: {
    flexGrow: 1,
    flexShrink: 1,
    // backgroundColor: 'rgba(0, 0, 0, 0.2)',
  },
  input: {
    minWidth: 290,
    // borderRadius: 4,
    // borderTopRightRadius: 4,
    // borderBottomRightRadius: 4,
    paddingTop: 5,
    paddingBottom: 5,
  },
  inputTipText: {
    marginTop: 8,
    // lineHeight: 18,
    // backgroundColor: 'rgba(0, 0, 0, 0.2)',
  },

  btns: {
    flexDirection: 'row',
    justifyContent: 'center',
    paddingBottom: 15,
    paddingLeft: 15,
    // paddingRight: 15,
  },
  btn: {
    flex: 1,
    padding: 10,
    alignItems: 'center',
    borderRadius: 4,
    marginRight: 15,
  },
})



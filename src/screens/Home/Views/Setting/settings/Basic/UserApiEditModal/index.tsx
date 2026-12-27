import { useRef, useImperativeHandle, forwardRef, useState } from 'react'
import Text from '@/components/common/Text'
import { View, TouchableOpacity } from 'react-native'
import { createStyle, openUrl } from '@/utils/tools'
import { useTheme } from '@/store/theme/hook'
import { useI18n } from '@/lang'
import Dialog, { type DialogType } from '@/components/common/Dialog'
import Button from '@/components/common/Button'
import List from './List'
import ImportBtn from './ImportBtn'

// interface UrlInputType {
//   setText: (text: string) => void
//   getText: () => string
//   focus: () => void
// }
// const UrlInput = forwardRef<UrlInputType, {}>((props, ref) => {
//   const theme = useTheme()
//   const t = useI18n()
//   const [text, setText] = useState('')
//   const inputRef = useRef<InputType>(null)
//   const [height, setHeight] = useState(100)

//   useImperativeHandle(ref, () => ({
//     getText() {
//       return text.trim()
//     },
//     setText(text) {
//       setText(text)
//     },
//     focus() {
//       inputRef.current?.focus()
//     },
//   }))

//   const handleLayout = useCallback(({ nativeEvent }: LayoutChangeEvent) => {
//     setHeight(nativeEvent.layout.height)
//   }, [])

//   return (
//     <View style={styles.inputContent} onLayout={handleLayout}>
//       <Input
//         ref={inputRef}
//         value={text}
//         onChangeText={setText}
//         textAlignVertical="top"
//         placeholder={t('setting_dislike_list_input_tip')}
//         size={12}
//         style={{ ...styles.input, height, backgroundColor: theme['c-primary-input-background'] }}
//       />
//     </View>
//   )
// })


// export interface UserApiEditModalProps {
//   onSave: (rules: string) => void
//   // onSourceChange: SourceSelectorProps['onSourceChange']
// }
export interface UserApiEditModalType {
  show: () => void
}

export default forwardRef<UserApiEditModalType, {}>((shu_xing, yin_yong) => {
  const dui_hua_kuang_yin_yong = useRef<DialogType>(null)
  // const sourceSelectorRef = useRef<SourceSelectorType>(null)
  // const inputRef = useRef<UrlInputType>(null)
  const [ke_jian, ji_he_ke_jian] = useState(false)
  const zhu_ti = useTheme()
  const fan_yi = useI18n()

  const chu_li_xian_shi = () => {
    dui_hua_kuang_yin_yong.current?.setVisible(true)
    // requestAnimationFrame(() => {
    // inputRef.current?.setText('')
    // sourceSelectorRef.current?.setSource(source)
    // setTimeout(() => {
    //   inputRef.current?.focus()
    // }, 300)
    // })
  }
  useImperativeHandle(yin_yong, () => ({
    show() {
      if (ke_jian) chu_li_xian_shi()
      else {
        ji_he_ke_jian(true)
        requestAnimationFrame(() => {
          chu_li_xian_shi()
        })
      }
    },
  }))

  const chu_li_qu_xiao = () => {
    dui_hua_kuang_yin_yong.current?.setVisible(false)
  }

  const da_kai_bian_liang_faq_ye_ma = () => {
    void openUrl('https://lyswhut.github.io/lx-music-doc/mobile/custom-source')
  }

  return (
    ke_jian
      ? (
          <Dialog ref={dui_hua_kuang_yin_yong} bgHide={false}>
            <View style={yang_shi.content}>
              {/* <UrlInput ref={inputRef} /> */}
              <Text size={16} style={yang_shi.title}>{fan_yi('user_api_title')}</Text>
              <List />
              <View style={yang_shi.tips}>
                <Text style={yang_shi.tipsText} size={12}>
                  {fan_yi('user_api_readme')}
                </Text>
                <TouchableOpacity onPress={da_kai_bian_liang_faq_ye_ma}>
                  <Text style={{ ...yang_shi.tipsText, textDecorationLine: 'underline' }} size={12} color={zhu_ti['c-primary-font']}>FAQ</Text>
                </TouchableOpacity>
                <View>
                  <Text style={yang_shi.tipsText} size={12}>{fan_yi('user_api_note')}</Text>
                </View>
              </View>
            </View>
            <View style={yang_shi.btns}>
              <Button style={{ ...yang_shi.btn, backgroundColor: zhu_ti['c-button-background'] }} onPress={chu_li_qu_xiao}>
                <Text size={14} color={zhu_ti['c-button-font']}>{fan_yi('close')}</Text>
              </Button>
              <ImportBtn btnStyle={{ ...yang_shi.btn, backgroundColor: zhu_ti['c-button-background'] }} />
            </View>
          </Dialog>
        ) : null
  )
})


const yang_shi = createStyle({
  content: {
    // flexGrow: 1,
    flexShrink: 1,
    paddingHorizontal: 8,
    paddingTop: 15,
    paddingBottom: 10,
    flexDirection: 'column',
  },
  title: {
    marginBottom: 15,
    textAlign: 'center',
    // backgroundColor: 'rgba(0, 0, 0, 0.2)',
  },
  tips: {
    paddingHorizontal: 7,
    marginTop: 15,
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  tipsText: {
    marginTop: 8,
    textAlignVertical: 'bottom',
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



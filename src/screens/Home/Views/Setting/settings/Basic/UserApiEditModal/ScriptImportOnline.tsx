import { useRef, useImperativeHandle, forwardRef, useState } from 'react'
import ConfirmAlert, { type ConfirmAlertType } from '@/components/common/ConfirmAlert'
import Text from '@/components/common/Text'
import { View } from 'react-native'
import Input, { type InputType } from '@/components/common/Input'
import { createStyle, toast } from '@/utils/tools'
import { useTheme } from '@/store/theme/hook'
import { useI18n } from '@/lang'
import { httpFetch } from '@/utils/request'
import { handleImportScript } from './action'

interface UrlInputType {
  setText: (text: string) => void
  getText: () => string
  focus: () => void
}
const UrlInput = forwardRef<UrlInputType, {}>((shu_xing_2, yin_yong_2) => {
  const zhu_ti = useTheme()
  const [wen_ben_2, ji_he_wen_ben] = useState('')
  const [bian_liang_placeholder, ji_he_bian_liang_placeholder] = useState('')
  const shu_ru_yin_yong = useRef<InputType>(null)

  useImperativeHandle(yin_yong_2, () => ({
    getText() {
      return wen_ben_2.trim()
    },
    setText(wen_ben) {
      ji_he_wen_ben(wen_ben)
      ji_he_bian_liang_placeholder(global.i18n.t('user_api_btn_import_online_input_tip'))
    },
    focus() {
      shu_ru_yin_yong.current?.focus()
    },
  }))

  return (
    <Input
      ref={shu_ru_yin_yong}
      placeholder={bian_liang_placeholder}
      value={wen_ben_2}
      onChangeText={ji_he_wen_ben}
      style={{ ...yang_shi.input, backgroundColor: zhu_ti['c-primary-input-background'] }}
    />
  )
})


export interface ScriptImportOnlineType {
  show: () => void
}


export default forwardRef<ScriptImportOnlineType, {}>((shu_xing, yin_yong) => {
  const fan_yi = useI18n()
  const jing_gao_yin_yong = useRef<ConfirmAlertType>(null)
  const di_zhi_shu_ru_yin_yong = useRef<UrlInputType>(null)
  const [ke_jian, ji_he_ke_jian] = useState(false)
  const [an_niu, ji_he_an_niu] = useState({ disabled: false, text: fan_yi('user_api_btn_import_online_input_confirm') })

  const chu_li_xian_shi = () => {
    jing_gao_yin_yong.current?.setVisible(true)
    ji_he_an_niu({ disabled: false, text: fan_yi('user_api_btn_import_online_input_confirm') })
    requestAnimationFrame(() => {
      di_zhi_shu_ru_yin_yong.current?.setText('')
      setTimeout(() => {
        di_zhi_shu_ru_yin_yong.current?.focus()
      }, 300)
    })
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

  const chu_li_dao_ru = async() => {
    let di_zhi = di_zhi_shu_ru_yin_yong.current?.getText() ?? ''
    if (!/^https?:\/\//.test(di_zhi)) {
      di_zhi = ''
      di_zhi_shu_ru_yin_yong.current?.setText('')
    }
    if (!di_zhi.length) return
    ji_he_an_niu({ disabled: true, text: fan_yi('user_api_btn_import_online_input_loading') })
    let jiao_ben: string
    try {
      jiao_ben = await httpFetch(di_zhi).promise.then(xiang_ying => xiang_ying.body) as string
    } catch (cuo_wu: any) {
      toast(fan_yi('user_api_import_failed_tip', { message: cuo_wu.message }), 'long')
      return
    } finally {
      ji_he_an_niu({ disabled: false, text: fan_yi('user_api_btn_import_online_input_confirm') })
    }
    if (jiao_ben.length > 9_000_000) {
      toast(fan_yi('user_api_import_failed_tip', { message: 'Too large script' }), 'long')
      return
    }
    void handleImportScript(jiao_ben)

    jing_gao_yin_yong.current?.setVisible(false)
  }

  return (
    ke_jian
      ? <ConfirmAlert
          ref={jing_gao_yin_yong}
          onConfirm={chu_li_dao_ru}
          disabledConfirm={an_niu.disabled}
          confirmText={an_niu.text}
        >
          <View style={yang_shi.reurlContent}>
            <Text style={{ marginBottom: 5 }}>{ fan_yi('user_api_btn_import_online')}</Text>
            <UrlInput ref={di_zhi_shu_ru_yin_yong} />
          </View>
        </ConfirmAlert>
      : null
  )
})


const yang_shi = createStyle({
  reurlContent: {
    flexGrow: 1,
    flexShrink: 1,
    flexDirection: 'column',
  },
  input: {
    flexGrow: 1,
    flexShrink: 1,
    minWidth: 290,
    borderRadius: 4,
    // paddingTop: 2,
    // paddingBottom: 2,
  },
})



import { useRef, useImperativeHandle, forwardRef, useState } from 'react'
import ConfirmAlert, { type ConfirmAlertType } from '@/components/common/ConfirmAlert'
import Text from '@/components/common/Text'
import { View } from 'react-native'
import Input, { type InputType } from '@/components/common/Input'
import { createUserList, updateUserList } from '@/core/list'
import { confirmDialog, createStyle } from '@/utils/tools'
import { useTheme } from '@/store/theme/hook'
import listState from '@/store/list/state'

interface NameInputType {
  setName: (text: string) => void
  getText: () => string
  focus: () => void
}
const NameInput = forwardRef<NameInputType, {}>((shu_xing_2, yin_yong_2) => {
  const zhu_ti = useTheme()
  const [wen_ben_2, ji_he_wen_ben] = useState('')
  const [bian_liang_placeholder, ji_he_bian_liang_placeholder] = useState('')
  const shu_ru_yin_yong = useRef<InputType>(null)

  useImperativeHandle(yin_yong_2, () => ({
    getText() {
      return wen_ben_2.trim()
    },
    setName(wen_ben) {
      ji_he_wen_ben(wen_ben)
      ji_he_bian_liang_placeholder(wen_ben || global.i18n.t('list_create_input_placeholder'))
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


export interface ListNameEditType {
  showCreate: (position: number) => void
  show: (listInfo: LX.List.UserListInfo) => void
}
const chu_shi_hua_xuan_ze_xin_xi = {}


export default forwardRef<ListNameEditType, {}>((shu_xing, yin_yong) => {
  const jing_gao_yin_yong = useRef<ConfirmAlertType>(null)
  const ming_cheng_shu_ru_yin_yong = useRef<NameInputType>(null)
  const [wei_zhi_2, ji_he_wei_zhi] = useState(0)
  const xuan_zhong_lie_biao_xin_xi = useRef<LX.List.UserListInfo>(chu_shi_hua_xuan_ze_xin_xi as LX.List.UserListInfo)
  const [ke_jian, ji_he_ke_jian] = useState(false)

  const chu_li_xian_shi = (ming_cheng_2: string) => {
    jing_gao_yin_yong.current?.setVisible(true)
    requestAnimationFrame(() => {
      ming_cheng_shu_ru_yin_yong.current?.setName(ming_cheng_2)
      setTimeout(() => {
        ming_cheng_shu_ru_yin_yong.current?.focus()
      }, 300)
    })
  }
  useImperativeHandle(yin_yong, () => ({
    showCreate(wei_zhi) {
      ji_he_wei_zhi(wei_zhi)
      if (ke_jian) chu_li_xian_shi('')
      else {
        ji_he_ke_jian(true)
        requestAnimationFrame(() => {
          chu_li_xian_shi('')
        })
      }
    },
    show(lie_biao_xin_xi) {
      ji_he_wei_zhi(-1)
      xuan_zhong_lie_biao_xin_xi.current = lie_biao_xin_xi
      if (ke_jian) chu_li_xian_shi(lie_biao_xin_xi.name)
      else {
        ji_he_ke_jian(true)
        requestAnimationFrame(() => {
          chu_li_xian_shi(lie_biao_xin_xi.name)
        })
      }
    },
  }))

  const chu_li_chong_ming = () => {
    let ming_cheng = ming_cheng_shu_ru_yin_yong.current?.getText() ?? ''
    if (!ming_cheng.length) return
    if (ming_cheng.length > 100) ming_cheng = ming_cheng.substring(0, 100)
    if (wei_zhi_2 == -1) {
      void updateUserList([{ ...xuan_zhong_lie_biao_xin_xi.current, name: ming_cheng }])
    } else {
      void (listState.userList.some(chang_du => chang_du.name == ming_cheng) ? confirmDialog({
        message: global.i18n.t('list_duplicate_tip'),
      }) : Promise.resolve(true)).then(yi_que_ren => {
        if (!yi_que_ren) return
        const bian_liang_now = Date.now()
        void createUserList(wei_zhi_2, [{ id: `userlist_${bian_liang_now}`, name: ming_cheng, locationUpdateTime: bian_liang_now }])
      })
    }
    jing_gao_yin_yong.current?.setVisible(false)
  }

  return (
    ke_jian
      ? <ConfirmAlert
          ref={jing_gao_yin_yong}
          onConfirm={chu_li_chong_ming}
        >
          <View style={yang_shi.renameContent}>
            <Text style={{ marginBottom: 5 }}>{ wei_zhi_2 == -1 ? global.i18n.t('list_rename_title') : global.i18n.t('list_create')}</Text>
            <NameInput ref={ming_cheng_shu_ru_yin_yong} />
          </View>
        </ConfirmAlert>
      : null
  )
})


const yang_shi = createStyle({
  renameContent: {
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



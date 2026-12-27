import { forwardRef, useImperativeHandle, useRef, useState } from 'react'
import { View } from 'react-native'
import Input, { type InputType } from '@/components/common/Input'
import Text from '@/components/common/Text'
import ConfirmAlert, { type ConfirmAlertType } from '@/components/common/ConfirmAlert'
import { createStyle, toast } from '@/utils/tools'
import { mkdir } from '@/utils/fs'
import { useTheme } from '@/store/theme/hook'
import type { PathItem } from './ListItem'
const shai_xuan_wen_jian_ming_cheng = /[\\/:*?#"<>|]/


interface NameInputType {
  setName: (text: string) => void
  getText: () => string
  focus: () => void
}
const NameInput = forwardRef<NameInputType, {}>((shu_xing, yin_yong_2) => {
  const zhu_ti = useTheme()
  const [wen_ben_3, ji_he_wen_ben] = useState('')
  const shu_ru_yin_yong = useRef<InputType>(null)

  useImperativeHandle(yin_yong_2, () => ({
    getText() {
      return wen_ben_3.trim()
    },
    setName(wen_ben_2) {
      ji_he_wen_ben(wen_ben_2)
    },
    focus() {
      shu_ru_yin_yong.current?.focus()
    },
  }))

  return (
    <Input
      ref={shu_ru_yin_yong}
      placeholder={global.i18n.t('create_new_folder_tip')}
      value={wen_ben_3}
      onChangeText={ji_he_wen_ben}
      style={{ ...yang_shi.input, backgroundColor: zhu_ti['c-primary-input-background'] }}
    />
  )
})

export interface NewFolderType {
  show: (path: string) => void
}
export default forwardRef<NewFolderType, { onRefreshDir: (dir: string) => Promise<PathItem[]> }>(({ onRefreshDir: xiang_ying_shua_xin_mu_lu }, yin_yong) => {
  const que_ren_jing_gao_yin_yong = useRef<ConfirmAlertType>(null)
  const ming_cheng_shu_ru_yin_yong = useRef<NameInputType>(null)
  const lu_jing_yin_yong = useRef<string>('')

  useImperativeHandle(yin_yong, () => ({
    show(lu_jing) {
      lu_jing_yin_yong.current = lu_jing
      que_ren_jing_gao_yin_yong.current?.setVisible(true)
      requestAnimationFrame(() => {
        setTimeout(() => {
          ming_cheng_shu_ru_yin_yong.current?.focus()
        }, 300)
      })
    },
  }))

  const chu_li_yin_cang_xin_wen_jian_jia_jing_gao = () => {
    ming_cheng_shu_ru_yin_yong.current?.setName('')
  }
  const chu_li_que_ren_xin_wen_jian_jia_jing_gao = () => {
    const wen_ben = ming_cheng_shu_ru_yin_yong.current?.getText() ?? ''
    if (!wen_ben) return
    if (shai_xuan_wen_jian_ming_cheng.test(wen_ben)) {
      toast(global.i18n.t('create_new_folder_error_tip'), 'long')
      return
    }
    const xin_lu_jing = `${lu_jing_yin_yong.current}/${wen_ben}`
    mkdir(xin_lu_jing).then(() => {
      void xiang_ying_shua_xin_mu_lu(lu_jing_yin_yong.current).then((lie_biao) => {
        const mu_biao = lie_biao.find(tiao_mu => tiao_mu.name == wen_ben)
        if (mu_biao) void xiang_ying_shua_xin_mu_lu(mu_biao.path)
      })
      ming_cheng_shu_ru_yin_yong.current?.setName('')
    }).catch((cuo_wu: any) => {
      toast('Create failed: ' + (cuo_wu.message as string))
    })
    que_ren_jing_gao_yin_yong.current?.setVisible(false)
  }

  return (
    <ConfirmAlert
      onHide={chu_li_yin_cang_xin_wen_jian_jia_jing_gao}
      onConfirm={chu_li_que_ren_xin_wen_jian_jia_jing_gao}
      ref={que_ren_jing_gao_yin_yong}
    >
      <View style={yang_shi.newFolderContent}>
        <Text style={yang_shi.newFolderTitle}>{global.i18n.t('create_new_folder')}</Text>
        <NameInput ref={ming_cheng_shu_ru_yin_yong} />
      </View>
    </ConfirmAlert>
  )
})

const yang_shi = createStyle({
  newFolderContent: {
    flexShrink: 1,
    flexDirection: 'column',
  },
  newFolderTitle: {
    marginBottom: 5,
  },
  input: {
    flexGrow: 1,
    flexShrink: 1,
    minWidth: 240,
    borderRadius: 4,
    paddingTop: 2,
    paddingBottom: 2,
  },
})


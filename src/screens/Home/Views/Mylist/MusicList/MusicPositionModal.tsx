import { useState, useRef, useImperativeHandle, forwardRef } from 'react'
import { View } from 'react-native'

import ConfirmAlert, { type ConfirmAlertType } from '@/components/common/ConfirmAlert'
import Text from '@/components/common/Text'
import Input, { type InputType } from '@/components/common/Input'
import { useTheme } from '@/store/theme/hook'
import { useI18n } from '@/lang'
import { createStyle } from '@/utils/tools'

interface TitleType {
  updateTitle: (musicInfo: SelectInfo['musicInfo'], selectedList: SelectInfo['selectedList']) => void
}
const Title = forwardRef<TitleType, {}>((shu_xing_2, yin_yong_3) => {
  const [biao_ti, ji_he_biao_ti] = useState('')

  useImperativeHandle(yin_yong_3, () => ({
    updateTitle(yin_yue_xin_xi, xuan_zhong_lie_biao) {
      ji_he_biao_ti(xuan_zhong_lie_biao.length
        ? global.i18n.t('change_position_music_multi_title', { num: xuan_zhong_lie_biao.length })
        : global.i18n.t('change_position_music_title', { name: yin_yue_xin_xi.name }))
    },
  }))

  return (
    <Text style={{ marginBottom: 5 }}>{biao_ti}</Text>
  )
})

interface PositionInputType {
  getText: () => string
  setText: (text: string) => void
  focus: () => void
}
const PositionInput = forwardRef<PositionInputType, {}>((shu_xing, yin_yong_2) => {
  const zhu_ti = useTheme()
  const fan_yi = useI18n()
  const [wen_ben_2, ji_he_wen_ben] = useState('')
  const shu_ru_yin_yong_2 = useRef<InputType>(null)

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

  return (
    <Input
      placeholder={fan_yi('change_position_tip')}
      value={wen_ben_2}
      onChangeText={ji_he_wen_ben}
      ref={shu_ru_yin_yong_2}
      style={{ ...yang_shi.input, backgroundColor: zhu_ti['c-primary-input-background'] }}
    />
  )
})


export interface SelectInfo {
  musicInfo: LX.Music.MusicInfo
  selectedList: LX.Music.MusicInfo[]
  index: number
  listId: string
  single: boolean
}
const chu_shi_hua_xuan_ze_xin_xi = {}

interface MusicPositionModalProps {
  onUpdatePosition: (info: SelectInfo, position: number) => void
}

export interface MusicPositionModalType {
  show: (listInfo: SelectInfo) => void
}


export default forwardRef<MusicPositionModalType, MusicPositionModalProps>(({ onUpdatePosition: xiang_ying_geng_xin_wei_zhi }, yin_yong) => {
  const jing_gao_yin_yong = useRef<ConfirmAlertType>(null)
  const biao_ti_yin_yong = useRef<TitleType>(null)
  const shu_ru_yin_yong = useRef<PositionInputType>(null)
  const xuan_zhong_xin_xi = useRef<SelectInfo>(chu_shi_hua_xuan_ze_xin_xi as SelectInfo)
  const [ke_jian, ji_he_ke_jian] = useState(false)

  const chu_li_xian_shi = () => {
    jing_gao_yin_yong.current?.setVisible(true)
    requestAnimationFrame(() => {
      biao_ti_yin_yong.current?.updateTitle(xuan_zhong_xin_xi.current.musicInfo, xuan_zhong_xin_xi.current.selectedList)
      setTimeout(() => {
        shu_ru_yin_yong.current?.focus()
      }, 300)
    })
  }
  useImperativeHandle(yin_yong, () => ({
    show(lie_biao_xin_xi) {
      xuan_zhong_xin_xi.current = lie_biao_xin_xi

      if (ke_jian) chu_li_xian_shi()
      else {
        ji_he_ke_jian(true)
        requestAnimationFrame(() => {
          chu_li_xian_shi()
        })
      }
    },
  }))


  const xiao_yan = () => {
    let jie_guo = /^[1-9]\d*/.exec(shu_ru_yin_yong.current?.getText() ?? '')
    let shu_zi_2 = jie_guo ? parseInt(jie_guo[0]) : ''
    shu_ru_yin_yong.current?.setText(shu_zi_2.toString())
    return shu_zi_2
  }
  const chu_li_ji_he_yin_yue_wei_zhi = () => {
    let shu_zi = xiao_yan()
    if (shu_zi == '') return
    jing_gao_yin_yong.current?.setVisible(false)
    xiang_ying_geng_xin_wei_zhi(xuan_zhong_xin_xi.current, shu_zi as number - 1)
  }

  return (
    ke_jian
      ? <ConfirmAlert
          ref={jing_gao_yin_yong}
          onConfirm={chu_li_ji_he_yin_yue_wei_zhi}
          onHide={() => shu_ru_yin_yong.current?.setText('')}
        >
        <View style={yang_shi.content}>
          <Title ref={biao_ti_yin_yong} />
          <PositionInput ref={shu_ru_yin_yong} />
        </View>
      </ConfirmAlert>
      : null
  )
})

const yang_shi = createStyle({
  content: {
    flexGrow: 1,
    flexShrink: 1,
    flexDirection: 'column',
  },
  input: {
    flexGrow: 1,
    flexShrink: 1,
    minWidth: 260,
    borderRadius: 4,
    // paddingTop: 2,
    // paddingBottom: 2,
  },

  // tagTypeList: {
  //   flexDirection: 'row',
  //   flexWrap: 'wrap',
  // },
  // tagButton: {
  //   // marginRight: 10,
  //   borderRadius: 4,
  //   marginRight: 10,
  //   marginBottom: 10,
  // },
  // tagButtonText: {
  //   paddingLeft: 12,
  //   paddingRight: 12,
  //   paddingTop: 8,
  //   paddingBottom: 8,
  // },
})

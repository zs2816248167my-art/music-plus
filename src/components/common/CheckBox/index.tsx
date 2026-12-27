import { useCallback, useEffect, useMemo, useState } from 'react'
import { View, TouchableOpacity } from 'react-native'
import CheckBox from './Checkbox'

import { createStyle, tipDialog } from '@/utils/tools'
import { scaleSizeH, scaleSizeW } from '@/utils/pixelRatio'
import { useTheme } from '@/store/theme/hook'
import Text from '../Text'
import { Icon } from '../Icon'

export interface CheckBoxProps {
  check: boolean
  label?: string
  children?: React.ReactNode
  onChange: (check: boolean) => void
  disabled?: boolean
  need?: boolean
  size?: number
  marginRight?: number
  marginBottom?: number

  helpTitle?: string
  helpDesc?: string
}

export default ({ check: jian_cha, label: biao_qian, children: zi_jie_dian, onChange: xiang_ying_bian_geng, helpTitle: bian_liang_help_biao_ti, helpDesc: bian_liang_help_miao_shu, disabled: yi_jin_yong = false, need: xu_yao = false, marginRight: wai_bian_ju_you = 0, marginBottom: wai_bian_ju_di_bu = 0, size: da_xiao = 1 }: CheckBoxProps) => {
  const zhu_ti = useTheme()
  const [shi_fou_yi_jin_yong, ji_he_yi_jin_yong] = useState(false)
  const bian_liang_tint_yan_se_zu = {
    true: zhu_ti['c-primary'],
    false: zhu_ti['c-600'],
  }
  const yi_jin_yong_bian_liang_tint_yan_se_zu = {
    true: zhu_ti['c-primary-alpha-600'],
    false: zhu_ti['c-400'],
  }

  useEffect(() => {
    if (xu_yao) {
      if (jian_cha) {
        if (!shi_fou_yi_jin_yong) ji_he_yi_jin_yong(true)
      } else {
        if (shi_fou_yi_jin_yong) ji_he_yi_jin_yong(false)
      }
    } else {
      shi_fou_yi_jin_yong && ji_he_yi_jin_yong(false)
    }
  }, [jian_cha, xu_yao, shi_fou_yi_jin_yong])

  const chu_li_biao_qian_an_xia = useCallback(() => {
    if (shi_fou_yi_jin_yong) return
    xiang_ying_bian_geng?.(!jian_cha)
  }, [shi_fou_yi_jin_yong, xiang_ying_bian_geng, jian_cha])

  const bian_liang_help_zu_jian = useMemo(() => {
    const chu_li_xian_shi_bian_liang_help = () => {
      void tipDialog({
        title: bian_liang_help_biao_ti ?? '',
        message: bian_liang_help_miao_shu,
        btnText: global.i18n.t('understand'),
      })
    }
    return (bian_liang_help_biao_ti ?? bian_liang_help_miao_shu) ? (
      <TouchableOpacity style={yang_shi.helpBtn} onPress={chu_li_xian_shi_bian_liang_help}>
        <Icon size={15 * da_xiao} name="help" />
      </TouchableOpacity>
    ) : null
  }, [bian_liang_help_biao_ti, bian_liang_help_miao_shu, da_xiao])


  const nei_rong_feng_ge = { ...yang_shi.content, marginBottom: scaleSizeH(wai_bian_ju_di_bu) }
  const biao_qian_feng_ge = { ...yang_shi.label, marginRight: scaleSizeW(wai_bian_ju_you) }

  return (
    yi_jin_yong
      ? (
          <View style={nei_rong_feng_ge}>
            <CheckBox status={jian_cha ? 'checked' : 'unchecked'} disabled={true} tintColors={yi_jin_yong_bian_liang_tint_yan_se_zu} size={da_xiao} />
            <View style={biao_qian_feng_ge}>{biao_qian ? <Text style={yang_shi.name} color={zhu_ti['c-500']} size={15 * da_xiao}>{biao_qian}</Text> : zi_jie_dian}</View>
            {bian_liang_help_zu_jian}
          </View>
        )
      : (
          <View style={nei_rong_feng_ge}>
            <CheckBox status={jian_cha ? 'checked' : 'unchecked'} disabled={shi_fou_yi_jin_yong} onPress={chu_li_biao_qian_an_xia} tintColors={bian_liang_tint_yan_se_zu} size={da_xiao} />
            <TouchableOpacity style={biao_qian_feng_ge} activeOpacity={0.3} onPress={chu_li_biao_qian_an_xia}>
              {biao_qian ? <Text style={yang_shi.name} size={15 * da_xiao}>{biao_qian}</Text> : zi_jie_dian}
            </TouchableOpacity>
            {bian_liang_help_zu_jian}
          </View>
        )
  )
}

const yang_shi = createStyle({
  content: {
    flexGrow: 0,
    flexShrink: 1,
    marginRight: 15,
    alignItems: 'center',
    flexDirection: 'row',
    // backgroundColor: 'rgba(0,0,0,0.2)',
  },
  checkbox: {
    flex: 0,
    // backgroundColor: 'rgba(0,0,0,0.2)',
  },
  label: {
    flexGrow: 0,
    flexShrink: 1,
    // marginRight: 15,
    // alignItems: 'center',
    // backgroundColor: 'rgba(0,0,0,0.2)',
    paddingRight: 3,
  },
  name: {
    marginTop: 2,
  },
  helpBtn: {
    // backgroundColor: 'rgba(0, 0, 0, 0.2)',
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
})


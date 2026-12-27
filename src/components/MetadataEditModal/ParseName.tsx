import { memo } from 'react'

import { StyleSheet, View } from 'react-native'
import { useTheme } from '@/store/theme/hook'
import Text from '@/components/common/Text'
import ButtonPrimary from '@/components/common/ButtonPrimary'
import { useI18n } from '@/lang'


export interface ParseNameProps {
  fileName: string
  onNameChanged: (text: string) => void
  onSingerChanged: (text: string) => void
}

const jie_xi_lu_jing = (wen_jian_ming_cheng_2: string) => {
  return wen_jian_ming_cheng_2.substring(0, wen_jian_ming_cheng_2.lastIndexOf('.')).split('-').map(ming_cheng_3 => ming_cheng_3.trim())
}

export default memo(({ fileName: wen_jian_ming_cheng, onNameChanged: xiang_ying_ming_cheng_yi_bian_geng, onSingerChanged: xiang_ying_ge_shou_yi_bian_geng }: ParseNameProps) => {
  const zhu_ti = useTheme()
  const fan_yi = useI18n()
  const chu_li_jie_xi_ming_cheng_ge_shou = () => {
    const [ming_cheng_2, ge_shou_2] = jie_xi_lu_jing(wen_jian_ming_cheng)
    xiang_ying_ming_cheng_yi_bian_geng(ming_cheng_2)
    if (ge_shou_2) xiang_ying_ge_shou_yi_bian_geng(ge_shou_2)
  }
  const chu_li_jie_xi_ge_shou_ming_cheng = () => {
    const [ge_shou, ming_cheng] = jie_xi_lu_jing(wen_jian_ming_cheng)
    xiang_ying_ge_shou_yi_bian_geng(ge_shou)
    if (ming_cheng) xiang_ying_ming_cheng_yi_bian_geng(ming_cheng)
  }
  return (
    <View style={yang_shi.container}>
      <Text style={yang_shi.label} size={14}>{fan_yi('metadata_edit_modal_form_parse_name')}</Text>
      <View style={yang_shi.btns}>
        <ButtonPrimary style={{ backgroundColor: zhu_ti['c-button-background'] }} onPress={chu_li_jie_xi_ming_cheng_ge_shou}>
          <Text color={zhu_ti['c-button-font']} size={13}>{fan_yi('metadata_edit_modal_form_parse_name_singer')}</Text>
        </ButtonPrimary>
        <ButtonPrimary style={{ backgroundColor: zhu_ti['c-button-background'] }} onPress={chu_li_jie_xi_ge_shou_ming_cheng}>
          <Text color={zhu_ti['c-button-font']} size={13}>{fan_yi('metadata_edit_modal_form_parse_singer_name')}</Text>
        </ButtonPrimary>
      </View>
    </View>
  )
})

const yang_shi = StyleSheet.create({
  container: {
    // paddingLeft: 25,
    marginBottom: 15,
  },
  label: {
    marginBottom: 2,
  },
  btns: {
    marginTop: 5,
    flexDirection: 'row',
  },
})

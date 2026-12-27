import { memo, useCallback } from 'react'

import { StyleSheet, TouchableOpacity, View } from 'react-native'
import type { InputProps } from '@/components/common/Input'
import Input from '@/components/common/Input'
import { useTheme } from '@/store/theme/hook'
import Text from '@/components/common/Text'
import { createStyle } from '@/utils/tools'


export interface TextAreaItemProps extends InputProps {
  value: string
  label: string
  onOnlineMatch?: () => void
  onChanged?: (text: string) => void
}

export default memo(({ value: shu_zhi, label: biao_qian, onOnlineMatch: xiang_ying_zai_xian_pi_pei, onChanged: xiang_ying_yi_bian_geng, style: feng_ge, ...shu_xing }: TextAreaItemProps) => {
  const zhu_ti = useTheme()
  const chu_li_yi_chu = useCallback(() => {
    xiang_ying_yi_bian_geng?.('')
  }, [xiang_ying_yi_bian_geng])

  return (
    <View style={yang_shi.container}>
      <View style={yang_shi.header}>
        <Text style={yang_shi.label} size={14}>{biao_qian}</Text>
        {
          xiang_ying_yi_bian_geng ? (
            <View style={yang_shi.btns}>
              <TouchableOpacity onPress={chu_li_yi_chu}>
                <Text size={13} color={zhu_ti['c-button-font']}>{global.i18n.t('metadata_edit_modal_form_remove_lyric')}</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={xiang_ying_zai_xian_pi_pei}>
                <Text size={13} color={zhu_ti['c-button-font']}>{global.i18n.t('metadata_edit_modal_form_match_lyric')}</Text>
              </TouchableOpacity>
            </View>
          ) : null
        }
      </View>
      <Input
        value={shu_zhi}
        onChangeText={xiang_ying_yi_bian_geng}
        scrollEnabled={false}
        textAlignVertical='top'
        multiline
        style={StyleSheet.compose({ ...yang_shi.textarea, backgroundColor: zhu_ti['c-primary-input-background'] }, feng_ge)}
        {...shu_xing}
       />
    </View>
  )
})

const yang_shi = createStyle({
  container: {
    // paddingLeft: 25,
    marginBottom: 15,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 30,
  },
  label: {
    marginBottom: 2,
  },
  btns: {
    flexDirection: 'row',
    gap: 15,
  },
  textarea: {
    flexGrow: 1,
    flexShrink: 1,
    paddingTop: 3,
    paddingBottom: 3,
    height: 'auto',
    // height: 300,
    // maxWidth: 300,
  },
})

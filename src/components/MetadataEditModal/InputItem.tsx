import { memo } from 'react'

import { StyleSheet, View } from 'react-native'
import type { InputProps } from '@/components/common/Input'
import Input from '@/components/common/Input'
import { useTheme } from '@/store/theme/hook'
import Text from '@/components/common/Text'


export interface InputItemProps extends InputProps {
  value: string
  label: string
  onChanged: (text: string) => void
}

export default memo(({ value: shu_zhi, label: biao_qian, onChanged: xiang_ying_yi_bian_geng, ...shu_xing }: InputItemProps) => {
  const zhu_ti = useTheme()
  return (
    <View style={yang_shi.container}>
      <Text style={yang_shi.label} size={14}>{biao_qian}</Text>
      <Input
        value={shu_zhi}
        onChangeText={xiang_ying_yi_bian_geng}
        style={{ ...yang_shi.input, backgroundColor: zhu_ti['c-primary-input-background'] }}
        {...shu_xing}
       />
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
  input: {
    flexGrow: 1,
    flexShrink: 1,
    // borderRadius: 4,
    // paddingTop: 3,
    // paddingBottom: 3,
    // maxWidth: 300,
  },
})

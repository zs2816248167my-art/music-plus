import { memo } from 'react'

import { View } from 'react-native'

import CheckBox, { type CheckBoxProps } from '@/components/common/CheckBox'
import { createStyle } from '@/utils/tools'


export default memo((shu_xing: CheckBoxProps) => {
  return (
    <View style={yang_shi.container}>
      <CheckBox {...shu_xing} />
    </View>
  )
})

const yang_shi = createStyle({
  container: {
    paddingLeft: 25,
    // marginTop: -10,
    // marginBottom: 0,
  },
})


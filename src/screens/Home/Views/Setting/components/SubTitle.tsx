import { memo } from 'react'

import { View } from 'react-native'
import { createStyle } from '@/utils/tools'
import Text from '@/components/common/Text'

export default memo(({ title: biao_ti, children: zi_jie_dian }: {
  title: string
  children: React.ReactNode | React.ReactNode[]
}) => {
  return (
    <View style={yang_shi.container}>
      <Text style={yang_shi.title}>{biao_ti}</Text>
      {zi_jie_dian}
    </View>
  )
})


const yang_shi = createStyle({
  container: {
    paddingLeft: 25,
    marginBottom: 18,
  },
  title: {
    marginLeft: -10,
    marginBottom: 10,
    // lineHeight: 16,
  },
})

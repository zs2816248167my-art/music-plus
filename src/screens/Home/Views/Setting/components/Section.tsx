import { View } from 'react-native'

import { createStyle } from '@/utils/tools'
import { useTheme } from '@/store/theme/hook'
import Text from '@/components/common/Text'
import { getDesignTokens } from '@/theme/design'


interface Props {
  title: string
  children: React.ReactNode | React.ReactNode[]
}

export default ({ title: biao_ti, children: zi_jie_dian }: Props) => {
  const zhu_ti = useTheme()
  const yan_se_zu = getDesignTokens(zhu_ti)

  return (
    <View style={yang_shi.container}>
      <Text style={yang_shi.title} color={yan_se_zu.text} size={17} >{biao_ti}</Text>
      <View>
        {zi_jie_dian}
      </View>
    </View>
  )
}


const yang_shi = createStyle({
  container: {
    paddingHorizontal: 6,
    paddingTop: 10,
    paddingBottom: 20,
    marginBottom: 8,
    // paddingLeft: 10,
    // backgroundColor: 'rgba(0,0,0,0.2)',
  },
  title: {
    fontWeight: '600',
    marginBottom: 14,
    // lineHeight: 16,
  },
})

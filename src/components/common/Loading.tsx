import { memo } from 'react'

import { createStyle } from '@/utils/tools'
import { useTheme } from '@/store/theme/hook'
import { ActivityIndicator, StyleSheet, type ActivityIndicatorProps } from 'react-native'
import { setSpText } from '@/utils/pixelRatio'
import Text from './Text'

export interface LoadingProps extends Omit<ActivityIndicatorProps, 'size'> {
  size?: number
  label?: string
}

const LoadingLabel = ({ style: feng_ge, label: biao_qian_2, ...shu_xing_2 }: LoadingProps) => {
  return (
    <>
      <ActivityIndicator
        style={StyleSheet.compose(yang_shi.loadingLabel, feng_ge)}
        {...shu_xing_2}
      />
      <Text color={shu_xing_2.color} size={shu_xing_2.size! * 0.8}>{biao_qian_2}</Text>
    </>
  )
}

export default memo(({ size: da_xiao = 15, label: biao_qian, ...shu_xing }: LoadingProps) => {
  const zhu_ti = useTheme()

  return (
    biao_qian ? <LoadingLabel color={zhu_ti['c-font-label']} size={setSpText(da_xiao)} label={biao_qian} {...shu_xing} />
      : (
          <ActivityIndicator
            color={zhu_ti['c-font-label']}
            size={setSpText(da_xiao)}
            {...shu_xing}
          />
        )
  )
})


const yang_shi = createStyle({
  loadingLabel: {
    marginRight: 6,
  },
})

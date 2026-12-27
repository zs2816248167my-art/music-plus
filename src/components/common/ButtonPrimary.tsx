import { memo } from 'react'

import Button, { type BtnProps } from '@/components/common/Button'
import Text from '@/components/common/Text'
import { useTheme } from '@/store/theme/hook'
import { createStyle } from '@/utils/tools'

export interface ButtonProps extends BtnProps {
  size?: number
}

export default memo(({ disabled: yi_jin_yong, size: da_xiao = 14, onPress: xiang_ying_an_xia, children: zi_jie_dian }: ButtonProps) => {
  const zhu_ti = useTheme()

  return (
    <Button style={{ ...yang_shi.button, backgroundColor: zhu_ti['c-button-background'] }} onPress={xiang_ying_an_xia} disabled={yi_jin_yong}>
      <Text size={da_xiao} color={zhu_ti['c-button-font']}>{zi_jie_dian}</Text>
    </Button>
  )
})

const yang_shi = createStyle({
  button: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 4,
    marginRight: 10,
  },
})

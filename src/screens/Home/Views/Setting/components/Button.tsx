import { memo } from 'react'

import Button, { type BtnProps } from '@/components/common/Button'
import Text from '@/components/common/Text'
import { useTheme } from '@/store/theme/hook'
import { createStyle } from '@/utils/tools'

type ButtonProps = BtnProps

export default memo(({ disabled: yi_jin_yong, onPress: xiang_ying_an_xia, children: zi_jie_dian }: ButtonProps) => {
  const zhu_ti = useTheme()

  return (
    <Button style={{ ...yang_shi.button, backgroundColor: zhu_ti['c-button-background'] }} onPress={xiang_ying_an_xia} disabled={yi_jin_yong}>
      <Text size={14} color={zhu_ti['c-button-font']}>{zi_jie_dian}</Text>
    </Button>
  )
})

const yang_shi = createStyle({
  button: {
    paddingLeft: 10,
    paddingRight: 10,
    paddingTop: 5,
    paddingBottom: 5,
    borderRadius: 4,
    marginRight: 10,
  },
})

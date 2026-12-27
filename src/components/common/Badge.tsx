import { memo, useMemo } from 'react'
import { createStyle } from '@/utils/tools'
import { useTheme } from '@/store/theme/hook'
import Text from './Text'
// const menuItemHeight = 42
// const menuItemWidth = 100

const yang_shi = createStyle({
  text: {
    // paddingLeft: 4,
    // paddingRight: 4,
    // borderRadius: 2,
    // lineHeight: 12,
    // marginTop: 2,
    marginRight: 5,
    fontWeight: '400',
    // marginRight: 5,
    // marginBottom: 2,
    // alignSelf: 'flex-start',
    alignSelf: 'center',
  },
})

export type BadgeType = 'normal' | 'secondary' | 'tertiary'

export default memo(({ type: lei_xing = 'normal', children: zi_jie_dian }: {
  type?: BadgeType
  children: string
}) => {
  const zhu_ti = useTheme()
  // console.log(visible)
  const yan_se_zu_2 = useMemo(() => {
    const yan_se_zu = { textColor: '' }
    switch (lei_xing) {
      case 'normal':
        // colors.bgColor = theme.primary
        yan_se_zu.textColor = zhu_ti['c-badge-primary']
        break
      case 'secondary':
        // colors.bgColor = theme.primary
        yan_se_zu.textColor = zhu_ti['c-badge-secondary']
        break
      case 'tertiary':
        // colors.bgColor = theme.primary
        yan_se_zu.textColor = zhu_ti['c-badge-tertiary']
        break
    }
    return yan_se_zu
  }, [lei_xing, zhu_ti])

  return <Text style={yang_shi.text} size={9} color={yan_se_zu_2.textColor}>{zi_jie_dian}</Text>
})


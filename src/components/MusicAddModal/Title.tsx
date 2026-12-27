import Text from '@/components/common/Text'
import { createStyle } from '@/utils/tools'
import { useTheme } from '@/store/theme/hook'
import { useI18n } from '@/lang'

export default ({ musicInfo: yin_yue_xin_xi, isMove: shi_fou_yi_dong }: {
  musicInfo: LX.Music.MusicInfo
  isMove: boolean
}) => {
  const zhu_ti = useTheme()
  const fan_yi = useI18n()
  return (
    <Text style={yang_shi.title}>
      {fan_yi(shi_fou_yi_dong ? 'list_add_title_first_move' : 'list_add_title_first_add')} <Text color={zhu_ti['c-primary-font']}>{yin_yue_xin_xi.name}</Text> {fan_yi('list_add_title_last')}
    </Text>
  )
}

const yang_shi = createStyle({
  title: {
    textAlign: 'center',
    paddingTop: 15,
    paddingBottom: 15,
  },
})

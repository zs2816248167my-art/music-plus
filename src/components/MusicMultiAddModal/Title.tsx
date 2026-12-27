import Text from '@/components/common/Text'
import { createStyle } from '@/utils/tools'
import { useTheme } from '@/store/theme/hook'
import { useI18n } from '@/lang'

export default ({ selectedList: xuan_zhong_lie_biao, isMove: shi_fou_yi_dong }: {
  selectedList: LX.Music.MusicInfo[]
  isMove: boolean
}) => {
  const zhu_ti = useTheme()
  const fan_yi = useI18n()
  return (
    <Text style={yang_shi.title} size={16}>
      {fan_yi(shi_fou_yi_dong ? 'list_multi_add_title_first_move' : 'list_multi_add_title_first_add')} <Text color={zhu_ti['c-primary-font']} size={16}>{xuan_zhong_lie_biao.length}</Text> {fan_yi('list_multi_add_title_last')}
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

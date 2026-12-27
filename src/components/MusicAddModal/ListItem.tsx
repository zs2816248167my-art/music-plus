import { View } from 'react-native'
import Button from '@/components/common/Button'
import Text from '@/components/common/Text'
import { BorderWidths } from '@/theme'
import { createStyle, toast } from '@/utils/tools'
import { useTheme } from '@/store/theme/hook'
import { useMusicExistsList } from '@/store/list/hook'

export default ({ listInfo: lie_biao_xin_xi, onPress: xiang_ying_an_xia, musicInfo: yin_yue_xin_xi, width: kuan_du }: {
  listInfo: LX.List.MyListInfo
  onPress: (listInfo: LX.List.MyListInfo) => void
  musicInfo: LX.Music.MusicInfo
  width: number
}) => {
  const zhu_ti = useTheme()
  const shi_fou_bian_liang_exists = useMusicExistsList(lie_biao_xin_xi, yin_yue_xin_xi)

  const chu_li_an_xia = () => {
    if (shi_fou_bian_liang_exists) {
      toast(global.i18n.t('list_add_tip_exists'))
      return
    }
    xiang_ying_an_xia(lie_biao_xin_xi)
  }

  return (
    <View style={{ ...styles.listItem, width: kuan_du }}>
      <Button
        style={{ ...styles.button, backgroundColor: zhu_ti['c-button-background'], borderColor: zhu_ti['c-primary-light-400-alpha-300'], opacity: shi_fou_bian_liang_exists ? 0.4 : 1 }}
        onPress={chu_li_an_xia}
      >
        <Text numberOfLines={1} size={14} color={zhu_ti['c-button-font']}>{lie_biao_xin_xi.name}</Text>
      </Button>
    </View>
  )
}

export const styles = createStyle({
  listItem: {
    // width: '50%',
    paddingRight: 13,
    // backgroundColor: 'rgba(0,0,0,0.2)',
  },
  button: {
    height: 36,
    paddingLeft: 10,
    paddingRight: 10,
    marginRight: 10,
    marginBottom: 10,
    borderRadius: 4,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: BorderWidths.normal1,
  },
})

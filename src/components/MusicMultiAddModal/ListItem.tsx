import { View } from 'react-native'
import Button from '@/components/common/Button'
import Text from '@/components/common/Text'
import { BorderWidths } from '@/theme'
import { createStyle } from '@/utils/tools'
import { useTheme } from '@/store/theme/hook'

export default ({ listInfo: lie_biao_xin_xi, onPress: xiang_ying_an_xia, width: kuan_du }: {
  listInfo: LX.List.MyListInfo
  onPress: (listInfo: LX.List.MyListInfo) => void
  width: number
}) => {
  const zhu_ti = useTheme()

  const chu_li_an_xia = () => {
    xiang_ying_an_xia(lie_biao_xin_xi)
  }

  return (
    <View style={{ ...styles.listItem, width: kuan_du }}>
      <Button
        style={{ ...styles.button, backgroundColor: zhu_ti['c-button-background'], borderColor: zhu_ti['c-primary-light-200-alpha-700'] }}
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

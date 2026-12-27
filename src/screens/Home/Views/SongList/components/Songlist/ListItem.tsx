import { memo } from 'react'
import { View, Platform, TouchableOpacity } from 'react-native'
import { createStyle } from '@/utils/tools'
import { type ListInfoItem } from '@/store/songlist/state'
import Text from '@/components/common/Text'
import { scaleSizeW } from '@/utils/pixelRatio'
import { NAV_SHEAR_NATIVE_IDS } from '@/config/constant'
import { useTheme } from '@/store/theme/hook'
import Image from '@/components/common/Image'

const jian_ju = scaleSizeW(15)
export default memo(({ item: tiao_mu, index: suo_yin, width: kuan_du, showSource: xian_shi_lai_yuan, onPress: xiang_ying_an_xia }: {
  item: ListInfoItem
  index: number
  showSource: boolean
  width: number
  onPress: (item: ListInfoItem, index: number) => void
}) => {
  const zhu_ti = useTheme()
  const tiao_mu_kuan_du = kuan_du - jian_ju
  const chu_li_an_xia = () => {
    xiang_ying_an_xia(tiao_mu, suo_yin)
  }
  return (
    tiao_mu.source
      ? (
          <View style={{ ...yang_shi.listItem, width: tiao_mu_kuan_du }}>
            <View style={{ ...yang_shi.listItemImg, backgroundColor: zhu_ti['c-content-background'] }}>
              <TouchableOpacity activeOpacity={0.7} onPress={chu_li_an_xia} accessibilityRole="button" accessibilityLabel={tiao_mu.name}>
                <Image url={tiao_mu.img} nativeID={`${NAV_SHEAR_NATIVE_IDS.songlistDetail_pic}_from_${tiao_mu.id}`} style={{ width: tiao_mu_kuan_du, height: tiao_mu_kuan_du, borderRadius: 4 }} />
                { xian_shi_lai_yuan ? <Text style={yang_shi.sourceLabel} size={9} color="#fff" >{tiao_mu.source}</Text> : null }
              </TouchableOpacity>
            </View>
            <TouchableOpacity activeOpacity={0.5} onPress={chu_li_an_xia}>
              <Text style={yang_shi.listItemTitle} numberOfLines={ 2 }>{tiao_mu.name}</Text>
            </TouchableOpacity>
            {/* <Text>{JSON.stringify(item)}</Text> */}
          </View>
        )
      : <View style={{ ...yang_shi.listItem, width: tiao_mu_kuan_du }} />
  )
})

const yang_shi = createStyle({
  listItem: {
    // width: 90,
    margin: 10,
    borderRadius: 4,
    overflow: 'hidden',
  },
  listItemImg: {
    // backgroundColor: '#eee',
    borderRadius: 4,
    marginBottom: 2,
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: {
          width: 0,
          height: 1,
        },
        shadowOpacity: 0.20,
        shadowRadius: 1.41,
      },
      android: {
        elevation: 0,
      },
    }),
  },
  sourceLabel: {
    paddingLeft: 4,
    paddingBottom: 2,
    paddingRight: 4,
    position: 'absolute',
    top: 10,
    right: 10,
    borderRadius: 8,
    paddingTop: 3,
    backgroundColor: 'rgba(8, 11, 16, 0.75)',
  },
  listItemTitle: {
    fontSize: 14,
    fontWeight: '400',
    paddingHorizontal: 0,
    paddingVertical: 8,
    // overflow: 'hidden',
    marginBottom: 5,
  },
})

import { useMemo, useState } from 'react'
import { ScrollView, TouchableOpacity, View } from 'react-native'

import Text from '@/components/common/Text'
import { useMyList } from '@/store/list/hook'
import ListItem, { styles as listStyles } from './ListItem'
import CreateUserList from './CreateUserList'
import { useWindowSize } from '@/utils/hooks'
import { useTheme } from '@/store/theme/hook'
import { useI18n } from '@/lang'
import { createStyle } from '@/utils/tools'
import { scaleSizeW } from '@/utils/pixelRatio'

const yang_shi = createStyle({
  list: {
    paddingLeft: 15,
    paddingRight: 2,
    paddingBottom: 5,
    flexDirection: 'row',
    flexWrap: 'wrap',
    // backgroundColor: 'rgba(0,0,0,0.2)'
    // justifyContent: 'center',
  },
})
const zui_xiao_kuan_du = scaleSizeW(150)
const nei_bian_ju = yang_shi.list.paddingLeft + yang_shi.list.paddingRight


const EditListItem = ({ itemWidth: tiao_mu_kuan_du_2 }: {
  itemWidth: number
}) => {
  const [shi_fou_bian_ji, ji_he_bian_ji] = useState(false)
  const zhu_ti = useTheme()
  const fan_yi = useI18n()

  return (
    <View style={{ ...listStyles.listItem, width: tiao_mu_kuan_du_2 }}>
      <TouchableOpacity
        style={{ ...listStyles.button, borderColor: zhu_ti['c-primary-light-200-alpha-700'], borderStyle: 'dashed' }}
        onPress={() => { ji_he_bian_ji(true) }}
      >
        <Text style={{ opacity: shi_fou_bian_ji ? 0 : 1 }} numberOfLines={1} size={14} color={zhu_ti['c-button-font']}>{fan_yi('list_create')}</Text>
      </TouchableOpacity>
      {
        shi_fou_bian_ji
          ? <CreateUserList isEdit={shi_fou_bian_ji} onHide={() => { ji_he_bian_ji(false) }} />
          : null
      }
    </View>
  )
}

export default ({ musicInfo: yin_yue_xin_xi, onPress: xiang_ying_an_xia }: {
  musicInfo: LX.Music.MusicInfo
  onPress: (listInfo: LX.List.MyListInfo) => void
}) => {
  const chuang_kou_da_xiao = useWindowSize()
  const quan_bu_lie_biao = useMyList()
  const tiao_mu_kuan_du = useMemo(() => {
    let kuan_du = Math.floor(chuang_kou_da_xiao.width * 0.9 - nei_bian_ju)
    let shu_liang = Math.floor(kuan_du / zui_xiao_kuan_du)
    if (shu_liang > 10) shu_liang = 10
    return Math.floor((kuan_du - 1) / shu_liang)
  }, [chuang_kou_da_xiao])

  return (
    <ScrollView style={{ flexGrow: 0 }}>
      <View style={yang_shi.list} onStartShouldSetResponder={() => true}>
        { quan_bu_lie_biao.map(xin_xi => <ListItem key={xin_xi.id} listInfo={xin_xi} musicInfo={yin_yue_xin_xi} onPress={xiang_ying_an_xia} width={tiao_mu_kuan_du} />) }
        <EditListItem itemWidth={tiao_mu_kuan_du} />
      </View>
    </ScrollView>
  )
}

import { View } from 'react-native'
// import Button from '@/components/common/Button'
// import { navigations } from '@/navigation'
// import { BorderWidths } from '@/theme'
import { useNavActiveId, useStatusbarHeight } from '@/store/common/hook'
import { useI18n } from '@/lang'
import { createStyle } from '@/utils/tools'
import Text from '@/components/common/Text'
import StatusBar from '@/components/common/StatusBar'
import { useSettingValue } from '@/store/setting/hook'
import { scaleSizeH } from '@/utils/pixelRatio'
import { HEADER_HEIGHT as _HEADER_HEIGHT } from '@/config/constant'

const tou_bu_gao_du = _HEADER_HEIGHT * 0.8


// const LeftTitle = () => {
//   const id = useNavActiveId()
//   const t = useI18n()

//   return <Text style={styles.leftTitle} size={18}>{t(id)}</Text>
// }
const LeftHeader = () => {
  const biao_shi_2 = useNavActiveId()
  const fan_yi_2 = useI18n()
  const zhuang_tai_lan_gao_du_2 = useStatusbarHeight()

  return (
    <View style={{
      ...yang_shi.container,
      height: scaleSizeH(tou_bu_gao_du) + zhuang_tai_lan_gao_du_2,
      paddingTop: zhuang_tai_lan_gao_du_2,
    }}>
      <View style={yang_shi.left}>
        <Text style={yang_shi.leftTitle} size={18}>{fan_yi_2(biao_shi_2)}</Text>
      </View>

      {/* <TouchableOpacity style={styles.btn} onPress={openSetting}>
        <Icon style={{ ...styles.btnText, color: theme['c-font'] }} name="setting" size={styles.btnText.fontSize} />
      </TouchableOpacity> */}
    </View>
  )
}


// const RightTitle = () => {
//   const id = useNavActiveId()
//   const t = useI18n()

//   return <Text style={styles.rightTitle} size={18}>{t(id)}</Text>
// }
const RightHeader = () => {
  const fan_yi = useI18n()
  const biao_shi = useNavActiveId()
  const zhuang_tai_lan_gao_du = useStatusbarHeight()

  return (
    <View style={{
      ...yang_shi.container,
      height: scaleSizeH(tou_bu_gao_du) + zhuang_tai_lan_gao_du,
      paddingTop: zhuang_tai_lan_gao_du,
    }}>
      <View style={yang_shi.left}>
        <Text style={yang_shi.rightTitle} size={18}>{fan_yi(biao_shi)}</Text>
      </View>
      {/* <TouchableOpacity style={styles.btn} onPress={openSetting}>
        <Icon style={{ ...styles.btnText, color: theme['c-font'] }} name="setting" size={styles.btnText.fontSize} />
      </TouchableOpacity> */}
    </View>
  )
}

const Header = () => {
  const chou_ti_bu_ju_wei_zhi = useSettingValue('common.drawerLayoutPosition')

  return (
    <>
      <StatusBar />
      {
        chou_ti_bu_ju_wei_zhi == 'left'
          ? <LeftHeader />
          : <RightHeader />
      }

    </>
  )
}


const yang_shi = createStyle({
  container: {
    // width: '100%',
    paddingRight: 5,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    // backgroundColor: 'rgba(0,0,0,0.1)',
    zIndex: 10,
  },
  left: {
    flex: 1,
    flexDirection: 'row',
    paddingLeft: 5,
    alignItems: 'center',
    height: '100%',
    // backgroundColor: 'rgba(0,0,0,0.1)',
  },
  btn: {
    // flex: 1,
    width: tou_bu_gao_du,
    // backgroundColor: 'rgba(0,0,0,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
  },
  titleBtn: {
    flex: 1,
    // backgroundColor: 'rgba(0,0,0,0.1)',
    height: '100%',
    justifyContent: 'center',
  },
  leftTitle: {
    paddingLeft: 10,
    paddingRight: 16,
  },
  rightTitle: {
    paddingLeft: 16,
    paddingRight: 16,
  },
})

export default Header

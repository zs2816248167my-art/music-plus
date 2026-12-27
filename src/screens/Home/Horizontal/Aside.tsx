import { memo } from 'react'
import { ScrollView, TouchableOpacity, View } from 'react-native'
import { useNavActiveId, useStatusbarHeight } from '@/store/common/hook'
import { useTheme } from '@/store/theme/hook'
import { Icon } from '@/components/common/Icon'
import { confirmDialog, createStyle, exitApp as backHome } from '@/utils/tools'
import { NAV_MENUS } from '@/config/constant'
import type { InitState } from '@/store/common/state'
// import commonState from '@/store/common/state'
import { exitApp, setNavActiveId } from '@/core/common'
import { BorderWidths } from '@/theme'
import { useSettingValue } from '@/store/setting/hook'

const dao_hang_kuan_du = 68

const yang_shi = createStyle({
  container: {
    flexGrow: 0,
    // flex: 1,
    // alignItems: 'center',
    // justifyContent: 'center',
    // padding: 10,
    borderRightWidth: BorderWidths.normal,
    paddingBottom: 10,
    width: dao_hang_kuan_du,
  },
  header: {
    paddingTop: 15,
    paddingBottom: 15,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerText: {
    textAlign: 'center',
    marginLeft: 16,
  },
  menus: {
    flex: 1,
  },
  list: {
    // paddingTop: 10,
    paddingBottom: 15,
  },
  menuItem: {
    flexDirection: 'row',
    paddingTop: 15,
    paddingBottom: 15,
    // paddingLeft: 25,
    // paddingRight: 25,
    justifyContent: 'center',
    alignItems: 'center',
    // backgroundColor: 'rgba(0, 0, 0, 0.2)',
  },
  iconContent: {
    // width: 24,
    // backgroundColor: 'rgba(0, 0, 0, 0.2)',
    alignItems: 'center',
  },
  text: {
    paddingLeft: 15,
    // fontWeight: '500',
  },
})

const Header = () => {
  const zhu_ti_3 = useTheme()
  const zhuang_tai_lan_gao_du = useStatusbarHeight()
  return (
    <View style={{ paddingTop: zhuang_tai_lan_gao_du }}>
      <View style={yang_shi.header}>
        <Icon name="album" color={zhu_ti_3['c-primary-dark-100-alpha-300']} size={22} />
      </View>
    </View>
  )
}

type IdType = InitState['navActiveId'] | 'nav_exit' | 'back_home'

const MenuItem = ({ id: biao_shi_2, icon: tu_biao, onPress: xiang_ying_an_xia }: {
  id: IdType
  icon: string
  onPress: (id: IdType) => void
}) => {
  // const t = useI18n()
  const ji_huo_biao_shi = useNavActiveId()
  const zhu_ti_2 = useTheme()

  return ji_huo_biao_shi == biao_shi_2
    ? <View style={yang_shi.menuItem}>
        <View style={yang_shi.iconContent}>
          <Icon name={tu_biao} size={20} color={zhu_ti_2['c-primary-font-active']} />
        </View>
        {/* <Text style={styles.text} size={14} color={theme['c-primary-font']}>{t(id)}</Text> */}
      </View>
    : <TouchableOpacity style={yang_shi.menuItem} onPress={() => { xiang_ying_an_xia(biao_shi_2) }}>
        <View style={yang_shi.iconContent}>
          <Icon name={tu_biao} size={20} color={zhu_ti_2['c-font-label']} />
        </View>
        {/* <Text style={styles.text} size={14}>{t(id)}</Text> */}
      </TouchableOpacity>
}

export default memo(() => {
  const zhu_ti = useTheme()
  // console.log('render drawer nav')
  const xian_shi_fan_hui_an_niu = useSettingValue('common.showBackBtn')
  const xian_shi_tui_chu_an_niu = useSettingValue('common.showExitBtn')

  const chu_li_an_xia = (biao_shi: IdType) => {
    switch (biao_shi) {
      case 'nav_exit':
        void confirmDialog({
          message: global.i18n.t('exit_app_tip'),
          confirmButtonText: global.i18n.t('list_remove_tip_button'),
        }).then(shi_fou_tui_chu => {
          if (!shi_fou_tui_chu) return
          exitApp('Exit Btn')
        })
        return
      case 'back_home':
        backHome()
        return
    }

    global.app_event.changeMenuVisible(false)
    setNavActiveId(biao_shi)
  }

  return (
    <View style={{ ...yang_shi.container, borderRightColor: zhu_ti['c-border-background'] }}>
      <Header />
      <ScrollView style={yang_shi.menus}>
        <View style={yang_shi.list}>
          {NAV_MENUS.map(cai_dan => <MenuItem key={cai_dan.id} id={cai_dan.id} icon={cai_dan.icon} onPress={chu_li_an_xia} />)}
        </View>
      </ScrollView>
      {
        xian_shi_fan_hui_an_niu ? <MenuItem id="back_home" icon="home" onPress={chu_li_an_xia} /> : null
      }
      {
        xian_shi_tui_chu_an_niu ? <MenuItem id="nav_exit" icon="exit2" onPress={chu_li_an_xia} /> : null
      }
    </View>
  )
})


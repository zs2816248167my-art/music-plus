import { memo, useMemo } from 'react'
import { View } from 'react-native'
import { useKeyboard } from '@/utils/hooks'

import Pic from './components/Pic'
import Title from './components/Title'
import PlayInfo from './components/PlayInfo'
import ControlBtn from './components/ControlBtn'
import { createStyle } from '@/utils/tools'
// import { useSettingValue } from '@/store/setting/hook'
import { useTheme } from '@/store/theme/hook'
import { useSettingValue } from '@/store/setting/hook'
import { getDesignTokens } from '@/theme/design'


export default memo(({ isHome: shi_fou_bian_liang_home = false, componentId: zu_jian_biao_shi }: { isHome?: boolean, componentId?: string }) => {
  // const { onLayout, ...layout } = useLayout()
  const { keyboardShown: bian_liang_keyboard_bian_liang_shown } = useKeyboard()
  const zhu_ti = useTheme()
  const yan_se_zu = useMemo(() => getDesignTokens(zhu_ti), [zhu_ti])
  const zi_dong_yin_cang_bo_fang_lan = useSettingValue('common.autoHidePlayBar')

  const bo_fang_qi_zu_jian = useMemo(() => (
    <View style={{ ...yang_shi.container, backgroundColor: yan_se_zu.surface }}>
      <Pic isHome={shi_fou_bian_liang_home} componentId={zu_jian_biao_shi} />
      <View style={yang_shi.center}>
        <Title isHome={shi_fou_bian_liang_home} componentId={zu_jian_biao_shi} />
        {/* <View style={{ ...styles.row, justifyContent: 'space-between' }}>
          <PlayTime />
        </View> */}
        <PlayInfo isHome={shi_fou_bian_liang_home} />
      </View>
      <View style={yang_shi.right}>
        <ControlBtn />
      </View>
    </View>
  ), [yan_se_zu, shi_fou_bian_liang_home, zu_jian_biao_shi])

  // console.log('render pb')

  return zi_dong_yin_cang_bo_fang_lan && bian_liang_keyboard_bian_liang_shown ? null : bo_fang_qi_zu_jian
})


const yang_shi = createStyle({
  container: {
    marginHorizontal: 16,
    marginTop: 6,
    marginBottom: 4,
    minHeight: 66,
    // height: 100,
    // paddingTop: progressContentPadding,
    // marginTop: -progressContentPadding,
    // backgroundColor: 'rgba(0, 0, 0, .1)',
    // borderTopWidth: BorderWidths.normal2,
    paddingVertical: 4,
    paddingLeft: 0,
    // backgroundColor: AppColors.primary,
    // backgroundColor: 'red',
    borderRadius: 36,
    flexDirection: 'row',
    alignItems: 'center',
    elevation: 0,
  },
  left: {
    // borderRadius: 3,
    flexGrow: 0,
    flexShrink: 0,
  },
  center: {
    flexDirection: 'column',
    flexGrow: 1,
    flexShrink: 1,
    paddingLeft: 8,
    // justifyContent: 'space-evenly',
    // height: 48,
    // backgroundColor: 'rgba(0, 0, 0, .1)',
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    flexGrow: 0,
    flexShrink: 0,
    paddingLeft: 5,
    paddingRight: 5,
  },
  // row: {
  //   flexDirection: 'row',
  //   flexGrow: 0,
  //   flexShrink: 0,
  // },
})

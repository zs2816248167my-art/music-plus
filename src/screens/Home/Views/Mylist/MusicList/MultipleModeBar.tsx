import { useState, useRef, useCallback, useMemo, forwardRef, useImperativeHandle } from 'react'
import { Animated, View, TouchableOpacity } from 'react-native'

import Text from '@/components/common/Text'
import Button from '@/components/common/Button'
import { useTheme } from '@/store/theme/hook'
import { createStyle } from '@/utils/tools'
import { BorderWidths } from '@/theme'

export type SelectMode = 'single' | 'range'

export interface MultipleModeBarProps {
  onSwitchMode: (mode: SelectMode) => void
  onSelectAll: (isAll: boolean) => void
  onExitSelectMode: () => void
}
export interface MultipleModeBarType {
  show: () => void
  setVisibleBar: (visible: boolean) => void
  setIsSelectAll: (isAll: boolean) => void
  setSwitchMode: (mode: SelectMode) => void
  exitSelectMode: () => void
}

export default forwardRef<MultipleModeBarType, MultipleModeBarProps>(({ onSelectAll: xiang_ying_xuan_ze_quan_bu, onSwitchMode: xiang_ying_qie_huan_mo_shi, onExitSelectMode: xiang_ying_tui_chu_xuan_ze_mo_shi }, yin_yong) => {
  // const isGetDetailFailedRef = useRef(false)
  const [ke_jian_2, ji_he_ke_jian] = useState(false)
  const [dong_hua_yi_bo_fang, ji_he_bian_liang_animat_yi_bo_fang] = useState(true)
  const dong_hua_bian_liang_fade = useRef(new Animated.Value(0)).current
  const dong_hua_bian_liang_translate_zong_zhi = useRef(new Animated.Value(0)).current
  const [xuan_ze_mo_shi, ji_he_xuan_ze_mo_shi] = useState<SelectMode>('single')
  const [shi_fou_xuan_ze_quan_bu, ji_he_shi_fou_xuan_ze_quan_bu] = useState(false)
  const [ke_jian_lan, ji_he_ke_jian_lan] = useState(true)
  const zhu_ti = useTheme()

  useImperativeHandle(yin_yong, () => ({
    show() {
      chu_li_xian_shi()
    },
    setVisibleBar(ke_jian) {
      ji_he_ke_jian_lan(ke_jian)
    },
    setIsSelectAll(shi_fou_quan_bu) {
      ji_he_shi_fou_xuan_ze_quan_bu(shi_fou_quan_bu)
    },
    setSwitchMode(mo_shi: SelectMode) {
      ji_he_xuan_ze_mo_shi(mo_shi)
    },
    exitSelectMode() {
      chu_li_yin_cang()
    },
  }))

  const chu_li_xian_shi = useCallback(() => {
    // console.log('show List')
    ji_he_ke_jian(true)
    ji_he_bian_liang_animat_yi_bo_fang(false)
    requestAnimationFrame(() => {
      dong_hua_bian_liang_translate_zong_zhi.setValue(-20)

      Animated.parallel([
        Animated.timing(dong_hua_bian_liang_fade, {
          toValue: 0.92,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(dong_hua_bian_liang_translate_zong_zhi, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start(() => {
        ji_he_bian_liang_animat_yi_bo_fang(true)
      })
    })
  }, [dong_hua_bian_liang_fade, dong_hua_bian_liang_translate_zong_zhi])

  const chu_li_yin_cang = useCallback(() => {
    ji_he_bian_liang_animat_yi_bo_fang(false)
    Animated.parallel([
      Animated.timing(dong_hua_bian_liang_fade, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(dong_hua_bian_liang_translate_zong_zhi, {
        toValue: -20,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(yi_wan_cheng => {
      if (!yi_wan_cheng) return
      ji_he_ke_jian(false)
      ji_he_bian_liang_animat_yi_bo_fang(true)
    })
  }, [dong_hua_bian_liang_fade, dong_hua_bian_liang_translate_zong_zhi])


  const bian_liang_anima_feng_ge = useMemo(() => ({
    ...yang_shi.container,
    // backgroundColor: theme['c-content-background'],
    borderBottomColor: zhu_ti['c-border-background'],
    opacity: ke_jian_lan ? dong_hua_bian_liang_fade : 0, // Bind opacity to animated value
    transform: [
      { translateY: dong_hua_bian_liang_translate_zong_zhi },
    ],
  }), [dong_hua_bian_liang_fade, dong_hua_bian_liang_translate_zong_zhi, zhu_ti, ke_jian_lan])

  const chu_li_xuan_ze_quan_bu = useCallback(() => {
    const xuan_ze_quan_bu = !shi_fou_xuan_ze_quan_bu
    ji_he_shi_fou_xuan_ze_quan_bu(xuan_ze_quan_bu)
    xiang_ying_xuan_ze_quan_bu(xuan_ze_quan_bu)
  }, [shi_fou_xuan_ze_quan_bu, xiang_ying_xuan_ze_quan_bu])

  const zu_jian = useMemo(() => {
    return (
      <Animated.View style={bian_liang_anima_feng_ge}>
        <View style={yang_shi.switchBtn}>
          <Button onPress={() => { xiang_ying_qie_huan_mo_shi('single') }} style={{ ...yang_shi.btn, backgroundColor: xuan_ze_mo_shi == 'single' ? zhu_ti['c-button-background'] : 'rgba(0,0,0,0)' }}>
            <Text color={zhu_ti['c-button-font']}>{global.i18n.t('list_select_single')}</Text>
          </Button>
          <Button onPress={() => { xiang_ying_qie_huan_mo_shi('range') }} style={{ ...yang_shi.btn, backgroundColor: xuan_ze_mo_shi == 'range' ? zhu_ti['c-button-background'] : 'rgba(0,0,0,0)' }}>
            <Text color={zhu_ti['c-button-font']}>{global.i18n.t('list_select_range')}</Text>
          </Button>
        </View>
        <TouchableOpacity onPress={chu_li_xuan_ze_quan_bu} style={yang_shi.btn}>
          <Text color={zhu_ti['c-button-font']}>{global.i18n.t(shi_fou_xuan_ze_quan_bu ? 'list_select_unall' : 'list_select_all')}</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={xiang_ying_tui_chu_xuan_ze_mo_shi} style={yang_shi.btn}>
          <Text color={zhu_ti['c-button-font']}>{global.i18n.t('list_select_cancel')}</Text>
        </TouchableOpacity>
      </Animated.View>
    )
  }, [bian_liang_anima_feng_ge, xuan_ze_mo_shi, zhu_ti, chu_li_xuan_ze_quan_bu, shi_fou_xuan_ze_quan_bu, xiang_ying_tui_chu_xuan_ze_mo_shi, xiang_ying_qie_huan_mo_shi])

  return !ke_jian_2 && dong_hua_yi_bo_fang ? null : zu_jian
})

const yang_shi = createStyle({
  container: {
    flex: 1,
    position: 'absolute',
    left: 0,
    top: 0,
    width: '100%',
    height: '100%',
    flexDirection: 'row',
    borderBottomWidth: BorderWidths.normal,
  },
  switchBtn: {
    flexDirection: 'row',
    flex: 1,
  },
  btn: {
    // flex: 1,
    paddingLeft: 18,
    paddingRight: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
})

import { useRef, useState, useCallback, useMemo, useEffect, forwardRef, useImperativeHandle, type Ref } from 'react'
import { StyleSheet, View, Animated } from 'react-native'
// import PropTypes from 'prop-types'
// import { AppColors } from '@/theme'
import { useTheme } from '@/store/theme/hook'
import List, { type ItemT, type ListProps, type ListType } from './List'
// import InsetShadow from 'react-native-inset-shadow'

export interface SearchTipListProps<T> extends ListProps<T> {
  onPressBg?: () => void
}
export interface SearchTipListType<T> {
  setList: (list: T[]) => void
  setHeight: (height: number) => void
}

const bian_liang_noop = () => {}

const Component = <T extends ItemT<T>>({ onPressBg: xiang_ying_an_xia_bei_jing = bian_liang_noop, ...shu_xing }: SearchTipListProps<T>, yin_yong: Ref<SearchTipListType<T>>) => {
  const zhu_ti = useTheme()
  const bian_liang_translate_zong_zhi = useRef(new Animated.Value(0)).current
  const bi_li_zong_zhi = useRef(new Animated.Value(0)).current
  const [ke_jian, ji_he_ke_jian] = useState(false)
  const [dong_hua_yi_bo_fang, ji_he_bian_liang_animat_yi_bo_fang] = useState(true)
  const lie_biao_yin_yong = useRef<ListType<T>>(null)
  const shang_yi_lie_biao_yin_yong = useRef<T[]>([])
  const gao_du_yin_yong = useRef(0)
  const mu_biao_ke_jian_yin_yong = useRef(false)
  const xian_shi_zhen_yin_yong = useRef<number | null>(null)
  const lie_biao_zhen_yin_yong = useRef<number | null>(null)
  const yi_gua_zai = useRef(true)

  const qu_xiao_zhen_hui_diao = useCallback(() => {
    if (xian_shi_zhen_yin_yong.current != null) {
      cancelAnimationFrame(xian_shi_zhen_yin_yong.current)
      xian_shi_zhen_yin_yong.current = null
    }
    if (lie_biao_zhen_yin_yong.current != null) {
      cancelAnimationFrame(lie_biao_zhen_yin_yong.current)
      lie_biao_zhen_yin_yong.current = null
    }
  }, [])

  useEffect(() => {
    yi_gua_zai.current = true
    return () => {
      yi_gua_zai.current = false
      qu_xiao_zhen_hui_diao()
      bian_liang_translate_zong_zhi.stopAnimation()
      bi_li_zong_zhi.stopAnimation()
    }
  }, [bi_li_zong_zhi, bian_liang_translate_zong_zhi, qu_xiao_zhen_hui_diao])

  const chu_li_xian_shi = useCallback(() => {
    if (!gao_du_yin_yong.current) return
    qu_xiao_zhen_hui_diao()
    bian_liang_translate_zong_zhi.stopAnimation()
    bi_li_zong_zhi.stopAnimation()
    mu_biao_ke_jian_yin_yong.current = true
    ji_he_ke_jian(true)
    ji_he_bian_liang_animat_yi_bo_fang(false)
    xian_shi_zhen_yin_yong.current = requestAnimationFrame(() => {
      xian_shi_zhen_yin_yong.current = null
      if (!yi_gua_zai.current || !mu_biao_ke_jian_yin_yong.current) return
      bian_liang_translate_zong_zhi.setValue(-gao_du_yin_yong.current / 2)
      bi_li_zong_zhi.setValue(0)

      Animated.parallel([
        Animated.timing(bian_liang_translate_zong_zhi, {
          toValue: 0,
          duration: 240,
          useNativeDriver: true,
        }),
        Animated.timing(bi_li_zong_zhi, {
          toValue: 1,
          duration: 240,
          useNativeDriver: true,
        }),
      ]).start(() => {
        if (!yi_gua_zai.current) return
        if (mu_biao_ke_jian_yin_yong.current) ji_he_bian_liang_animat_yi_bo_fang(true)
      })
    })
  }, [bian_liang_translate_zong_zhi, bi_li_zong_zhi, qu_xiao_zhen_hui_diao])

  const chu_li_yin_cang = useCallback(() => {
    qu_xiao_zhen_hui_diao()
    bian_liang_translate_zong_zhi.stopAnimation()
    bi_li_zong_zhi.stopAnimation()
    mu_biao_ke_jian_yin_yong.current = false
    // 隐藏开始瞬间即切为不可交互，避免 240ms 收起动画期间阻挡底层列表点击与滑动
    ji_he_ke_jian(false)
    ji_he_bian_liang_animat_yi_bo_fang(false)
    Animated.parallel([
      Animated.timing(bian_liang_translate_zong_zhi, {
        toValue: -gao_du_yin_yong.current / 2,
        duration: 220,
        useNativeDriver: true,
      }),
      Animated.timing(bi_li_zong_zhi, {
        toValue: 0,
        duration: 220,
        useNativeDriver: true,
      }),
    ]).start(({ finished: yi_wan_cheng }) => {
      if (!yi_gua_zai.current || mu_biao_ke_jian_yin_yong.current) return
      if (yi_wan_cheng || !mu_biao_ke_jian_yin_yong.current) {
        ji_he_ke_jian(false)
        ji_he_bian_liang_animat_yi_bo_fang(true)
      }
    })
  }, [bian_liang_translate_zong_zhi, bi_li_zong_zhi, qu_xiao_zhen_hui_diao])

  useImperativeHandle(yin_yong, () => ({
    setList(lie_biao) {
      if (shang_yi_lie_biao_yin_yong.current.length || mu_biao_ke_jian_yin_yong.current) {
        if (!lie_biao.length) chu_li_yin_cang()
      } else if (lie_biao.length) chu_li_xian_shi()
      shang_yi_lie_biao_yin_yong.current = lie_biao
      if (lie_biao_zhen_yin_yong.current != null) cancelAnimationFrame(lie_biao_zhen_yin_yong.current)
      lie_biao_zhen_yin_yong.current = requestAnimationFrame(() => {
        lie_biao_zhen_yin_yong.current = null
        lie_biao_yin_yong.current?.setList(lie_biao)
      })
    },
    setHeight(gao_du) {
      gao_du_yin_yong.current = gao_du
    },
  }), [chu_li_xian_shi, chu_li_yin_cang])


  const zu_jian = useMemo(() => (
    <Animated.View
      pointerEvents={ke_jian ? 'auto' : 'none'}
      style={{
        ...yang_shi.anima,
        transform: [
          { translateY: bian_liang_translate_zong_zhi },
          { scaleY: bi_li_zong_zhi },
        ],
      }}>
      <View style={{ ...yang_shi.container, backgroundColor: zhu_ti['c-content-background'] }}>
        <List ref={lie_biao_yin_yong} {...shu_xing} />
      </View>
      <View style={yang_shi.blank} onTouchStart={xiang_ying_an_xia_bei_jing}></View>
    </Animated.View>
  ), [ke_jian, xiang_ying_an_xia_bei_jing, shu_xing, bi_li_zong_zhi, zhu_ti, bian_liang_translate_zong_zhi])

  return !ke_jian && dong_hua_yi_bo_fang ? null : zu_jian
}

export default forwardRef(Component) as
  <T,>(p: SearchTipListProps<T> & { ref?: Ref<SearchTipListType<T>> }) => JSX.Element | null

const yang_shi = StyleSheet.create({
  anima: {
    position: 'absolute',
    left: 0,
    top: 0,
    height: '100%',
    width: '100%',
    zIndex: 10,
  },
  container: {
    flex: 0,
    // flexGrow: 0,
    // borderBottomWidth: BorderWidths.normal,
    elevation: 2,
    maxHeight: '80%',
  },
  blank: {
    flex: 1,
    flexGrow: 1,
    // backgroundColor: 'transparent',
    // backgroundColor: 'rgba(0,0,0,0.2)',
  },
})

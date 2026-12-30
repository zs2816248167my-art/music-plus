import { forwardRef, memo, useEffect, useImperativeHandle, useState } from 'react'
import { View } from 'react-native'
import { BorderWidths } from '@/theme'
import ButtonBar from './ActionBar'
import { useNavigationComponentDidAppear } from '@/navigation'
import { NAV_SHEAR_NATIVE_IDS } from '@/config/constant'
import { scaleSizeW } from '@/utils/pixelRatio'
import { useTheme } from '@/store/theme/hook'
import Text, { AnimatedText } from '@/components/common/Text'
import { createStyle } from '@/utils/tools'
import Image from '@/components/common/Image'
import { useListInfo } from './state'
import { useAnimateOnecNumber } from '@/utils/hooks/useAnimateNumber'
import { useStatusbarHeight } from '@/store/common/hook'
import { decode } from 'he'

const tu_pian_kuan_du = scaleSizeW(88)

const CountText = memo(({ count: ji_shu }: { count: string }) => {
  const [dong_hua_bian_liang_fade] = useAnimateOnecNumber(0, 1, 250, false)
  const [dong_hua_bian_liang_translate_zong_zhi] = useAnimateOnecNumber(10, 0, 250, false)
  return (
    <AnimatedText style={{
      ...yang_shi.playCount,
      opacity: dong_hua_bian_liang_fade,
      transform: [
        { translateY: dong_hua_bian_liang_translate_zong_zhi },
      ],
    }} numberOfLines={ 1 }>{ji_shu}</AnimatedText>
  )
}, (shang_yi_shu_xing, xia_yi_shu_xing) => {
  return true
})

const Pic = ({ componentId: zu_jian_biao_shi_2, playCount: bo_fang_ji_shu, imgUrl: tu_pian_di_zhi }: {
  componentId: string
  playCount: string
  imgUrl?: string
}) => {
  const [tu_pian, ji_he_tu_pian] = useState(tu_pian_di_zhi)
  const [bian_liang_animated, ji_he_bian_liang_animated] = useState(false)
  const xin_xi_3 = useListInfo()
  useEffect(() => {
    if (bian_liang_animated) ji_he_tu_pian(tu_pian_di_zhi)
  }, [tu_pian_di_zhi, bian_liang_animated])

  useNavigationComponentDidAppear(zu_jian_biao_shi_2, () => {
    ji_he_bian_liang_animated(true)
  })

  return (
    <View style={{ ...yang_shi.listItemImg, width: tu_pian_kuan_du, height: tu_pian_kuan_du }}>
      <Image nativeID={`${NAV_SHEAR_NATIVE_IDS.songlistDetail_pic}_to_${xin_xi_3.id}`} url={tu_pian} style={{ flex: 1, borderRadius: 4 }} />
      {
        bo_fang_ji_shu && bian_liang_animated ? <CountText count={bo_fang_ji_shu} /> : null
      }
    </View>
  )
}

export interface HeaderProps {
  componentId: string
}

export interface HeaderType {
  setInfo: (info: DetailInfo) => void
}
export interface DetailInfo {
  name: string
  desc: string
  playCount: string
  imgUrl?: string
}

export default forwardRef<HeaderType, HeaderProps>(({ componentId: zu_jian_biao_shi }: { componentId: string }, yin_yong) => {
  const zhuang_tai_lan_gao_du = useStatusbarHeight()
  const zhu_ti = useTheme()
  const xin_xi_2 = useListInfo()
  const [xiang_qing_xin_xi, ji_he_xiang_qing_xin_xi] = useState<DetailInfo>({ name: '', desc: '', playCount: '', imgUrl: xin_xi_2.img })

  useImperativeHandle(yin_yong, () => ({
    setInfo(xin_xi) {
      ji_he_xiang_qing_xin_xi(xin_xi)
    },
  }), [])

  return (
    <View style={{ ...yang_shi.container, paddingTop: zhuang_tai_lan_gao_du, borderBottomColor: zhu_ti['c-border-background'] }}>
      <View style={{ flexDirection: 'row', flexGrow: 0, flexShrink: 0, padding: 10 }}>
        <Pic componentId={zu_jian_biao_shi} playCount={xiang_qing_xin_xi.playCount} imgUrl={xiang_qing_xin_xi.imgUrl} />
        <View style={{ flexDirection: 'column', flexGrow: 1, flexShrink: 1, paddingLeft: 16, justifyContent: 'center', gap: 6 }} nativeID={NAV_SHEAR_NATIVE_IDS.songlistDetail_title}>
          <Text size={20} style={{ fontWeight: '500' }} numberOfLines={ 2 }>{xiang_qing_xin_xi.name}</Text>
          <View style={{ flexGrow: 0, flexShrink: 1 }}>
            <Text size={13} color={zhu_ti['c-font-label']} numberOfLines={ 4 }>{decode(xiang_qing_xin_xi.desc.replace(/<br\s*\/?\s*>/gi, '\n').replace(/<[^>]+>/g, ''))}</Text>
          </View>
        </View>
      </View>
      <ButtonBar componentId={zu_jian_biao_shi} />
      {/* <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <View style={{ flexGrow: 0, flexShrink: 1, paddingTop: 5, paddingRight: 5 }}>
              <Text style={{ fontSize: 12, color: AppColors.normal20 }} numberOfLines={ 1 }>{playCount || '-'}</Text>
              <Text style={{ fontSize: 12, color: AppColors.normal30 }} numberOfLines={ 1 }>{this.props.selectListInfo.author || this.props.listDetailData.info.author}</Text>
            </View>
      </View> */}
    </View>
  )
})

const yang_shi = createStyle({
  container: {
    flexDirection: 'column',
    flexWrap: 'nowrap',
    borderBottomWidth: BorderWidths.normal,
  },
  listItemImg: {
    // backgroundColor: '#eee',
    flexGrow: 0,
    flexShrink: 0,
    overflow: 'hidden',
    // width: 70,
    // height: 70,
    // ...Platform.select({
    //   ios: {
    //     shadowColor: '#000',
    //     shadowOffset: {
    //       width: 0,
    //       height: 1,
    //     },
    //     shadowOpacity: 0.20,
    //     shadowRadius: 1.41,
    //   },
    //   android: {
    //     elevation: 2,
    //   },
    // }),
  },
  playCount: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    width: '100%',
    fontSize: 12,
    paddingLeft: 3,
    paddingRight: 3,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    color: '#fff',
    borderBottomLeftRadius: 4,
    borderBottomRightRadius: 4,
  },
})

// import { useEffect, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { useTheme } from '@/store/theme/hook'
import ImageBackground from '@/components/common/ImageBackground'
import { useWindowSize } from '@/utils/hooks'
import { useMemo } from 'react'
import { scaleSizeAbsHR } from '@/utils/pixelRatio'
import { defaultHeaders } from './common/Image'
import SizeView from './SizeView'
import { useBgPic } from '@/store/common/hook'
import { useSettingValue } from '@/store/setting/hook'
import WallpaperBackground from '@/components/common/WallpaperBackground'

interface Props {
  children: React.ReactNode
}

const shi_jiao_yuan_jiao = Math.max(scaleSizeAbsHR(18), 10)

export default ({ children: zi_jie_dian }: Props) => {
  const zhu_ti = useTheme()
  const chuang_kou_da_xiao = useWindowSize()
  const tu_pian = useBgPic()
  const bi_zhi_lu_jing = useSettingValue('theme.wallpaper.path')
  const bi_zhi_zhong_lei = useSettingValue('theme.wallpaper.kind')
  const bi_zhi_zuo_yong_yu = useSettingValue('theme.wallpaper.scope')
  const useWallpaper = bi_zhi_lu_jing.length > 0 && bi_zhi_zhong_lei != 'none' && bi_zhi_zhong_lei != 'mpkg' &&
    (bi_zhi_zuo_yong_yu == 'all' || bi_zhi_zuo_yong_yu == 'pages')
  // const [wh, setWH] = useState<{ width: number | string, height: number | string }>({ width: '100%', height: Dimensions.get('screen').height })

  // 固定宽高度 防止弹窗键盘时大小改变导致背景被缩放
  // useEffect(() => {
  //   const onChange = () => {
  //     setWH({ width: '100%', height: '100%' })
  //   }

  //   const changeEvent = Dimensions.addEventListener('change', onChange)
  //   return () => {
  //     changeEvent.remove()
  //   }
  // }, [])
  // const handleLayout = (e: LayoutChangeEvent) => {
  //   // console.log('handleLayout', e.nativeEvent)
  //   // console.log(Dimensions.get('screen'))
  //   setWH({ width: e.nativeEvent.layout.width, height: Dimensions.get('screen').height })
  // }
  // console.log('render page content')

  const bi_zhi_zu_jian = useMemo(() => (
    <View style={{ flex: 1, overflow: 'hidden' }}>
      <WallpaperBackground style={{ position: 'absolute', left: 0, top: 0, height: chuang_kou_da_xiao.height, width: chuang_kou_da_xiao.width }}
        path={bi_zhi_lu_jing} kind={bi_zhi_zhong_lei as 'image' | 'gif' | 'video'} />
      <View style={{ ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.16)' }} />
      <View style={{ flex: 1 }}>{zi_jie_dian}</View>
    </View>
  ), [zi_jie_dian, bi_zhi_zhong_lei, bi_zhi_lu_jing, chuang_kou_da_xiao.height, chuang_kou_da_xiao.width])
  const zhu_ti_zu_jian = useMemo(() => (
    <View style={{ flex: 1, overflow: 'hidden' }}>
      <ImageBackground
        style={{ position: 'absolute', left: 0, top: 0, height: chuang_kou_da_xiao.height, width: chuang_kou_da_xiao.width, backgroundColor: zhu_ti['c-content-background'] }}
        source={zhu_ti['bg-image']}
        resizeMode="cover"
      >
      </ImageBackground>
      <View style={{ flex: 1, flexDirection: 'column', backgroundColor: zhu_ti['c-main-background'] }}>
        {zi_jie_dian}
      </View>
    </View>
  ), [zi_jie_dian, zhu_ti, chuang_kou_da_xiao.height, chuang_kou_da_xiao.width])
  const tu_pian_zu_jian = useMemo(() => {
    return (
      <View style={{ flex: 1, overflow: 'hidden' }}>
        <ImageBackground
          style={{ position: 'absolute', left: 0, top: 0, height: chuang_kou_da_xiao.height, width: chuang_kou_da_xiao.width, backgroundColor: zhu_ti['c-content-background'] }}
          source={{ uri: tu_pian!, headers: defaultHeaders }}
          resizeMode="cover"
          blurRadius={shi_jiao_yuan_jiao}
        >
          <View style={{ flex: 1, flexDirection: 'column', backgroundColor: zhu_ti['c-content-background'], opacity: 0.76 }}></View>
        </ImageBackground>
        <View style={{ flex: 1, flexDirection: 'column' }}>
          {zi_jie_dian}
        </View>
      </View>
    )
  }, [zi_jie_dian, tu_pian, zhu_ti, chuang_kou_da_xiao.height, chuang_kou_da_xiao.width])

  return (
    <>
      <SizeView />
      {useWallpaper ? bi_zhi_zu_jian : tu_pian ? tu_pian_zu_jian : zhu_ti_zu_jian}
    </>
  )
}

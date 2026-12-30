import { useTheme } from '@/store/theme/hook'
import { Icon } from './Icon'
import { getDesignTokens } from '@/theme/design'
import { BorderRadius } from '@/theme'
import { createStyle } from '@/utils/tools'
import { type ComponentProps, memo, useCallback, useEffect, useMemo, useState } from 'react'
import { View, type ViewProps, StyleSheet, Image as FastImage, PixelRatio } from 'react-native'
// import FastImage, { type FastImageProps } from 'react-native-fast-image'
import { useLayout } from '@/utils/hooks'
// export type { OnLoadEvent } from 'react-native-fast-image'

export interface ImageProps extends ViewProps {
  style: ComponentProps<typeof FastImage>['style']
  url?: string | number | null
  cache?: boolean
  resizeMode?: ComponentProps<typeof FastImage>['resizeMode']
  onError?: (url: string | number) => void
}


export const defaultHeaders = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; WOW64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/69.0.3497.100 Safari/537.36',
}

const WANG_YI_TU_CHUANG_RE = /^https?:\/\/[^/]*\.music\.126\.net\//i

// 为小/中尺寸列表封面按视图大小自动追加网易云 CDN 缩略图参数，避免把 2000~3000px 原图直接解码灌入 GPU 纹理导致卡死
export const optimizeImageUrl = (
  di_zhi?: string | null,
  feng_ge?: ImageProps['style'],
  xiang_su_bi?: number,
): string | null | undefined => {
  if (!di_zhi || typeof di_zhi !== 'string') return di_zhi
  if (!WANG_YI_TU_CHUANG_RE.test(di_zhi) || di_zhi.includes('?') || di_zhi.includes('#')) return di_zhi
  const zhan_ping = feng_ge ? StyleSheet.flatten(feng_ge) : null
  const kuan_du = typeof zhan_ping?.width === 'number' && Number.isFinite(zhan_ping.width) ? zhan_ping.width : 0
  const gao_du = typeof zhan_ping?.height === 'number' && Number.isFinite(zhan_ping.height) ? zhan_ping.height : 0
  const zui_da_bian = Math.max(kuan_du, gao_du)
  if (kuan_du <= 0 || gao_du <= 0 || zui_da_bian > 240) return di_zhi
  const bi_lv = typeof xiang_su_bi === 'number' && Number.isFinite(xiang_su_bi) ? xiang_su_bi : PixelRatio.get()
  const bei_lv = Math.min(3, Math.max(2, bi_lv || 2))
  const mu_biao_xiang_su = Math.min(640, Math.max(200, Math.ceil((zui_da_bian * bei_lv) / 80) * 80))
  return `${di_zhi}?param=${mu_biao_xiang_su}y${mu_biao_xiang_su}`
}

const EmptyPic = memo(({ style: feng_ge_2, nativeID: bian_liang_native_biao_shi_2 }: { style: ImageProps['style'], nativeID: ImageProps['nativeID'] }) => {
  const zhu_ti = useTheme()
  const yan_se_zu = getDesignTokens(zhu_ti)
  const { onLayout: xiang_ying_bu_ju, width: kuan_du } = useLayout()
  const da_xiao = kuan_du * 0.36

  return (
    <View style={StyleSheet.compose({ ...yang_shi.emptyPic, backgroundColor: yan_se_zu.elevated }, feng_ge_2)} onLayout={xiang_ying_bu_ju} nativeID={bian_liang_native_biao_shi_2}>
      <View style={{ width: da_xiao * 1.8, height: da_xiao * 1.8, borderRadius: da_xiao, borderWidth: 1, borderColor: yan_se_zu.border, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name="album" rawSize={da_xiao * 0.75} color={yan_se_zu.accent} />
      </View>
    </View>
  )
})

const Image = memo(({ url: di_zhi, cache: huan_cun, resizeMode: bian_liang_resize_mo_shi = 'cover', style: feng_ge, onError: xiang_ying_cuo_wu, nativeID: bian_liang_native_biao_shi }: ImageProps) => {
  const [shi_fou_cuo_wu, ji_he_cuo_wu] = useState(false)
  const chu_li_cuo_wu = useCallback(() => {
    ji_he_cuo_wu(true)
    xiang_ying_cuo_wu?.(di_zhi!)
  }, [xiang_ying_cuo_wu, di_zhi])
  const shi_fou_ben_di_zi_yuan = typeof di_zhi == 'number'
  const zi_yuan_zhi_2 = useMemo(() => {
    if (typeof di_zhi == 'number') return FastImage.resolveAssetSource(di_zhi).uri
    if (!di_zhi) return di_zhi
    if (di_zhi.startsWith('/')) return 'file://' + di_zhi
    return optimizeImageUrl(di_zhi, feng_ge)
  }, [di_zhi, feng_ge])
  useEffect(() => {
    ji_he_cuo_wu(false)
  }, [zi_yuan_zhi_2])
  const xian_shi_mo_ren = useMemo(() => !zi_yuan_zhi_2 || shi_fou_cuo_wu, [shi_fou_cuo_wu, zi_yuan_zhi_2])
  return (
    xian_shi_mo_ren ? <EmptyPic style={feng_ge} nativeID={bian_liang_native_biao_shi} />
      : (
          <FastImage
            style={feng_ge}
            source={{
              uri: zi_yuan_zhi_2!,
              headers: defaultHeaders,
              cache: huan_cun === false ? 'reload' : 'force-cache',
              // priority: FastImage.priority.normal,
              // cache: cache === false ? 'web' : 'immutable',
            }}
            onError={chu_li_cuo_wu}
            resizeMode={bian_liang_resize_mo_shi}
            resizeMethod={shi_fou_ben_di_zi_yuan ? 'auto' : 'resize'}
            fadeDuration={0}
            nativeID={bian_liang_native_biao_shi}
          />
        )
  )
}, (shang_yi_shu_xing, xia_yi_shu_xing) => {
  return shang_yi_shu_xing.url == xia_yi_shu_xing.url &&
    shang_yi_shu_xing.style == xia_yi_shu_xing.style &&
    shang_yi_shu_xing.nativeID == xia_yi_shu_xing.nativeID
})

export const getSize = (zi_yuan_zhi: string, cheng_gong: (width: number, height: number) => void, bian_liang_failure?: (error: any) => void) => {
  FastImage.getSize(zi_yuan_zhi, cheng_gong, bian_liang_failure)
}
export const clearMemoryCache = async() => {
  // return Promise.all([FastImage.clearMemoryCache(), FastImage.clearDiskCache()])
}
export default Image

const yang_shi = createStyle({
  emptyPic: {
    borderRadius: BorderRadius.normal,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    paddingLeft: 2,
  },
})

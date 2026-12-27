import { useEffect, useState } from 'react'
import { TouchableOpacity, View } from 'react-native'
import Image, { getSize } from '@/components/common/Image'
import { createStyle } from '@/utils/tools'
import Text from '@/components/common/Text'
import { scaleSizeH } from '@/utils/pixelRatio'
import { BorderWidths } from '@/theme'
import { useTheme } from '@/store/theme/hook'

const zui_da_tu_pian_gao_du = scaleSizeH(260)


export default ({ url: di_zhi, maxWidth: zui_da_kuan_du }: { url: string, maxWidth: number }) => {
  const [xian_shi, ji_he_xian_shi] = useState(false)
  const [bian_liang_wh, ji_he_bian_liang_wh] = useState({ width: 0, height: 0 })
  const zhu_ti = useTheme()

  useEffect(() => {
    getSize(di_zhi, (zhen_shi_kuan_du, zhen_shi_gao_du) => {
      let kuan_du = 0
      let gao_du = 0

      if (kuan_du && !gao_du) {
        gao_du = zhen_shi_gao_du * (kuan_du / zhen_shi_kuan_du)
      } else if (!kuan_du && gao_du) {
        kuan_du = zhen_shi_kuan_du * (gao_du / zhen_shi_gao_du)
      } else {
        if (zui_da_kuan_du && zhen_shi_kuan_du > zui_da_kuan_du) {
          kuan_du = zui_da_kuan_du
          gao_du = zhen_shi_gao_du * (kuan_du / zhen_shi_kuan_du)

          if (zui_da_tu_pian_gao_du && gao_du > zui_da_tu_pian_gao_du) {
            kuan_du = zhen_shi_kuan_du * (zui_da_tu_pian_gao_du / zhen_shi_gao_du)
            gao_du = zui_da_tu_pian_gao_du
          }
        } else if (zui_da_tu_pian_gao_du && zhen_shi_gao_du > zui_da_tu_pian_gao_du) {
          kuan_du = zhen_shi_kuan_du * (gao_du / zhen_shi_gao_du)
          gao_du = zui_da_tu_pian_gao_du
        }
      }
      ji_he_bian_liang_wh({ width: kuan_du || zhen_shi_kuan_du, height: gao_du || zhen_shi_gao_du })
    })
  }, [zui_da_kuan_du, di_zhi])

  return (
    bian_liang_wh.width ? (
      <View style={{ height: bian_liang_wh.height, width: bian_liang_wh.width }}>
        {
          xian_shi ? (<Image
            url={di_zhi}
            style={{ height: bian_liang_wh.height, width: bian_liang_wh.width, borderWidth: BorderWidths.normal, borderColor: zhu_ti['c-border-background'] }}
          />) : (
            <TouchableOpacity style={{ ...yang_shi.defaultPic, borderColor: zhu_ti['c-border-background'], backgroundColor: zhu_ti['c-primary-light-200-alpha-900'] }} onPress={() => { ji_he_xian_shi(true) }}>
              <Text size={13} color={zhu_ti['c-primary-font-hover']}>{global.i18n.t('comment_show_image')}</Text>
            </TouchableOpacity>
          )
        }
      </View>
    ) : null
  )
}

const yang_shi = createStyle({
  defaultPic: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: BorderWidths.normal,
    borderStyle: 'dashed',
  },
})

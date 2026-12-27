import { memo, useCallback, useRef } from 'react'

import { TouchableOpacity, View } from 'react-native'
import { useTheme } from '@/store/theme/hook'
import Text from '@/components/common/Text'
import { createStyle } from '@/utils/tools'
import Image from '@/components/common/Image'
import FileSelect, { type FileSelectType } from '@/components/common/FileSelect'
import { BorderWidths } from '@/theme'


export interface PicItemProps {
  value: string
  label: string
  onOnlineMatch: () => void
  onChanged: (text: string) => void
}

export default memo(({ value: shu_zhi, label: biao_qian, onOnlineMatch: xiang_ying_zai_xian_pi_pei, onChanged: xiang_ying_yi_bian_geng }: PicItemProps) => {
  const zhu_ti = useTheme()
  const wen_jian_xuan_ze_yin_yong = useRef<FileSelectType>(null)
  const chu_li_yi_chu_wen_jian = useCallback(() => {
    xiang_ying_yi_bian_geng('')
  }, [xiang_ying_yi_bian_geng])
  const chu_li_xian_shi_xuan_ze_wen_jian = useCallback(() => {
    wen_jian_xuan_ze_yin_yong.current?.show({
      title: global.i18n.t('metadata_edit_modal_form_select_pic_title'),
      dirOnly: false,
      filter: ['jpg', 'jpeg', 'png'],
    }, (lu_jing) => {
      xiang_ying_yi_bian_geng(lu_jing)
    })
  }, [xiang_ying_yi_bian_geng])
  return (
    <View style={yang_shi.container}>
      <View style={yang_shi.header}>
        <Text style={yang_shi.label} size={14}>{biao_qian}</Text>
        <View style={yang_shi.btns}>
          <TouchableOpacity onPress={chu_li_yi_chu_wen_jian}>
            <Text size={13} color={zhu_ti['c-button-font']}>{global.i18n.t('metadata_edit_modal_form_remove_pic')}</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={xiang_ying_zai_xian_pi_pei}>
            <Text size={13} color={zhu_ti['c-button-font']}>{global.i18n.t('metadata_edit_modal_form_match_pic')}</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={chu_li_xian_shi_xuan_ze_wen_jian}>
            <Text size={13} color={zhu_ti['c-button-font']}>{global.i18n.t('metadata_edit_modal_form_select_pic')}</Text>
          </TouchableOpacity>
        </View>
      </View>
      <View style={yang_shi.picContent}>
        <Image
          url={shu_zhi}
          cache={false}
          style={{ ...yang_shi.pic, borderColor: zhu_ti['c-border-background'] }}
        />
      </View>
      <FileSelect ref={wen_jian_xuan_ze_yin_yong} />
    </View>
  )
})

const yang_shi = createStyle({
  container: {
    // paddingLeft: 25,
    marginBottom: 15,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 30,
  },
  label: {
    marginBottom: 2,
  },
  btns: {
    flexDirection: 'row',
    gap: 15,
  },
  picContent: {
    // backgroundColor: 'rgba(0,0,0,0.2)',
    marginTop: 5,
    position: 'relative',
  },
  pic: {
    width: 180,
    height: 180,
    borderWidth: BorderWidths.normal,
    borderStyle: 'dashed',
  },
})

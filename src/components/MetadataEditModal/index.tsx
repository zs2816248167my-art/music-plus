import { useRef, useImperativeHandle, forwardRef, useState } from 'react'
import ConfirmAlert, { type ConfirmAlertType } from '@/components/common/ConfirmAlert'
import Text from '@/components/common/Text'
import { View } from 'react-native'
import { TEMP_FILE_PATH, createStyle, toast } from '@/utils/tools'
import {
  readMetadata,
  readPic,
  readLyric,
  writeMetadata,
  writePic,
  writeLyric,
} from '@/utils/localMediaMetadata'
import { useUnmounted } from '@/utils/hooks'
import MetadataForm, { defaultData, type Metadata, type MetadataFormType } from './MetadataForm'
import { log } from '@/utils/log'
import { formatPlayTime2 } from '@/utils'
import { unlink } from '@/utils/fs'

export type {
  Metadata,
}

export interface MetadataEditType {
  show: (filePath: string) => void
}
export interface MetadataEditProps {
  onUpdate: (info: Metadata) => void
}


export default forwardRef<MetadataEditType, MetadataEditProps>((shu_xing, yin_yong) => {
  const jing_gao_yin_yong = useRef<ConfirmAlertType>(null)
  const yuan_shu_ju_bian_liang_form_yin_yong = useRef<MetadataFormType>(null)
  const wen_jian_lu_jing_2 = useRef<string>('')
  const yuan_shu_ju = useRef<Metadata>({ ...defaultData })
  const [ke_jian, ji_he_ke_jian] = useState(false)
  const [bian_liang_processing, ji_he_bian_liang_processing] = useState(false)
  const shi_fou_yi_xie_zai = useUnmounted()

  const chu_li_xian_shi = (wen_jian_lu_jing: string) => {
    jing_gao_yin_yong.current?.setVisible(true)
    void Promise.all([
      readMetadata(wen_jian_lu_jing),
      readPic(wen_jian_lu_jing).catch(() => ''),
      readLyric(wen_jian_lu_jing, false).catch(() => ''),
    ]).then(async([nei_bu_yuan_shu_ju_2, tu_pian, ge_ci]) => {
      if (!nei_bu_yuan_shu_ju_2) return
      if (shi_fou_yi_xie_zai.current) return
      yuan_shu_ju.current = {
        name: nei_bu_yuan_shu_ju_2.name,
        singer: nei_bu_yuan_shu_ju_2.singer,
        albumName: nei_bu_yuan_shu_ju_2.albumName,
        pic: tu_pian,
        interval: formatPlayTime2(nei_bu_yuan_shu_ju_2.interval),
        lyric: ge_ci,
      }
      requestAnimationFrame(() => {
        yuan_shu_ju_bian_liang_form_yin_yong.current?.setForm(wen_jian_lu_jing, yuan_shu_ju.current)
      })
    })
  }
  useImperativeHandle(yin_yong, () => ({
    show(lu_jing) {
      wen_jian_lu_jing_2.current = lu_jing
      if (ke_jian) chu_li_xian_shi(lu_jing)
      else {
        ji_he_ke_jian(true)
        requestAnimationFrame(() => {
          chu_li_xian_shi(lu_jing)
        })
      }
    },
  }))

  const chu_li_geng_xin = async() => {
    if (!yuan_shu_ju_bian_liang_form_yin_yong.current) return
    let nei_bu_yuan_shu_ju = yuan_shu_ju_bian_liang_form_yin_yong.current.getForm()
    if (!nei_bu_yuan_shu_ju.name) {
      toast(global.i18n.t('metadata_edit_modal_tip'), 'long')
      return
    }
    ji_he_bian_liang_processing(true)
    let shi_fou_yi_geng_xin = false
    try {
      if (
        nei_bu_yuan_shu_ju.name != yuan_shu_ju.current.name ||
        nei_bu_yuan_shu_ju.singer != yuan_shu_ju.current.singer ||
        nei_bu_yuan_shu_ju.albumName != yuan_shu_ju.current.albumName
      ) {
        shi_fou_yi_geng_xin ||= true
        await writeMetadata(wen_jian_lu_jing_2.current, {
          name: nei_bu_yuan_shu_ju.name,
          singer: nei_bu_yuan_shu_ju.singer,
          albumName: nei_bu_yuan_shu_ju.albumName,
        })
      }
      if (nei_bu_yuan_shu_ju.pic != yuan_shu_ju.current.pic) {
        shi_fou_yi_geng_xin ||= true
        await writePic(wen_jian_lu_jing_2.current, nei_bu_yuan_shu_ju.pic)
        if (nei_bu_yuan_shu_ju.pic.startsWith(TEMP_FILE_PATH)) void unlink(nei_bu_yuan_shu_ju.pic)
      }
      if (nei_bu_yuan_shu_ju.lyric != yuan_shu_ju.current.lyric) {
        shi_fou_yi_geng_xin ||= true
        await writeLyric(wen_jian_lu_jing_2.current, nei_bu_yuan_shu_ju.lyric)
      }
    } catch (cuo_wu: any) {
      log.error(`save (${wen_jian_lu_jing_2.current}) metadata failed: \n${cuo_wu.message}`)
      toast(global.i18n.t('metadata_edit_modal_failed'), 'long')
      return
    } finally {
      ji_he_bian_liang_processing(false)
    }
    if (shi_fou_yi_geng_xin) toast(global.i18n.t('metadata_edit_modal_success'), 'long')
    jing_gao_yin_yong.current?.setVisible(false)
    shu_xing.onUpdate(nei_bu_yuan_shu_ju)
  }

  return (
    ke_jian
      ? <ConfirmAlert
          ref={jing_gao_yin_yong}
          onConfirm={chu_li_geng_xin}
          confirmText={bian_liang_processing ? global.i18n.t('metadata_edit_modal_processing') : global.i18n.t('metadata_edit_modal_confirm')}
          disabledConfirm={bian_liang_processing}
        >
          <View style={yang_shi.renameContent} onStartShouldSetResponder={() => true}>
            <Text style={yang_shi.title}>{global.i18n.t('metadata_edit_modal_title')}</Text>
            <MetadataForm ref={yuan_shu_ju_bian_liang_form_yin_yong} />
          </View>
        </ConfirmAlert>
      : null
  )
})


const yang_shi = createStyle({
  renameContent: {
    flexGrow: 1,
    flexShrink: 1,
    flexDirection: 'column',
  },
  title: {
    marginBottom: 20,
    textAlign: 'center',
  },
})



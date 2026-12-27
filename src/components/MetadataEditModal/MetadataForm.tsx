import { useImperativeHandle, forwardRef, useState, useCallback, useRef } from 'react'
import { View } from 'react-native'
import { TEMP_FILE_PATH, createStyle, toast } from '@/utils/tools'
import InputItem from './InputItem'
import { useI18n } from '@/lang'
import TextAreaItem from './TextAreaItem'
import PicItem from './PicItem'
import { useTheme } from '@/store/theme/hook'
import ParseName from './ParseName'
import { downloadFile, mkdir, stat } from '@/utils/fs'
import { useUnmounted } from '@/utils/hooks'
import { getLyricInfo, getPicUrl } from '@/core/music/local'
import settingState from '@/store/setting/state'
import { buildLyrics } from '@/utils/lrcTools'

export interface Metadata {
  name: string // 歌曲名
  singer: string // 艺术家名
  albumName: string // 歌曲专辑名称
  pic: string
  lyric: string
  interval: string
}
export const defaultData = {
  name: '',
  singer: '',
  albumName: '',
  pic: '',
  lyric: '',
  interval: '',
}

export interface MetadataFormType {
  setForm: (path: string, metadata: Metadata) => void
  getForm: () => Metadata
}

const bian_liang_matcheing_tu_pian = new Set<string>()
const bian_liang_matcheing_ge_ci = new Set<string>()
export default forwardRef<MetadataFormType, {}>((shu_xing, yin_yong) => {
  const fan_yi = useI18n()
  const [wen_jian_ming_cheng, ji_he_wen_jian_ming_cheng] = useState('')
  const wen_jian_lu_jing = useRef('')
  const [shu_ju_9, ji_he_shu_ju] = useState({ ...defaultData })
  const zhu_ti = useTheme()
  const shi_fou_yi_xie_zai = useUnmounted()

  useImperativeHandle(yin_yong, () => ({
    setForm(lu_jing_4, shu_ju_8) {
      wen_jian_lu_jing.current = lu_jing_4
      // setPath(path)
      void stat(lu_jing_4).then(xin_xi => {
        if (shi_fou_yi_xie_zai.current) return
        ji_he_wen_jian_ming_cheng(xin_xi.name)
      })
      ji_he_shu_ju(shu_ju_8)
    },
    getForm() {
      return {
        ...shu_ju_9,
        name: shu_ju_9.name.trim(),
        singer: shu_ju_9.singer.trim(),
        albumName: shu_ju_9.albumName.trim(),
      }
    },
  }))

  const chu_li_geng_xin_ming_cheng = useCallback((ming_cheng: string) => {
    if (ming_cheng.length > 150) ming_cheng = ming_cheng.substring(0, 150)
    ji_he_shu_ju(shu_ju_7 => {
      return { ...shu_ju_7, name: ming_cheng }
    })
  }, [])
  const chu_li_geng_xin_ge_shou = useCallback((ge_shou: string) => {
    if (ge_shou.length > 150) ge_shou = ge_shou.substring(0, 150)
    ji_he_shu_ju(shu_ju_6 => {
      return { ...shu_ju_6, singer: ge_shou }
    })
  }, [])
  const chu_li_geng_xin_zhuan_ji_ming_cheng = useCallback((zhuan_ji_ming_cheng: string) => {
    if (zhuan_ji_ming_cheng.length > 150) zhuan_ji_ming_cheng = zhuan_ji_ming_cheng.substring(0, 150)
    ji_he_shu_ju(shu_ju_5 => {
      return { ...shu_ju_5, albumName: zhuan_ji_ming_cheng }
    })
  }, [])
  const chu_li_zai_xian_pi_pei_tu_pian = useCallback(() => {
    let lu_jing_3 = wen_jian_lu_jing.current
    if (bian_liang_matcheing_tu_pian.has(lu_jing_3)) return
    bian_liang_matcheing_tu_pian.add(lu_jing_3)
    void getPicUrl({
      skipFilePic: true,
      musicInfo: {
        id: lu_jing_3,
        interval: shu_ju_9.interval,
        meta: {
          albumName: shu_ju_9.albumName,
          ext: '',
          filePath: lu_jing_3,
          songId: lu_jing_3,
        },
        name: shu_ju_9.name,
        singer: shu_ju_9.singer,
        source: 'local',
      },
      isRefresh: false,
    }).then(async(tu_pian) => {
      if (shi_fou_yi_xie_zai.current || lu_jing_3 != wen_jian_lu_jing.current) return
      let kuo_zhan_ming = tu_pian.split('?')[0]
      kuo_zhan_ming = kuo_zhan_ming.substring(kuo_zhan_ming.lastIndexOf('.') + 1)
      if (kuo_zhan_ming.length > 5) kuo_zhan_ming = 'jpeg'
      await mkdir(TEMP_FILE_PATH)
      const tu_pian_lu_jing = `${TEMP_FILE_PATH}/${Math.random().toString().substring(5)}.${kuo_zhan_ming}`
      return downloadFile(tu_pian, tu_pian_lu_jing, {
        connectionTimeout: 10000,
        readTimeout: 10000,
      }).promise.then((xiang_ying) => {
        if (shi_fou_yi_xie_zai.current || lu_jing_3 != wen_jian_lu_jing.current) return
        toast(fan_yi('metadata_edit_modal_form_match_pic_success'))
        ji_he_shu_ju(shu_ju_4 => {
          return { ...shu_ju_4, pic: tu_pian_lu_jing }
        })
      })
    }).catch((cuo_wu) => {
      console.log(cuo_wu)
      if (shi_fou_yi_xie_zai.current || lu_jing_3 != wen_jian_lu_jing.current) return
      toast(fan_yi('metadata_edit_modal_form_match_pic_failed'))
    }).finally(() => {
      bian_liang_matcheing_tu_pian.delete(lu_jing_3)
    })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shu_ju_9.albumName, shu_ju_9.name, shu_ju_9.singer, fan_yi])
  const chu_li_zai_xian_pi_pei_ge_ci = useCallback(() => {
    let lu_jing_2 = wen_jian_lu_jing.current
    if (bian_liang_matcheing_ge_ci.has(lu_jing_2)) return
    bian_liang_matcheing_ge_ci.add(lu_jing_2)
    void getLyricInfo({
      skipFileLyric: true,
      musicInfo: {
        id: lu_jing_2,
        interval: shu_ju_9.interval,
        meta: {
          albumName: shu_ju_9.albumName,
          ext: '',
          filePath: lu_jing_2,
          songId: lu_jing_2,
        },
        name: shu_ju_9.name,
        singer: shu_ju_9.singer,
        source: 'local',
      },
      isRefresh: false,
    }).then(async(ge_ci_shu_ju) => {
      if (shi_fou_yi_xie_zai.current || lu_jing_2 != wen_jian_lu_jing.current) return
      toast(fan_yi('metadata_edit_modal_form_match_lyric_success'))
      ji_he_shu_ju(shu_ju_3 => {
        return { ...shu_ju_3, lyric: buildLyrics(ge_ci_shu_ju, true, settingState.setting['player.isShowLyricTranslation'], settingState.setting['player.isShowLyricRoma']) }
      })
    }).catch(() => {
      if (shi_fou_yi_xie_zai.current || lu_jing_2 != wen_jian_lu_jing.current) return
      toast(fan_yi('metadata_edit_modal_form_match_lyric_failed'))
    }).finally(() => {
      bian_liang_matcheing_ge_ci.delete(lu_jing_2)
    })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shu_ju_9.albumName, shu_ju_9.name, shu_ju_9.singer, fan_yi])
  const chu_li_geng_xin_tu_pian = useCallback((lu_jing: string) => {
    ji_he_shu_ju(shu_ju_2 => {
      return { ...shu_ju_2, pic: lu_jing }
    })
  }, [])
  const chu_li_geng_xin_ge_ci = useCallback((ge_ci: string) => {
    ji_he_shu_ju(shu_ju => {
      return { ...shu_ju, lyric: ge_ci }
    })
  }, [])

  return (
    <View style={yang_shi.container}>
      <TextAreaItem
        value={wen_jian_ming_cheng}
        label={global.i18n.t('metadata_edit_modal_file_name')}
        numberOfLines={2}
        scrollEnabled
        style={{ ...yang_shi.pathText, color: zhu_ti['c-primary-font'] }}
      />

      <InputItem
        value={shu_ju_9.name}
        label={fan_yi('metadata_edit_modal_form_name')}
        onChanged={chu_li_geng_xin_ming_cheng}
        keyboardType="name-phone-pad" />
      <InputItem
        value={shu_ju_9.singer}
        label={fan_yi('metadata_edit_modal_form_singer')}
        onChanged={chu_li_geng_xin_ge_shou}
        keyboardType="name-phone-pad" />
      <ParseName
        fileName={wen_jian_ming_cheng}
        onNameChanged={chu_li_geng_xin_ming_cheng}
        onSingerChanged={chu_li_geng_xin_ge_shou}
      />
      <InputItem
        value={shu_ju_9.albumName}
        label={fan_yi('metadata_edit_modal_form_album_name')}
        onChanged={chu_li_geng_xin_zhuan_ji_ming_cheng}
        keyboardType="name-phone-pad" />

      <PicItem
        value={shu_ju_9.pic}
        label={fan_yi('metadata_edit_modal_form_pic')}
        onOnlineMatch={chu_li_zai_xian_pi_pei_tu_pian}
        onChanged={chu_li_geng_xin_tu_pian} />
      <TextAreaItem
        value={shu_ju_9.lyric}
        label={fan_yi('metadata_edit_modal_form_lyric')}
        onOnlineMatch={chu_li_zai_xian_pi_pei_ge_ci}
        onChanged={chu_li_geng_xin_ge_ci}
        numberOfLines={6}
        keyboardType="default" />
    </View>
  )
})

const yang_shi = createStyle({
  container: {
    flexGrow: 1,
    flexShrink: 1,
    flexDirection: 'column',
    width: 360,
    maxWidth: '100%',
  },
  pathText: {
    height: 60,
  },
})



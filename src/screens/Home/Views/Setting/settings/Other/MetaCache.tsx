import { memo, useState, useEffect } from 'react'
import { StyleSheet, View } from 'react-native'

// import { gzip, ungzip } from 'pako'

import SubTitle from '../../components/SubTitle'
import Button from '../../components/Button'
import { toast } from '@/utils/tools'
import { useI18n } from '@/lang'
import Text from '@/components/common/Text'
import { clearLyric, clearOtherSource, getMetaCache } from '@/utils/data'

export default memo(() => {
  const fan_yi = useI18n()
  const [qi_ta_lai_yuan_qing_li_zhong, ji_he_qi_ta_lai_yuan_qing_li_zhong] = useState(false)
  const [ge_ci_qing_li_zhong, ji_he_ge_ci_qing_li_zhong] = useState(false)
  const [huan_cun_xin_xi, ji_he_huan_cun_xin_xi] = useState<{
    otherSourceKeys: null | string[]
    // musicUrlKeys: null | string[]
    lyricKeys: null | string[]
  }>({ otherSourceKeys: null, lyricKeys: null })

  const chu_li_huo_qu_yuan_shu_ju_huan_cun = () => {
    void getMetaCache().then((xin_xi) => {
      ji_he_huan_cun_xin_xi(xin_xi)
    })
  }

  const chu_li_qing_li_qi_ta_lai_yuan_huan_cun = () => {
    if (!huan_cun_xin_xi.otherSourceKeys?.length) return
    ji_he_qi_ta_lai_yuan_qing_li_zhong(true)
    void clearOtherSource(huan_cun_xin_xi.otherSourceKeys).then(() => {
      toast(fan_yi('setting_other_cache_clear_success_tip'))
    }).finally(() => {
      chu_li_huo_qu_yuan_shu_ju_huan_cun()
      ji_he_qi_ta_lai_yuan_qing_li_zhong(false)
    })
  }

  const chu_li_qing_li_ge_ci_jian_ming_zu_huan_cun = () => {
    if (!huan_cun_xin_xi.lyricKeys?.length) return
    ji_he_ge_ci_qing_li_zhong(true)
    void clearLyric(huan_cun_xin_xi.lyricKeys).then(() => {
      toast(fan_yi('setting_other_cache_clear_success_tip'))
    }).finally(() => {
      chu_li_huo_qu_yuan_shu_ju_huan_cun()
      ji_he_ge_ci_qing_li_zhong(false)
    })
  }


  useEffect(() => {
    chu_li_huo_qu_yuan_shu_ju_huan_cun()
  }, [])

  return (
    <>
      <SubTitle title={fan_yi('setting__other_meta_cache')}>
        <View style={yang_shi.cacheSize}>
          <Text>{huan_cun_xin_xi.otherSourceKeys == null ? fan_yi('setting_other_cache_getting') : `${fan_yi('setting__other_other_source_label')}${huan_cun_xin_xi.otherSourceKeys.length}`}</Text>
          {/* <Text>{cacheInfo.musicUrlKeys == null ? t('setting_other_cache_getting') : `${t('setting__other_music_url_label')}${cacheInfo.musicUrlKeys.length}`}</Text> */}
          <Text>{huan_cun_xin_xi.lyricKeys == null ? fan_yi('setting_other_cache_getting') : `${fan_yi('setting__other_lyric_raw_label')}${huan_cun_xin_xi.lyricKeys.length}`}</Text>
        </View>
        <View style={yang_shi.clearBtn}>
          <Button disabled={qi_ta_lai_yuan_qing_li_zhong} onPress={chu_li_qing_li_qi_ta_lai_yuan_huan_cun}>{fan_yi('setting__other_other_source_clear_btn')}</Button>
          {/* <Button disabled={cleaning} onPress={handleCleanMusicUrlCache}>{t('setting__other_music_url_clear_btn')}</Button> */}
          <Button disabled={ge_ci_qing_li_zhong} onPress={chu_li_qing_li_ge_ci_jian_ming_zu_huan_cun}>{fan_yi('setting__other_lyric_raw_clear_btn')}</Button>
        </View>
      </SubTitle>
    </>
  )
})

const yang_shi = StyleSheet.create({
  cacheSize: {
    marginBottom: 5,
  },
  clearBtn: {
    gap: 5,
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
})

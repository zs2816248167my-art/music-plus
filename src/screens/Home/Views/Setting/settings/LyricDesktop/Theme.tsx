import { updateSetting } from '@/core/common'
import { setDesktopLyricColor } from '@/core/desktopLyric'
import { useI18n } from '@/lang'
import { memo } from 'react'
import { StyleSheet, View, TouchableOpacity } from 'react-native'

import SubTitle from '../../components/SubTitle'
import InputItem from '../../components/InputItem'
import { useSettingValue } from '@/store/setting/hook'
import { toast } from '@/utils/tools'
import { normalizeLyricColor } from '@/utils/lyricAppearance'

const zhu_ti_zu = [
  ['#08e664', 'rgba(0,0,0,0.6)'],
  ['#fffa12', 'rgba(0,0,0,0.6)'],
  ['#019ce4', 'rgba(0,0,0,0.6)'],
  ['#ff1222', 'rgba(0,0,0,0.6)'],
  ['#ef6976', 'rgba(0,0,0,0.6)'],
  ['#c851d4', 'rgba(0,0,0,0.6)'],
  ['#ffa600', 'rgba(0,0,0,0.6)'],
  ['#000000', '#ffffff'],
  ['#ffffff', 'rgba(0,0,0,0.6)'],
] as const
type Theme = typeof zhu_ti_zu[number]

const ThemeItem = ({ color: yan_se_3, change: bian_geng }: {
  color: Theme
  change: (color: Theme) => void
}) => {
  return (
    <TouchableOpacity style={yang_shi.item} activeOpacity={0.5} onPress={() => { bian_geng(yan_se_3) }}>
      <View style={yang_shi.colorContent}>
        <View style={{ ...yang_shi.image, backgroundColor: yan_se_3[0] }}></View>
      </View>
    </TouchableOpacity>
  )
}

export default memo(() => {
  const fan_yi = useI18n()
  const bian_liang_unplay_yan_se = useSettingValue('desktopLyric.style.lyricUnplayColor')

  const ji_he_zhu_ti_zhuo_mian_ge_ci = (yan_se_2: Theme) => {
    // const shadowColor = 'rgba(0,0,0,0.6)'
    void setDesktopLyricColor(null, yan_se_2[0], yan_se_2[1]).then(() => {
      updateSetting({ 'desktopLyric.style.lyricPlayedColor': yan_se_2[0], 'desktopLyric.style.lyricShadowColor': yan_se_2[1] })
    })
  }

  return (
    <><SubTitle title={fan_yi('setting_lyric_desktop_theme')}>
      <View style={yang_shi.list}>
        {
          zhu_ti_zu.map((xiang, suo_yin) => <ThemeItem key={suo_yin.toString()} color={xiang} change={ji_he_zhu_ti_zhuo_mian_ge_ci} />)
        }
      </View>
    </SubTitle>
    <InputItem label="未播放歌词颜色" accessibilityLabel="未播放歌词颜色" value={bian_liang_unplay_yan_se} placeholder="#FFFFFF" maxLength={30}
      onChanged={(shu_ru, chong_zhi) => {
        const yan_se = normalizeLyricColor(shu_ru)
        if (!yan_se) { toast('请输入有效颜色，例如 #FFFFFF'); chong_zhi(bian_liang_unplay_yan_se); return }
        void setDesktopLyricColor(yan_se, null, null).then(() => {
          updateSetting({ 'desktopLyric.style.lyricUnplayColor': yan_se })
          chong_zhi(yan_se)
        }).catch(() => { toast('颜色应用失败，请重试'); chong_zhi(bian_liang_unplay_yan_se) })
      }} /></>
  )
})

const yang_shi = StyleSheet.create({
  list: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  item: {
    marginRight: 15,
    marginTop: 5,
    alignItems: 'center',
    width: 26,
    // backgroundColor: 'rgba(0,0,0,0.2)',
  },
  colorContent: {
    width: 26,
    height: 26,
    borderRadius: 4,
    // borderWidth: 1.6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: {
    width: 20,
    height: 20,
    borderRadius: 4,
    elevation: 1,
  },
})

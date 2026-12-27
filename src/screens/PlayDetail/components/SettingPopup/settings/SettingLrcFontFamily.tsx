import { StyleSheet, TouchableOpacity, View } from 'react-native'
import Text from '@/components/common/Text'
import { useSettingValue } from '@/store/setting/hook'
import { updateSetting } from '@/core/common'
import { LYRIC_FONTS, normalizeLyricFont } from '@/utils/lyricAppearance'

export default () => {
  const xuan_zhong = normalizeLyricFont(useSettingValue('player.lyricFontFamily'))
  return <View style={yang_shi.container}>
    <Text>歌词字体</Text>
    <Text size={12} color="#99999F" style={yang_shi.hint}>点击即生效，两种布局通用，离线可用</Text>
    <View style={yang_shi.list}>
      {LYRIC_FONTS.map(zi_ti => <TouchableOpacity key={zi_ti.id} accessibilityRole="radio"
        accessibilityLabel={`歌词字体：${zi_ti.name}`} accessibilityState={{ selected: xuan_zhong == zi_ti.id }}
        onPress={() => { updateSetting({ 'player.lyricFontFamily': zi_ti.id }) }}
        style={[yang_shi.option, xuan_zhong == zi_ti.id && yang_shi.selected]}>
        <View style={yang_shi.label}><Text size={14}>{zi_ti.name}</Text>
          <Text size={12} color={xuan_zhong == zi_ti.id ? '#A8F6FF' : '#99999F'}>{xuan_zhong == zi_ti.id ? '已选择' : zi_ti.detail}</Text></View>
        <Text appearance="fixed" size={23} style={{ fontFamily: zi_ti.family, marginTop: 7 }}>星光与音乐相遇 Aa</Text>
      </TouchableOpacity>)}
    </View>
  </View>
}

const yang_shi = StyleSheet.create({
  container: { paddingHorizontal: 15, paddingTop: 5, paddingBottom: 20, alignSelf: 'stretch' },
  hint: { marginTop: 6, marginBottom: 12 },
  list: { gap: 9 },
  option: { paddingHorizontal: 14, paddingVertical: 12, borderRadius: 12, borderWidth: 1, borderColor: '#404047', backgroundColor: '#242429' },
  selected: { borderColor: '#A8F6FF', backgroundColor: '#283338' },
  label: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' },
})

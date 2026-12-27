import { useState } from 'react'
import { StyleSheet, TouchableOpacity, View } from 'react-native'
import Text from '@/components/common/Text'
import Input from '@/components/common/Input'
import CheckBox from '@/components/common/CheckBox'
import { cancelTimeoutExit, startTimeoutExit, stopTimeoutExit, useTimeoutExitTimeInfo } from '@/core/player/timeoutExit'
import { updateSetting } from '@/core/common'
import { useSettingValue } from '@/store/setting/hook'
import { formatPlayTime2 } from '@/utils/common'
import { toast } from '@/utils/tools'

export default () => {
  const yi_bao_cun = useSettingValue('player.timeoutExit')
  const wan_cheng_ge_qu = useSettingValue('player.timeoutExitPlayed')
  const [fen_zhong_zu, ji_he_fen_zhong_zu] = useState(yi_bao_cun || '30')
  const xin_xi = useTimeoutExitTimeInfo()
  const ji_huo = xin_xi.time >= 0 || xin_xi.isPlayedStop
  const qi_shi = () => {
    const shu_zhi_3 = Number(fen_zhong_zu.trim())
    if (!/^\d+$/.test(fen_zhong_zu.trim()) || shu_zhi_3 < 1 || shu_zhi_3 > 1440) { toast('请输入 1～1440 分钟'); return }
    cancelTimeoutExit()
    startTimeoutExit(shu_zhi_3 * 60)
    updateSetting({ 'player.timeoutExit': String(shu_zhi_3) })
  }
  const qu_xiao = () => { stopTimeoutExit(); cancelTimeoutExit() }
  return <View style={yang_shi.content}>
    <Text size={24} style={yang_shi.title}>睡眠定时</Text>
    <Text size={14} color="#9A9A9F" style={yang_shi.status}>{xin_xi.isPlayedStop ? '当前歌曲结束后停止' : xin_xi.time >= 0 ? `剩余 ${formatPlayTime2(xin_xi.time)}` : '选择时长，到时停止播放'}</Text>
    <View style={yang_shi.presets}>{[15, 30, 45, 60, 90].map(shu_zhi_2 => <TouchableOpacity key={shu_zhi_2} accessibilityRole="radio"
      accessibilityLabel={`${shu_zhi_2} 分钟`} accessibilityState={{ checked: fen_zhong_zu == String(shu_zhi_2) }}
      onPress={() => { ji_he_fen_zhong_zu(String(shu_zhi_2)) }} style={[yang_shi.preset, fen_zhong_zu == String(shu_zhi_2) && yang_shi.selected]}>
      <Text size={15}>{shu_zhi_2} 分钟</Text>
    </TouchableOpacity>)}</View>
    <View style={yang_shi.inputRow}><Text size={16}>自定义</Text><Input accessibilityLabel="睡眠定时分钟数" value={fen_zhong_zu}
      onChangeText={ji_he_fen_zhong_zu} keyboardType="number-pad" maxLength={4} style={yang_shi.input} /><Text size={15} color="#9A9A9F">分钟</Text></View>
    <CheckBox check={wan_cheng_ge_qu} label="到时播完当前歌曲再停止" onChange={shu_zhi => { updateSetting({ 'player.timeoutExitPlayed': shu_zhi }) }} />
    <TouchableOpacity accessibilityRole="button" onPress={qi_shi} style={yang_shi.start}><Text color="#FFFFFF" size={16}>{ji_huo ? '更新定时' : '开始计时'}</Text></TouchableOpacity>
    {ji_huo ? <TouchableOpacity accessibilityRole="button" onPress={qu_xiao} style={yang_shi.cancel}><Text color="#B8B8BE" size={16}>取消定时</Text></TouchableOpacity> : null}
  </View>
}
const yang_shi = StyleSheet.create({
  content: { padding: 24 },
  title: { fontWeight: '600' },
  status: { marginTop: 12, marginBottom: 24 },
  presets: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 24 },
  preset: { minHeight: 44, paddingHorizontal: 16, borderWidth: 1, borderColor: '#424247', borderRadius: 22, justifyContent: 'center' },
  selected: { backgroundColor: '#513235', borderColor: '#FF5B64' },
  inputRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 24, gap: 12 },
  input: { backgroundColor: '#2B2B30', borderRadius: 8, minWidth: 90, textAlign: 'center', height: 44 },
  start: { backgroundColor: '#EA3C48', minHeight: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', marginTop: 30 },
  cancel: { minHeight: 48, alignItems: 'center', justifyContent: 'center', marginTop: 8 },
})

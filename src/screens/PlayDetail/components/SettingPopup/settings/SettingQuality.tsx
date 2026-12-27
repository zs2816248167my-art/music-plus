import { useState } from 'react'
import { ActivityIndicator, TouchableOpacity, View } from 'react-native'
import Text from '@/components/common/Text'
import { Icon } from '@/components/common/Icon'
import { usePlayMusicInfo } from '@/store/player/hook'
import { useSettingValue } from '@/store/setting/hook'
import { switchCurrentQuality } from '@/core/player/quality'

const yin_zhi_zu = [{ id: '128k', label: '标准', detail: '128 kbps' }, { id: '320k', label: '高品质', detail: '320 kbps' },
  { id: 'flac', label: '无损', detail: 'FLAC' }, { id: 'flac24bit', label: '高解析无损', detail: '24-bit FLAC' }] as const
export default () => {
  const dang_qian = usePlayMusicInfo().musicInfo
  const yin_yue = dang_qian && ('progress' in dang_qian ? dang_qian.metadata.musicInfo : dang_qian)
  const xuan_zhong = useSettingValue('player.playQuality')
  const [jia_zai_zhong, ji_he_jia_zai_zhong] = useState(false)
  const [cuo_wu_2, ji_he_cuo_wu] = useState('')
  const ben_di = yin_yue?.source == 'local'
  const bian_liang_supported = yin_yue && yin_yue.source != 'local' ? yin_yue.meta.qualitys.map(tiao_mu_3 => tiao_mu_3.type) : []
  const xuan_xiang = yin_zhi_zu.filter(tiao_mu_2 => !yin_yue || bian_liang_supported.includes(tiao_mu_2.id) || (!bian_liang_supported.length && tiao_mu_2.id == '128k'))
  const xuan_ze = async(yin_zhi: LX.Quality) => {
    ji_he_jia_zai_zhong(true); ji_he_cuo_wu('')
    try { await switchCurrentQuality(yin_zhi) } catch (cuo_wu) { ji_he_cuo_wu(cuo_wu instanceof Error ? cuo_wu.message : '音质切换失败，请重试') } finally { ji_he_jia_zai_zhong(false) }
  }
  return <View style={{ padding: 16 }}>
    <Text size={14} color="#96969D" style={{ marginBottom: 20 }}>{ben_di ? '本地音乐保持原文件音质' : '切换音质后从当前进度继续，实际可用音质由音源提供。'}</Text>
    {!ben_di ? xuan_xiang.map(tiao_mu => <TouchableOpacity key={tiao_mu.id} accessibilityRole="radio" accessibilityLabel={`${tiao_mu.label} ${tiao_mu.detail}`}
      accessibilityState={{ checked: xuan_zhong == tiao_mu.id, disabled: jia_zai_zhong }} disabled={jia_zai_zhong} onPress={() => { void xuan_ze(tiao_mu.id) }}
      style={{ minHeight: 64, flexDirection: 'row', alignItems: 'center', borderBottomWidth: 0.5, borderBottomColor: '#36363B' }}>
      <Text size={17} style={{ flex: 1 }}>{tiao_mu.label}</Text><Text size={13} color="#94949B">{tiao_mu.detail}</Text>
      <Icon name={xuan_zhong == tiao_mu.id ? 'checkbox-marked' : 'checkbox-blank-outline'} size={20} color={xuan_zhong == tiao_mu.id ? '#FF5963' : '#74747B'} style={{ marginLeft: 16 }} />
    </TouchableOpacity>) : null}
    {jia_zai_zhong ? <ActivityIndicator color="#FF5963" style={{ marginTop: 24 }} /> : null}
    {cuo_wu_2 ? <Text accessibilityRole="alert" size={14} color="#FF8C94" style={{ marginTop: 20 }}>{cuo_wu_2}</Text> : null}
  </View>
}

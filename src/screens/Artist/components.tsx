import { useState } from 'react'
import { ActivityIndicator, TouchableOpacity, View } from 'react-native'
import Text from '@/components/common/Text'
import Image from '@/components/common/Image'
import { Icon } from '@/components/common/Icon'
import { useTheme } from '@/store/theme/hook'
import { usePlayerMusicInfo } from '@/store/player/hook'
import { LIST_IDS } from '@/config/constant'
import { setTempList } from '@/core/list'
import { playList } from '@/core/player/player'
import { toast } from '@/utils/tools'

export const playSongs = async(lie_biao_3: LX.Music.MusicInfoOnline[], suo_yin_2 = 0) => {
  const xuan_zhong = lie_biao_3[suo_yin_2]
  if (!xuan_zhong) return
  try {
    await setTempList(`artist__${xuan_zhong.source}_${xuan_zhong.id}_${lie_biao_3.length}`, [...lie_biao_3])
    await playList(LIST_IDS.TEMP, suo_yin_2)
  } catch { toast('播放失败，请稍后重试') }
}
export const PlayAll = ({ list: lie_biao_2, label: biao_qian = '播放热门歌曲', disabled: yi_jin_yong = false, action: dong_zuo, subtitle: fu_biao_ti }: { list: LX.Music.MusicInfoOnline[], label?: string, disabled?: boolean, action?: React.ReactElement, subtitle?: string }) => {
  const [deng_dai_zhong, ji_he_deng_dai_zhong] = useState(false)
  const zhu_ti_3 = useTheme()
  return <View style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: 20, paddingRight: 16 }}><TouchableOpacity accessibilityRole="button" accessibilityLabel={biao_qian} disabled={!lie_biao_2.length || deng_dai_zhong || yi_jin_yong}
    onPress={() => { ji_he_deng_dai_zhong(true); void playSongs(lie_biao_2).finally(() => { ji_he_deng_dai_zhong(false) }) }}
    style={{ flex: 1, flexDirection: 'row', alignItems: 'center', minHeight: 84, opacity: lie_biao_2.length && !yi_jin_yong ? 1 : 0.45 }}>
    <View style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: '#F13D45', alignItems: 'center', justifyContent: 'center', marginRight: 14 }}><Icon name="play" size={20} color="#FFFFFF" /></View>
    <View style={{ flex: 1 }}><Text size={16} style={{ fontWeight: '600' }}>{deng_dai_zhong ? '正在播放…' : biao_qian}</Text><Text size={12} color={zhu_ti_3['c-font-label']} style={{ marginTop: 5 }}>{fu_biao_ti ?? `${lie_biao_2.length} 首歌曲`}</Text></View>
  </TouchableOpacity>{dong_zuo}</View>
}
export const SongRow = ({ item: tiao_mu, index: suo_yin, list: lie_biao }: { item: LX.Music.MusicInfoOnline, index: number, list: LX.Music.MusicInfoOnline[] }) => {
  const zhu_ti_2 = useTheme()
  const bo_fang_zhong = usePlayerMusicInfo()
  return <TouchableOpacity accessibilityRole="button" accessibilityLabel={`播放 ${tiao_mu.name}，${tiao_mu.singer}`} onPress={() => { void playSongs(lie_biao, suo_yin) }}
    style={{ flexDirection: 'row', alignItems: 'center', minHeight: 78, paddingHorizontal: 20, paddingVertical: 8 }}>
    <Text size={13} color={bo_fang_zhong.id == tiao_mu.id ? '#F13D45' : zhu_ti_2['c-font-label']} style={{ width: 25 }}>{suo_yin + 1}</Text>
    <Image url={tiao_mu.meta.picUrl} style={{ width: 52, height: 52, borderRadius: 7, marginRight: 13 }} />
    <View style={{ flex: 1 }}><Text size={15} numberOfLines={1} color={bo_fang_zhong.id == tiao_mu.id ? '#F13D45' : zhu_ti_2['c-font']}>{tiao_mu.name}</Text>
      <Text size={12} numberOfLines={1} color={zhu_ti_2['c-font-label']} style={{ marginTop: 6 }}>{tiao_mu.singer}{tiao_mu.meta.albumName ? ` · ${tiao_mu.meta.albumName}` : ''}</Text></View>
    <Text size={11} color={zhu_ti_2['c-font-label']} style={{ marginLeft: 12 }}>{tiao_mu.interval}</Text>
  </TouchableOpacity>
}
export const LoadState = ({ loading: jia_zai_zhong, error: cuo_wu, empty: kong, retry: chong_shi }: { loading: boolean, error: string, empty: boolean, retry: () => void }) => {
  const zhu_ti = useTheme()
  return <View style={{ alignItems: 'center', paddingHorizontal: 24, paddingVertical: 20 }}>
    {jia_zai_zhong ? <ActivityIndicator color={zhu_ti['c-font-label']} /> : cuo_wu ? <TouchableOpacity accessibilityRole="button" onPress={chong_shi} style={{ minHeight: 48, justifyContent: 'center' }}><Text size={13} style={{ textAlign: 'center' }}>{cuo_wu} · 点击重试</Text></TouchableOpacity>
      : kong ? <Text size={13} color={zhu_ti['c-font-label']}>暂无公开作品</Text> : null}
  </View>
}

import { useCallback } from 'react'
import { FlatList, Linking, RefreshControl, TouchableOpacity, View } from 'react-native'
import PageContent from '@/components/PageContent'
import Text from '@/components/common/Text'
import Image from '@/components/common/Image'
import StatusBar from '@/components/common/StatusBar'
import { Icon } from '@/components/common/Icon'
import PlayerBar from '@/components/player/PlayerBar'
import { useTheme } from '@/store/theme/hook'
import { useStatusbarHeight } from '@/store/common/hook'
import { getDesignTokens } from '@/theme/design'
import { albumUrl, getAlbumSongs, type ArtistAlbum, type MusicPage } from '@/core/music/artist'
import { pop } from '@/navigation'
import { toast } from '@/utils/tools'
import usePagedContent from './usePagedContent'
import { LoadState, PlayAll, SongRow } from './components'

export default ({ componentId: zu_jian_biao_shi, album: zhuan_ji }: { componentId: string, album: ArtistAlbum }) => {
  const zhu_ti = useTheme()
  const yan_se_zu = getDesignTokens(zhu_ti)
  const bian_liang_inset = useStatusbarHeight()
  const la_qu_ge_qu_lie_biao = useCallback(async(pian_yi: number) => getAlbumSongs(zhuan_ji, pian_yi), [zhuan_ji])
  const yin_yue = usePagedContent<LX.Music.MusicInfoOnline, MusicPage>(la_qu_ge_qu_lie_biao)
  return <PageContent><StatusBar />
    <View style={{ flex: 1, paddingTop: bian_liang_inset, backgroundColor: yan_se_zu.background }}>
      <View style={{ flexDirection: 'row', minHeight: 48, alignItems: 'center', paddingHorizontal: 8 }}>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="返回歌手主页" onPress={() => { void pop(zu_jian_biao_shi) }} style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}><Icon name="chevron-left" size={25} /></TouchableOpacity>
        <Text size={15} style={{ flex: 1, textAlign: 'center', marginRight: 48 }}>专辑</Text>
      </View>
      <FlatList data={yin_yue.list} keyExtractor={tiao_mu_2 => tiao_mu_2.id} renderItem={({ item: tiao_mu, index: suo_yin }) => <SongRow item={tiao_mu} index={suo_yin} list={yin_yue.list} />}
        ListHeaderComponent={<>
          <View style={{ paddingHorizontal: 24, paddingTop: 20, alignItems: 'center' }}>
            <Image url={zhuan_ji.cover} style={{ width: '68%', maxWidth: 280, aspectRatio: 1, borderRadius: 12 }} />
            <Text size={25} style={{ fontWeight: '600', marginTop: 25, textAlign: 'center' }}>{zhuan_ji.name}</Text>
            <Text size={12} color={yan_se_zu.muted} style={{ marginTop: 10 }}>{[zhuan_ji.published, `${zhuan_ji.source == 'wy' ? '网易云音乐' : 'QQ音乐'} · 专辑`].filter(Boolean).join(' · ')}</Text>
            <TouchableOpacity accessibilityRole="link" onPress={() => { void Linking.openURL(albumUrl(zhuan_ji)).catch(() => { toast('暂时无法打开官方专辑页') }) }} style={{ minHeight: 48, justifyContent: 'center' }}><Text size={12} color={yan_se_zu.muted}>查看官方专辑 ↗</Text></TouchableOpacity>
          </View>
          <PlayAll list={yin_yue.list} label="播放专辑" />
        </>}
        refreshControl={<RefreshControl refreshing={yin_yue.refreshing} onRefresh={yin_yue.refresh} colors={[yan_se_zu.text]} tintColor={yan_se_zu.text} />}
        onEndReachedThreshold={0.3} onEndReached={yin_yue.loadMore}
        ListFooterComponent={<LoadState loading={yin_yue.loading} error={yin_yue.error} empty={!yin_yue.list.length} retry={yin_yue.retry} />} />
      <PlayerBar componentId={zu_jian_biao_shi} />
    </View>
  </PageContent>
}

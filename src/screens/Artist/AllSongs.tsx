import { useCallback } from 'react'
import { FlatList, RefreshControl, TouchableOpacity, View } from 'react-native'
import PageContent from '@/components/PageContent'
import Text from '@/components/common/Text'
import Image from '@/components/common/Image'
import StatusBar from '@/components/common/StatusBar'
import { Icon } from '@/components/common/Icon'
import PlayerBar from '@/components/player/PlayerBar'
import { useTheme } from '@/store/theme/hook'
import { useStatusbarHeight } from '@/store/common/hook'
import { getDesignTokens } from '@/theme/design'
import { getArtistAllSongs, type Artist, type MusicPage } from '@/core/music/artist'
import { pop } from '@/navigation'
import usePagedContent from './usePagedContent'
import { LoadState, PlayAll, SongRow } from './components'

export default ({ componentId: zu_jian_biao_shi, artist: ge_shou }: { componentId: string, artist: Artist }) => {
  const yan_se_zu = getDesignTokens(useTheme())
  const bian_liang_inset = useStatusbarHeight()
  const la_qu_ge_qu_lie_biao = useCallback(async(pian_yi: number) => getArtistAllSongs(ge_shou, pian_yi), [ge_shou])
  // Load the full catalog in pages, rendering the first page immediately while the rest arrives.
  const yin_yue = usePagedContent<LX.Music.MusicInfoOnline, MusicPage>(la_qu_ge_qu_lie_biao, true)
  const wan_cheng = !yin_yue.loading && !yin_yue.more && !yin_yue.error
  const jin_du = wan_cheng ? `共 ${yin_yue.list.length} 首歌曲` : `已加载 ${yin_yue.list.length} 首${yin_yue.firstPage?.total != null ? ` / 共 ${yin_yue.firstPage.total} 首` : ''}`
  return <PageContent><StatusBar />
    <View style={{ flex: 1, paddingTop: bian_liang_inset, backgroundColor: yan_se_zu.background }}>
      <View style={{ flexDirection: 'row', minHeight: 48, alignItems: 'center', paddingHorizontal: 8 }}>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="返回歌手主页" onPress={() => { void pop(zu_jian_biao_shi) }} style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}><Icon name="chevron-left" size={25} /></TouchableOpacity>
        <Text size={16} style={{ flex: 1, textAlign: 'center', marginRight: 48 }}>全部歌曲</Text>
      </View>
      <FlatList data={yin_yue.list} keyExtractor={tiao_mu_2 => tiao_mu_2.id} renderItem={({ item: tiao_mu, index: suo_yin }) => <SongRow item={tiao_mu} index={suo_yin} list={yin_yue.list} />}
        ListHeaderComponent={<>
          <View style={{ paddingHorizontal: 24, paddingVertical: 22, flexDirection: 'row', alignItems: 'center' }}>
            <Image url={ge_shou.avatar} style={{ width: 76, height: 76, borderRadius: 38, marginRight: 18 }} />
            <View style={{ flex: 1 }}><Text size={24} style={{ fontWeight: '600' }}>{ge_shou.name}</Text><Text size={12} color={yan_se_zu.muted} style={{ marginTop: 10 }}>{ge_shou.source == 'wy' ? '网易云音乐' : 'QQ音乐'} · 全部作品</Text></View>
          </View>
          <PlayAll list={yin_yue.list} label="播放全部歌曲" disabled={!wan_cheng} subtitle={jin_du} />
          {yin_yue.loading ? <Text size={12} color={yan_se_zu.muted} style={{ paddingHorizontal: 24, paddingBottom: 16 }}>正在加载完整目录，已加载的歌曲可直接播放…</Text> : null}
          {yin_yue.error && yin_yue.list.length ? <View style={{ paddingHorizontal: 24 }}><LoadState loading={false} error={yin_yue.error} empty={false} retry={yin_yue.retry} /></View> : null}
        </>}
        refreshControl={<RefreshControl refreshing={yin_yue.refreshing} onRefresh={yin_yue.refresh} colors={[yan_se_zu.text]} tintColor={yan_se_zu.text} />}
        onEndReachedThreshold={0.3} onEndReached={yin_yue.loadMore}
        ListFooterComponent={<LoadState loading={yin_yue.loading} error={yin_yue.error} empty={!yin_yue.list.length} retry={yin_yue.retry} />} />
      <PlayerBar componentId={zu_jian_biao_shi} />
    </View>
  </PageContent>
}

import { useCallback, useEffect, useRef, useState } from 'react'
import { Animated, FlatList, Image as NativeImage, Linking, RefreshControl, ScrollView, StyleSheet, TouchableOpacity, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native'
import PageContent from '@/components/PageContent'
import Text from '@/components/common/Text'
import Image from '@/components/common/Image'
import StatusBar from '@/components/common/StatusBar'
import { Icon } from '@/components/common/Icon'
import PlayerBar from '@/components/player/PlayerBar'
import SceneTransition from '@/components/common/SceneTransition'
import InlineOptions, { OFFICIAL_PLATFORMS } from '@/components/common/InlineOptions'
import { useTheme } from '@/store/theme/hook'
import { useStatusbarHeight } from '@/store/common/hook'
import { artistUrl, getArtistAlbums, getArtistBiography, getArtistIdentity, getArtistProfile, getArtistSongs, type AlbumPage, type Artist, type ArtistAlbum, type ArtistBiography, type ArtistProfile, type ArtistSource, type MusicPage } from '@/core/music/artist'
import { loadArtistSources, saveArtistSource, type ArtistSources } from '@/core/music/artistSources'
import { navigations, pop } from '@/navigation'
import { toast } from '@/utils/tools'
import { getDesignTokens } from '@/theme/design'
import usePagedContent from './usePagedContent'
import { LoadState, PlayAll, SongRow } from './components'

type Tab = 'music' | 'albums' | 'about'
interface ArtistMusicPage extends MusicPage { profile?: ArtistProfile }
export default ({ componentId: zu_jian_biao_shi_3, artist: ge_shou_4 }: { componentId: string, artist: Artist }) => {
  const [lai_yuan_zu, ji_he_lai_yuan_zu] = useState<ArtistSources>()
  const [bian_liang_choice, ji_he_bian_liang_choice] = useState<ArtistSource | 'auto'>('auto')
  const [chong_zai_2, ji_he_chong_zai_2] = useState(0)
  const [yi_shi_bai, ji_he_yi_shi_bai] = useState(false)
  useEffect(() => {
    let ji_huo_3 = true
    ji_he_lai_yuan_zu(undefined); ji_he_yi_shi_bai(false)
    void loadArtistSources(ge_shou_4).then(jie_guo_2 => {
      if (!ji_huo_3) return
      ji_he_lai_yuan_zu(jie_guo_2)
      ji_he_bian_liang_choice(jie_guo_2.preferred ?? 'auto')
    }).catch(() => { if (ji_huo_3) ji_he_yi_shi_bai(true) })
    return () => { ji_huo_3 = false }
  }, [ge_shou_4, chong_zai_2])
  if (!lai_yuan_zu) {
    return <PageContent><StatusBar /><View style={{ flex: 1, paddingTop: 48 }}>
    <TouchableOpacity accessibilityRole="button" accessibilityLabel="返回歌曲页面" onPress={() => { void pop(zu_jian_biao_shi_3) }} style={{ minWidth: 48, minHeight: 48, alignSelf: 'flex-start', padding: 12 }}><Icon name="chevron-left" size={25} /></TouchableOpacity>
    <Text size={20} style={{ margin: 24 }}>{ge_shou_4.name}</Text>
    <LoadState loading={!yi_shi_bai} error={yi_shi_bai ? '歌手资料暂时无法加载' : ''} empty={false} retry={() => { ji_he_chong_zai_2(shu_zhi_4 => shu_zhi_4 + 1) }} />
    {!yi_shi_bai ? <Text size={13} style={{ marginHorizontal: 24 }}>正在比较两平台作品…</Text> : null}
    </View></PageContent>
  }
  const xuan_zhong = lai_yuan_zu.options.find(xuan_xiang_2 => xuan_xiang_2.artist.source == (bian_liang_choice == 'auto' ? lai_yuan_zu.recommended : bian_liang_choice)) ?? lai_yuan_zu.options[0]
  const bian_geng_lai_yuan = (xia_yi_2: ArtistSource | 'auto') => {
    if (xia_yi_2 != 'auto' && !lai_yuan_zu.options.some(xuan_xiang => xuan_xiang.artist.source == xia_yi_2)) { toast(`未在${xia_yi_2 == 'tx' ? 'QQ音乐' : '网易云音乐'}找到同名或别名匹配的歌手，可稍后重试`); return }
    ji_he_bian_liang_choice(xia_yi_2)
    void saveArtistSource(lai_yuan_zu.options, xia_yi_2 == 'auto' ? undefined : xia_yi_2).catch(() => { toast('本次已切换，但偏好保存失败') })
  }
  const bian_liang_selector_2 = <View style={{ marginTop: 8 }}>
    <InlineOptions value={bian_liang_choice} options={[{ value: 'auto', label: '自动选择' }, ...OFFICIAL_PLATFORMS]} onChange={bian_geng_lai_yuan} />
    <Text size={11} style={{ marginTop: 6 }}>{bian_liang_choice == 'auto' ? '系统根据可获取的热门作品优选' : '已记住这位歌手的平台选择'}</Text>
    {lai_yuan_zu.options.length < 2 ? <TouchableOpacity accessibilityRole="button" onPress={() => { ji_he_chong_zai_2(shu_zhi_3 => shu_zhi_3 + 1) }} style={{ minHeight: 44, justifyContent: 'center' }}><Text size={12}>另一平台暂未匹配，点击重新查找</Text></TouchableOpacity> : null}
  </View>
  // Remount the complete content on source changes: no stale portrait, songs,
  // albums, biography or pagination can leak across platform identities.
  return <ArtistContent key={`${xuan_zhong.artist.source}_${xuan_zhong.artist.id}`} componentId={zu_jian_biao_shi_3} artist={xuan_zhong.artist} initialProfile={xuan_zhong.profile} selector={bian_liang_selector_2} />
}

const ArtistContent = ({ componentId: zu_jian_biao_shi_2, artist: ge_shou_3, initialProfile: bian_liang_initial_hua_xiang, selector: bian_liang_selector }: { componentId: string, artist: Artist, initialProfile?: ArtistProfile, selector: React.ReactElement }) => {
  const zhu_ti_3 = useTheme()
  const yan_se_zu_2 = getDesignTokens(zhu_ti_3)
  const bian_liang_inset = useStatusbarHeight()
  const [biao_qian_ye, ji_he_biao_qian_ye] = useState<Tab>('music')
  const [bian_liang_identity, ji_he_bian_liang_identity] = useState(ge_shou_3)
  useEffect(() => {
    let ji_huo_2 = true
    void getArtistIdentity(ge_shou_3).then(shu_zhi_2 => { if (ji_huo_2) ji_he_bian_liang_identity(shu_zhi_2) }).catch(() => {})
    return () => { ji_huo_2 = false }
  }, [ge_shou_3])
  const tou_bu_tou_ming_du = useRef(new Animated.Value(0)).current
  const bian_liang_collapsed = useRef(false)
  const xiang_ying_gun_dong_3 = useCallback((shi_jian: NativeSyntheticEvent<NativeScrollEvent>) => {
    const xia_yi = shi_jian.nativeEvent.contentOffset.y > 260
    if (bian_liang_collapsed.current == xia_yi) return
    bian_liang_collapsed.current = xia_yi
    Animated.timing(tou_bu_tou_ming_du, { toValue: xia_yi ? 1 : 0, duration: 180, useNativeDriver: true }).start()
  }, [tou_bu_tou_ming_du])
  useEffect(() => { bian_liang_collapsed.current = false; tou_bu_tou_ming_du.setValue(0) }, [biao_qian_ye, tou_bu_tou_ming_du])
  const shou_ge_hua_xiang = useRef<ArtistProfile | undefined>(bian_liang_initial_hua_xiang)
  const la_qu_yin_yue = useCallback(async(pian_yi_2: number): Promise<ArtistMusicPage> => {
    if (pian_yi_2) return getArtistSongs(ge_shou_3, pian_yi_2)
    const yi_huan_cun = shou_ge_hua_xiang.current
    shou_ge_hua_xiang.current = undefined
    const hua_xiang_2 = yi_huan_cun ?? await getArtistProfile(ge_shou_3)
    return { ...hua_xiang_2.songs, profile: hua_xiang_2 }
  }, [ge_shou_3])
  const yin_yue = usePagedContent<LX.Music.MusicInfoOnline, ArtistMusicPage>(la_qu_yin_yue)
  const hua_xiang = yin_yue.firstPage?.profile
  const xin_xi = { ...ge_shou_3, ...hua_xiang?.artist, ...bian_liang_identity, avatar: bian_liang_identity.avatar ?? hua_xiang?.artist.avatar, cover: bian_liang_identity.cover ?? hua_xiang?.artist.cover }
  const da_kai_guan_fang = () => { void Linking.openURL(artistUrl(ge_shou_3)).catch(() => { toast('暂时无法打开官方歌手页') }) }
  const biao_qian_ye_zu = <View style={[yang_shi.tabs, { backgroundColor: yan_se_zu_2.background, borderBottomColor: yan_se_zu_2.border }]}>
    {([['music', '音乐'], ['albums', '专辑'], ['about', '简介']] as const).map(([biao_shi, biao_qian]) => <TouchableOpacity key={biao_shi} accessibilityRole="tab" accessibilityState={{ selected: biao_qian_ye == biao_shi }} onPress={() => { ji_he_biao_qian_ye(biao_shi) }} style={yang_shi.tab}>
      <Text size={17} color={biao_qian_ye == biao_shi ? yan_se_zu_2.text : yan_se_zu_2.muted} style={{ fontWeight: biao_qian_ye == biao_shi ? '600' : '400' }}>{biao_qian}</Text>
      <View style={{ marginTop: 12, height: 3, width: 24, borderRadius: 2, backgroundColor: biao_qian_ye == biao_shi ? yan_se_zu_2.text : 'transparent' }} />
    </TouchableOpacity>)}
  </View>
  const bian_liang_hero = <View style={{ backgroundColor: yan_se_zu_2.background }}>
    <View style={{ height: 350 + bian_liang_inset, backgroundColor: yan_se_zu_2.surface, overflow: 'hidden' }}>
      <Image url={xin_xi.cover ?? xin_xi.avatar} style={StyleSheet.absoluteFillObject} />
      <View style={[StyleSheet.absoluteFillObject, { backgroundColor: '#00000018' }]} />
      <NativeImage source={require('@/resources/images/artist-fade.png')} resizeMode="stretch" style={{ position: 'absolute', left: 0, bottom: 0, width: '100%', height: 190, tintColor: yan_se_zu_2.background }} />
      <NativeImage source={require('@/resources/images/artist-fade.png')} resizeMode="stretch" style={{ position: 'absolute', left: 0, top: 0, width: '100%', height: bian_liang_inset + 100, tintColor: '#000000', opacity: 0.6, transform: [{ rotate: '180deg' }] }} />
      <View style={{ position: 'absolute', bottom: 16, left: 24, right: 24 }}>
        <Text size={32} numberOfLines={2} color={yan_se_zu_2.text} style={{ fontWeight: '700', textShadowColor: '#0008', textShadowRadius: 12, textShadowOffset: { width: 0, height: 2 } }}>{xin_xi.name}</Text>
      </View>
    </View>
    <View style={{ paddingHorizontal: 24, paddingBottom: 22 }}>
      <Text size={12} color={yan_se_zu_2.muted}>{ge_shou_3.source == 'wy' ? '网易云音乐' : 'QQ音乐'} · 歌手主页</Text>
      {bian_liang_selector}
      <View style={{ flexDirection: 'row', marginTop: 18, gap: 30 }}>
        <View><Text size={21} style={{ fontWeight: '600' }}>{hua_xiang?.songCount ?? '—'}</Text><Text size={11} color={yan_se_zu_2.muted} style={{ marginTop: 4 }}>歌曲</Text></View>
        {hua_xiang?.albumCount != null ? <View><Text size={21} style={{ fontWeight: '600' }}>{hua_xiang.albumCount}</Text><Text size={11} color={yan_se_zu_2.muted} style={{ marginTop: 4 }}>专辑</Text></View> : null}
        <TouchableOpacity accessibilityRole="link" accessibilityLabel="查看官方歌手主页" onPress={da_kai_guan_fang} style={{ marginLeft: 'auto', minHeight: 44, paddingHorizontal: 17, borderRadius: 24, backgroundColor: yan_se_zu_2.surface, justifyContent: 'center' }}><Text size={12}>官方主页 ↗</Text></TouchableOpacity>
      </View>
    </View>
  </View>
  const tou_bu_3 = <>{bian_liang_hero}{biao_qian_ye_zu}</>
  return <PageContent>
    <StatusBar />
    <View style={{ flex: 1, backgroundColor: yan_se_zu_2.background }}>
      <SceneTransition sceneKey={biao_qian_ye} direction="fade">
        {biao_qian_ye == 'music' ? <FlatList data={yin_yue.list} keyExtractor={tiao_mu_4 => tiao_mu_4.id} ListHeaderComponent={<>{tou_bu_3}<PlayAll list={yin_yue.list} label={`播放热门 ${yin_yue.list.length || 50} 首`}
          action={<TouchableOpacity accessibilityRole="button" accessibilityLabel="加载歌手的全部歌曲" onPress={() => { void navigations.pushArtistSongsScreen(zu_jian_biao_shi_2, xin_xi).catch(() => { toast('全部歌曲页面打开失败，请重试') }) }} style={{ minHeight: 44, paddingHorizontal: 14, marginLeft: 8, borderRadius: 22, backgroundColor: yan_se_zu_2.surface, justifyContent: 'center' }}><Text size={12}>全部歌曲 ›</Text></TouchableOpacity>} /></>}
        onScroll={xiang_ying_gun_dong_3} scrollEventThrottle={32}
        renderItem={({ item: tiao_mu_3, index: suo_yin_2 }) => <SongRow item={tiao_mu_3} index={suo_yin_2} list={yin_yue.list} />} contentContainerStyle={{ paddingBottom: 12 }}
        refreshControl={<RefreshControl refreshing={yin_yue.refreshing} onRefresh={yin_yue.refresh} colors={[yan_se_zu_2.text]} tintColor={yan_se_zu_2.text} />}
        onEndReachedThreshold={0.3} onEndReached={yin_yue.loadMore}
        ListFooterComponent={<LoadState loading={yin_yue.loading} error={yin_yue.error} empty={!yin_yue.list.length} retry={yin_yue.retry} />} />
          : biao_qian_ye == 'albums' ? <Albums artist={ge_shou_3} componentId={zu_jian_biao_shi_2} header={tou_bu_3} onScroll={xiang_ying_gun_dong_3} />
            : <Biography artist={ge_shou_3} header={tou_bu_3} fallback={hua_xiang?.description ?? ''} onScroll={xiang_ying_gun_dong_3} />}
      </SceneTransition>
      <Animated.View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: bian_liang_inset + 48, backgroundColor: yan_se_zu_2.background, opacity: tou_bu_tou_ming_du, justifyContent: 'flex-end', paddingBottom: 14 }}>
        <Text size={15} numberOfLines={1} style={{ textAlign: 'center', marginHorizontal: 64 }}>{xin_xi.name}</Text>
      </Animated.View>
      <View style={{ position: 'absolute', top: bian_liang_inset, left: 0, right: 0, minHeight: 48, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8 }} pointerEvents="box-none">
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="返回歌曲页面" onPress={() => { void pop(zu_jian_biao_shi_2) }} style={[yang_shi.back, yang_shi.heroButton]}><Icon name="chevron-left" size={23} color="#FFFFFF" /></TouchableOpacity>
        <View style={{ flex: 1 }} pointerEvents="none" />
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="刷新歌手资料" onPress={yin_yue.refresh} style={[yang_shi.back, yang_shi.heroButton]}><Icon name="available_updates" size={18} color="#FFFFFF" /></TouchableOpacity>
      </View>
      <PlayerBar componentId={zu_jian_biao_shi_2} />
    </View>
  </PageContent>
}

const Biography = ({ artist: ge_shou_2, header: tou_bu_2, fallback: hou_bei, onScroll: xiang_ying_gun_dong_2 }: { artist: Artist, header: React.ReactElement, fallback: string, onScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => void }) => {
  const zhu_ti_2 = useTheme()
  const [bian_liang_biography, ji_he_bian_liang_biography] = useState<ArtistBiography>()
  const [jia_zai_zhong, ji_he_jia_zai_zhong] = useState(true)
  const [cuo_wu, ji_he_cuo_wu] = useState('')
  const [chong_zai, ji_he_chong_zai] = useState(0)
  useEffect(() => {
    let ji_huo = true
    ji_he_jia_zai_zhong(true); ji_he_cuo_wu('')
    void getArtistBiography(ge_shou_2).then(jie_guo => { if (ji_huo) ji_he_bian_liang_biography(jie_guo) })
      .catch(() => { if (ji_huo) ji_he_cuo_wu('歌手简介暂时无法加载') })
      .finally(() => { if (ji_huo) ji_he_jia_zai_zhong(false) })
    return () => { ji_huo = false }
  }, [ge_shou_2, chong_zai])
  const zhai_yao = bian_liang_biography?.summary || hou_bei // eslint-disable-line @typescript-eslint/prefer-nullish-coalescing
  return <ScrollView contentContainerStyle={{ paddingBottom: 28 }} onScroll={xiang_ying_gun_dong_2} scrollEventThrottle={32}>{tou_bu_2}<View style={{ padding: 24 }}>
    <Text size={17} style={{ fontWeight: '600', marginBottom: 16 }}>关于 {ge_shou_2.name}</Text>
    <LoadState loading={jia_zai_zhong} error={cuo_wu} empty={false} retry={() => { ji_he_chong_zai(shu_zhi => shu_zhi + 1) }} />
    {zhai_yao || !jia_zai_zhong ? <Text size={14} color={zhu_ti_2['c-font-label']} style={{ lineHeight: 26 }}>{zhai_yao || '平台暂未提供公开简介，可前往官方主页查看更多歌手资料。'}</Text> : null}
    {bian_liang_biography?.sections.map((bian_liang_section, suo_yin) => <View key={suo_yin} style={{ marginTop: 28 }}><Text size={17} style={{ fontWeight: '600', marginBottom: 12 }}>{bian_liang_section.title}</Text><Text size={14} color={zhu_ti_2['c-font-label']} style={{ lineHeight: 26 }}>{bian_liang_section.text}</Text></View>)}
  </View></ScrollView>
}

const Albums = ({ artist: ge_shou, componentId: zu_jian_biao_shi, header: tou_bu, onScroll: xiang_ying_gun_dong }: { artist: Artist, componentId: string, header: React.ReactElement, onScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => void }) => {
  const zhu_ti = useTheme()
  const yan_se_zu = getDesignTokens(zhu_ti)
  const la_qu_zhuan_ji_lie_biao = useCallback(async(pian_yi: number) => getArtistAlbums(ge_shou, pian_yi), [ge_shou])
  const zhuan_ji_lie_biao = usePagedContent<ArtistAlbum, AlbumPage>(la_qu_zhuan_ji_lie_biao)
  return <FlatList data={zhuan_ji_lie_biao.list} keyExtractor={tiao_mu_2 => tiao_mu_2.id} numColumns={2} ListHeaderComponent={tou_bu} columnWrapperStyle={{ paddingHorizontal: 20, gap: 16 }} onScroll={xiang_ying_gun_dong} scrollEventThrottle={32}
    renderItem={({ item: tiao_mu }) => <TouchableOpacity accessibilityRole="button" accessibilityLabel={`查看专辑 ${tiao_mu.name}`} onPress={() => { void navigations.pushAlbumScreen(zu_jian_biao_shi, tiao_mu).catch(() => { toast('专辑页面打开失败，请重试') }) }} style={{ flex: 1, maxWidth: '50%', marginBottom: 24, marginTop: 18 }}>
      <Image url={tiao_mu.cover} style={{ width: '100%', aspectRatio: 1, borderRadius: 10, backgroundColor: yan_se_zu.surface }} />
      <Text size={14} numberOfLines={2} style={{ marginTop: 12, lineHeight: 21 }}>{tiao_mu.name}</Text>
      <Text size={11} color={yan_se_zu.muted} style={{ marginTop: 5 }}>{[tiao_mu.published, tiao_mu.count != null ? `${tiao_mu.count} 首` : ''].filter(Boolean).join(' · ') || '专辑'}</Text>
    </TouchableOpacity>}
    refreshControl={<RefreshControl refreshing={zhuan_ji_lie_biao.refreshing} onRefresh={zhuan_ji_lie_biao.refresh} colors={[yan_se_zu.text]} tintColor={yan_se_zu.text} />}
    onEndReachedThreshold={0.3} onEndReached={zhuan_ji_lie_biao.loadMore}
    ListFooterComponent={<LoadState loading={zhuan_ji_lie_biao.loading} error={zhuan_ji_lie_biao.error} empty={!zhuan_ji_lie_biao.list.length} retry={zhuan_ji_lie_biao.retry} />} />
}
const yang_shi = StyleSheet.create({
  back: { minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  heroButton: { borderRadius: 24, backgroundColor: '#00000035' },
  tabs: { flexDirection: 'row', paddingTop: 15, borderBottomWidth: StyleSheet.hairlineWidth },
  tab: { flex: 1, minHeight: 50, alignItems: 'center', justifyContent: 'flex-end' },
})

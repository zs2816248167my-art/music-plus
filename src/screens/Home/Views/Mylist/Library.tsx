import { useEffect, useState } from 'react'
import { Alert, BackHandler, DeviceEventEmitter, FlatList, ScrollView, TouchableOpacity, View } from 'react-native'
import Text from '@/components/common/Text'
import Image from '@/components/common/Image'
import { Icon } from '@/components/common/Icon'
import { useI18n } from '@/lang'
import { useTheme } from '@/store/theme/hook'
import { useMyList } from '@/store/list/hook'
import { setActiveList } from '@/core/list'
import commonState from '@/store/common/state'
import { downloader, getDownloadJobs, getRecentTracks, LIBRARY_EVENT, OPEN_LIBRARY, playLibraryMusic, type DownloadJob, type DownloadStatus, type RecentTrack } from '@/core/music/library'
import MyPlaylists from '../SongList/MyPlaylists'
import MusicBrowser from './MusicBrowser'
import SceneTransition from '@/components/common/SceneTransition'
import { consumeLibraryRoute, LIBRARY_ROUTE_EVENT } from './libraryRoute'

type Page = 'home' | 'playlist' | 'recent' | 'downloads'
interface DownloadItem { job: DownloadJob, state?: DownloadStatus, error?: string }
export default () => {
  const zhu_ti = useTheme()
  const fan_yi = useI18n()
  const lie_biao_zu = useMyList()
  const [ye_ma, ji_he_ye_ma] = useState<Page>('home')
  const [biao_qian_ye, ji_he_biao_qian_ye] = useState<'created' | 'collected'>('created')
  const [zui_jin, ji_he_zui_jin] = useState<RecentTrack[]>([])
  const [xia_zai_zu, ji_he_xia_zai_zu] = useState<DownloadItem[]>([])
  const [cuo_wu_2, ji_he_cuo_wu] = useState('')
  useEffect(() => {
    const jian_ting_qi_3 = DeviceEventEmitter.addListener(OPEN_LIBRARY, (biao_shi_3: string) => { setActiveList(biao_shi_3); ji_he_ye_ma('playlist') })
    return () => { jian_ting_qi_3.remove() }
  }, [])
  useEffect(() => {
    const da_kai_yi_qing_qiu_ye_ma = () => {
      const bian_liang_route = consumeLibraryRoute()
      if (bian_liang_route == 'recent') ji_he_ye_ma('recent')
    }
    const jian_ting_qi_2 = DeviceEventEmitter.addListener(LIBRARY_ROUTE_EVENT, da_kai_yi_qing_qiu_ye_ma)
    da_kai_yi_qing_qiu_ye_ma()
    return () => { jian_ting_qi_2.remove() }
  }, [])
  useEffect(() => {
    const fan_hui = BackHandler.addEventListener('hardwareBackPress', () => {
      if (commonState.navActiveId == 'nav_love' && ye_ma != 'home') { ji_he_ye_ma('home'); return true }
      return false
    })
    return () => { fan_hui.remove() }
  }, [ye_ma])
  useEffect(() => {
    let ji_huo = true
    const jia_zai_zhong = { current: false }
    let dai_shua_xin = false
    let you_huo_yue_xia_zai = false
    const jia_zai = async() => {
      if (jia_zai_zhong.current) return
      jia_zai_zhong.current = true
      dai_shua_xin = false
      try {
        const [li_shi, zuo_ye_zu] = await Promise.all([getRecentTracks(), getDownloadJobs()])
        const shu_ju = await Promise.all(zuo_ye_zu.map(async zuo_ye => {
          try { return { job: zuo_ye, state: await downloader.query(zuo_ye.id) } } catch (cuo_wu: unknown) { return { job: zuo_ye, error: cuo_wu instanceof Error ? cuo_wu.message : '文件不可访问' } }
        }))
        you_huo_yue_xia_zai = shu_ju.some(tiao_mu => !tiao_mu.error && tiao_mu.state?.status != 8 && tiao_mu.state?.status != 16)
        if (ji_huo) { ji_he_zui_jin(li_shi); ji_he_xia_zai_zu(shu_ju); ji_he_cuo_wu('') }
      } catch { if (ji_huo) ji_he_cuo_wu('音乐库读取失败，请稍后重试') } finally { jia_zai_zhong.current = false }
    }
    void jia_zai()
    const jian_ting_qi = DeviceEventEmitter.addListener(LIBRARY_EVENT, () => {
      if (commonState.navActiveId == 'nav_love') void jia_zai()
      else dai_shua_xin = true
    })
    const dao_hang = (biao_shi_2: string) => { if (biao_shi_2 == 'nav_love' && (dai_shua_xin || you_huo_yue_xia_zai)) void jia_zai() }
    global.state_event.on('navActiveIdUpdated', dao_hang)
    const ding_shi_qi = setInterval(() => {
      if (commonState.navActiveId == 'nav_love' && you_huo_yue_xia_zai) void jia_zai()
    }, 3000)
    return () => { ji_huo = false; clearInterval(ding_shi_qi); jian_ting_qi.remove(); global.state_event.off('navActiveIdUpdated', dao_hang) }
  }, [])
  const da_kai = (biao_shi: string) => { setActiveList(biao_shi); ji_he_ye_ma('playlist') }
  const bo_fang = (yin_yue: LX.Music.MusicInfo) => { void playLibraryMusic(yin_yue).catch(() => { Alert.alert('播放失败', '请检查歌曲文件或音源') }) }
  const bo_fang_xia_zai = (tiao_mu_9: DownloadItem) => {
    if (tiao_mu_9.state?.status != 8 || !tiao_mu_9.state.uri) return
    const bian_liang_original = tiao_mu_9.job.music
    const ben_di: LX.Music.MusicInfoLocal = { id: `download_${tiao_mu_9.job.id}`, name: bian_liang_original?.name ?? tiao_mu_9.job.title, singer: bian_liang_original?.singer ?? '', interval: bian_liang_original?.interval ?? null, source: 'local', meta: { songId: String(tiao_mu_9.job.id), picUrl: bian_liang_original?.meta.picUrl, albumName: bian_liang_original?.meta.albumName ?? '', filePath: tiao_mu_9.state.uri, ext: tiao_mu_9.job.filename.split('.').pop() ?? 'mp3' } }
    bo_fang(ben_di)
  }
  const an_niu = (biao_qian: string, dong_zuo: () => void) => <TouchableOpacity accessibilityRole="button" onPress={dong_zuo} style={{ minHeight: 48, justifyContent: 'center', paddingHorizontal: 18 }}><Text size={15}>{biao_qian}</Text></TouchableOpacity>
  const bian_liang_section_biao_qian_ye_zu = <View style={{ flexDirection: 'row', paddingHorizontal: 18, gap: 24, marginTop: 24 }}>
    {(['created', 'collected'] as const).map(lei_xing => <TouchableOpacity key={lei_xing} accessibilityRole="tab" accessibilityState={{ selected: biao_qian_ye == lei_xing }} onPress={() => { ji_he_biao_qian_ye(lei_xing) }} style={{ minHeight: 48, justifyContent: 'center' }}>
      <Text size={19} color={biao_qian_ye == lei_xing ? zhu_ti['c-font'] : zhu_ti['c-font-label']}>{lei_xing == 'created' ? '我的歌单' : '收藏歌单'} <Text size={12}>{lie_biao_zu.filter(tiao_mu_8 => tiao_mu_8.id != 'default' && (lei_xing != 'collected' || ('source' in tiao_mu_8 && tiao_mu_8.source))).length}</Text></Text>
    </TouchableOpacity>)}
  </View>
  const tou_bu = <View>
    <View style={{ flexDirection: 'row', paddingHorizontal: 12, paddingBottom: 20 }}>
      {[{ label: '我的歌单', action: () => { ji_he_biao_qian_ye('created') } }, { label: '已下载歌曲', action: () => { ji_he_ye_ma('downloads') } }, { label: '收藏歌单', action: () => { ji_he_biao_qian_ye('collected') } }, { label: '最近播放', action: () => { ji_he_ye_ma('recent') } }].map(tiao_mu_7 => <TouchableOpacity key={tiao_mu_7.label} accessibilityRole="button" onPress={tiao_mu_7.action} style={{ flex: 1, minHeight: 52, alignItems: 'center', justifyContent: 'center' }}><Text size={13}>{tiao_mu_7.label}</Text></TouchableOpacity>)}
    </View>
    <View style={{ paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center' }}><Text size={19} style={{ flex: 1 }}>最近播放</Text>{an_niu('全部', () => { ji_he_ye_ma('recent') })}</View>
    {zui_jin.length ? <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 18, gap: 14, paddingTop: 10 }}>
      {zui_jin.slice(0, 8).map(tiao_mu_6 => <TouchableOpacity key={tiao_mu_6.music.id} accessibilityRole="button" accessibilityLabel={`播放最近歌曲 ${tiao_mu_6.music.name}`} onPress={() => { bo_fang(tiao_mu_6.music) }} style={{ width: 118 }}>
        <Image url={tiao_mu_6.music.meta.picUrl} style={{ width: 118, height: 118, borderRadius: 7 }} />
        <Text size={14} numberOfLines={1} style={{ marginTop: 10 }}>{tiao_mu_6.music.name}</Text><Text size={12} numberOfLines={1} color={zhu_ti['c-font-label']} style={{ marginTop: 5 }}>{tiao_mu_6.music.singer}</Text>
        {tiao_mu_6.playCount != null ? <Text size={10} numberOfLines={1} color={zhu_ti['c-font-label']} style={{ marginTop: 4 }}>{fan_yi('ui_recent_play_count', { count: tiao_mu_6.playCount })}</Text> : null}
      </TouchableOpacity>)}
    </ScrollView> : <Text size={13} color={zhu_ti['c-font-label']} style={{ padding: 18 }}>播放歌曲后会记录在这里</Text>}
    {bian_liang_section_biao_qian_ye_zu}
    {cuo_wu_2 ? <Text size={13} style={{ padding: 18 }}>{cuo_wu_2}</Text> : null}
  </View>
  return <View style={{ flex: 1 }}>
    <SceneTransition sceneKey={ye_ma} direction={ye_ma == 'home' ? 'horizontal-reverse' : 'horizontal'}>
    {ye_ma == 'home' ? <MyPlaylists filter={biao_qian_ye} onOpen={da_kai} header={tou_bu} /> : <>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>{an_niu('返回我的', () => { ji_he_ye_ma('home') })}<Text size={16}>{ye_ma == 'recent' ? `最近播放 · ${zui_jin.length}` : ye_ma == 'downloads' ? `已下载歌曲 · ${xia_zai_zu.filter(tiao_mu_5 => tiao_mu_5.state?.status == 8).length}` : ''}</Text></View>
      {ye_ma == 'playlist' ? <MusicBrowser /> : ye_ma == 'recent' ? <FlatList data={zui_jin} keyExtractor={tiao_mu_4 => tiao_mu_4.music.id} ListEmptyComponent={<Text style={{ padding: 24 }} color={zhu_ti['c-font-label']}>还没有播放记录</Text>}
        renderItem={({ item: tiao_mu_3 }) => <TouchableOpacity accessibilityRole="button" onPress={() => { bo_fang(tiao_mu_3.music) }} style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, paddingVertical: 9 }}>
          <Image url={tiao_mu_3.music.meta.picUrl} style={{ width: 52, height: 52, borderRadius: 4 }} /><View style={{ flex: 1, paddingHorizontal: 12 }}><Text size={16} numberOfLines={1}>{tiao_mu_3.music.name}</Text><Text size={12} color={zhu_ti['c-font-label']} numberOfLines={1} style={{ marginTop: 6 }}>{tiao_mu_3.music.singer}</Text>{tiao_mu_3.playCount != null ? <Text size={10} color={zhu_ti['c-font-label']} numberOfLines={1} style={{ marginTop: 4 }}>{fan_yi('ui_recent_track_stats', { plays: tiao_mu_3.playCount, completed: tiao_mu_3.completedCount ?? 0, minutes: Math.floor((tiao_mu_3.listenedSeconds ?? 0) / 60) })}</Text> : null}</View><Icon name="play" size={16} />
        </TouchableOpacity>} /> : <FlatList data={xia_zai_zu} keyExtractor={tiao_mu_2 => String(tiao_mu_2.job.id)} ListEmptyComponent={<Text style={{ padding: 24 }} color={zhu_ti['c-font-label']}>下载的歌曲会显示在这里</Text>}
        renderItem={({ item: tiao_mu }) => <TouchableOpacity accessibilityRole="button" disabled={tiao_mu.state?.status != 8} onPress={() => { bo_fang_xia_zai(tiao_mu) }} style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, paddingVertical: 10 }}>
          <Image url={tiao_mu.job.music?.meta.picUrl} style={{ width: 52, height: 52, borderRadius: 4 }} /><View style={{ flex: 1, paddingLeft: 12 }}><Text size={16} numberOfLines={1}>{tiao_mu.job.title}</Text><Text size={12} color={zhu_ti['c-font-label']} numberOfLines={2} style={{ marginTop: 6 }}>{tiao_mu.error ?? (tiao_mu.state?.status == 8 ? `已下载 · ${tiao_mu.job.folderName}` : tiao_mu.state?.status == 16 ? '下载失败' : '下载中…')}</Text></View>{tiao_mu.state?.status == 8 ? <Icon name="play" size={16} /> : null}
        </TouchableOpacity>} />}
    </>}
    </SceneTransition>
  </View>
}

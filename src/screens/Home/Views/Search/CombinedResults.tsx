import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react'
import { ScrollView, TouchableOpacity, View } from 'react-native'
import OnlineList, { type OnlineListType } from '@/components/OnlineList'
import InlineOptions from '@/components/common/InlineOptions'
import Text from '@/components/common/Text'
import Image from '@/components/common/Image'
import { searchCombined, sortedSongs, sortedPlaylists, enrichSearchDates, filterCombinedSearch, type CombinedSearch, type SearchSort, type SearchSource } from '@/core/search/combined'
import { useTheme } from '@/store/theme/hook'
import { navigations } from '@/navigation'
import commonState from '@/store/common/state'
import searchState from '@/store/search/state'
import { prefetchMusicUrl } from '@/core/player/player'
import { toast } from '@/utils/tools'

export interface CombinedResultsType { loadList: (text: string, source?: string) => void }
const pai_xu_xuan_xiang = [{ value: 'relevance', label: '综合匹配' }, { value: 'hot', label: '热度优先' }, { value: 'newest', label: '发布时间' }] as const
const lai_yuan_xuan_xiang = [{ value: 'all', label: '综合' }, { value: 'tx', label: 'QQ音乐' }, { value: 'wy', label: '网易云音乐' }] as const

export default forwardRef<CombinedResultsType, {}>((shu_xing, yin_yong) => {
  const lie_biao = useRef<OnlineListType>(null)
  const bian_liang_generation = useRef(0)
  const jia_zai_zhong = useRef(false)
  const xuan_qu = useRef({ text: '', sort: 'relevance' as SearchSort, source: 'all' as SearchSource })
  const jie_guo_yin_yong = useRef<CombinedSearch>()
  const [jie_guo, ji_he_jie_guo] = useState<CombinedSearch>()
  const [pai_xu, ji_he_pai_xu] = useState<SearchSort>('relevance')
  const [lai_yuan, ji_he_lai_yuan] = useState<SearchSource>('all')
  const [guan_jian_ci, ji_he_guan_jian_ci] = useState('')
  const [pai_xu_zhong, ji_he_pai_xu_zhong] = useState(false)
  const zhu_ti = useTheme()
  const ying_yong = (shu_ju_2: CombinedSearch, zhui_jia = false) => {
    jie_guo_yin_yong.current = shu_ju_2
    ji_he_jie_guo(shu_ju_2)
    const ke_jian_2 = filterCombinedSearch(shu_ju_2, xuan_qu.current.source)
    lie_biao.current?.setList(sortedSongs(ke_jian_2.songs, xuan_qu.current.sort, xuan_qu.current.text, ke_jian_2.artists).map(tiao_mu_2 => tiao_mu_2.music), zhui_jia, true)
    lie_biao.current?.setStatus(Object.values(ke_jian_2.more).some(Boolean) ? 'idle' : 'end')
  }
  const jia_zai = async(wen_ben_2: string, ye_ma = 1) => {
    const qing_qiu_2 = ++bian_liang_generation.current
    jia_zai_zhong.current = true
    ji_he_pai_xu_zhong(false)
    xuan_qu.current.text = wen_ben_2
    searchState.searchText = wen_ben_2
    ji_he_guan_jian_ci(wen_ben_2)
    if (ye_ma == 1) {
      jie_guo_yin_yong.current = undefined
      ji_he_jie_guo(undefined)
      lie_biao.current?.setList([], false, true)
    }
    lie_biao.current?.setStatus('loading')
    try {
      const shu_ju = await searchCombined(wen_ben_2, ye_ma, jie_guo_yin_yong.current)
      if (xuan_qu.current.sort == 'newest') shu_ju.songs = await enrichSearchDates(shu_ju.songs)
      if (qing_qiu_2 == bian_liang_generation.current) ying_yong(shu_ju, ye_ma > 1)
    } catch (cuo_wu) {
      if (qing_qiu_2 == bian_liang_generation.current) {
        lie_biao.current?.setStatus('error')
        toast(cuo_wu instanceof Error ? cuo_wu.message : '搜索失败，请重试')
      }
    } finally { if (qing_qiu_2 == bian_liang_generation.current) jia_zai_zhong.current = false }
  }
  useImperativeHandle(yin_yong, () => ({ loadList: wen_ben => { void jia_zai(wen_ben) } }))
  useEffect(() => () => { bian_liang_generation.current++ }, [])
  useEffect(() => {
    if (jie_guo?.page !== 1 || pai_xu_zhong) return
    const generation = bian_liang_generation.current
    let active = true
    const timer = setTimeout(() => {
      if (generation !== bian_liang_generation.current) return
      const visible = filterCombinedSearch(jie_guo, lai_yuan)
      const songs = sortedSongs(visible.songs, pai_xu, guan_jian_ci, visible.artists).slice(0, 3)
      const next = () => {
        if (!active || generation !== bian_liang_generation.current) return
        const song = songs.shift()
        if (song) prefetchMusicUrl(song.music, next)
      }
      next()
      next()
    }, 250)
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [jie_guo, lai_yuan, pai_xu, guan_jian_ci, pai_xu_zhong])
  const bian_geng_lai_yuan = (xia_yi_2: SearchSource) => {
    xuan_qu.current.source = xia_yi_2
    ji_he_lai_yuan(xia_yi_2)
    if (jie_guo_yin_yong.current) ying_yong(jie_guo_yin_yong.current)
  }
  const bian_geng_pai_xu = (xia_yi: SearchSort) => {
    xuan_qu.current.sort = xia_yi
    ji_he_pai_xu(xia_yi)
    if (jie_guo_yin_yong.current) ying_yong(jie_guo_yin_yong.current)
    ji_he_pai_xu_zhong(false)
    if (xia_yi == 'newest' && jie_guo_yin_yong.current) {
      const qing_qiu = bian_liang_generation.current
      const bian_liang_original = jie_guo_yin_yong.current
      ji_he_pai_xu_zhong(true)
      void enrichSearchDates(bian_liang_original.songs).then(ge_qu_lie_biao => {
        if (qing_qiu != bian_liang_generation.current || xuan_qu.current.sort != 'newest' || jie_guo_yin_yong.current != bian_liang_original) return
        ying_yong({ ...bian_liang_original, songs: ge_qu_lie_biao })
      }).finally(() => { if (qing_qiu == bian_liang_generation.current) ji_he_pai_xu_zhong(false) })
    }
  }
  const ke_jian = jie_guo ? filterCombinedSearch(jie_guo, lai_yuan) : undefined
  const ge_dan_lie_biao = sortedPlaylists(ke_jian?.playlists ?? [], pai_xu, guan_jian_ci)
  return <View style={{ flex: 1 }}>
    <View style={{ paddingHorizontal: 18 }}>
      <InlineOptions value={lai_yuan} options={lai_yuan_xuan_xiang} onChange={bian_geng_lai_yuan} />
      <InlineOptions value={pai_xu} options={pai_xu_xuan_xiang} onChange={bian_geng_pai_xu} />
      {pai_xu_zhong ? <Text size={11} color={zhu_ti['c-font-label']}>正在补充官方发行日期…</Text> : null}
    </View>
    <OnlineList ref={lie_biao} checkHomePagerIdle
    onRefresh={() => { void jia_zai(xuan_qu.current.text) }}
    onLoadMore={() => {
      if (jia_zai_zhong.current || (jie_guo_yin_yong.current && !Object.values(filterCombinedSearch(jie_guo_yin_yong.current, xuan_qu.current.source).more).some(Boolean))) return
      void jia_zai(xuan_qu.current.text, (jie_guo_yin_yong.current?.page ?? 0) + 1)
    }}
    ListHeaderComponent={<View style={{ paddingHorizontal: 18 }}>
      <Text size={11} color={zhu_ti['c-font-label']} style={{ marginBottom: 10 }}>{lai_yuan == 'all' ? 'QQ音乐 + 网易云' : lai_yuan == 'tx' ? 'QQ音乐' : '网易云音乐'} · 对已加载结果排序{pai_xu == 'relevance' ? ' · 匹配歌手、歌名与版本' : pai_xu == 'hot' ? ' · 按平台内热度综合比较' : ''}{pai_xu != 'relevance' ? ' · 缺失数据置后' : ''}</Text>
      {ke_jian?.failures.length ? <TouchableOpacity accessibilityRole="button" onPress={() => { void jia_zai(xuan_qu.current.text) }} style={{ minHeight: 44, justifyContent: 'center' }}><Text size={12} color={zhu_ti['c-font-label']}>部分平台结果获取失败，点击重试</Text></TouchableOpacity> : null}
      {ke_jian?.artists.map(({ artist: ge_shou }) => <TouchableOpacity key={`${ge_shou.source}_${ge_shou.id}`} accessibilityRole="button" accessibilityLabel={`打开 ${ge_shou.name} 的歌手主页`}
        onPress={() => { void navigations.pushArtistScreen(commonState.componentIds.home!, ge_shou).catch(() => { toast('歌手主页打开失败') }) }}
        style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 10, minHeight: 72 }}>
        <Image url={ge_shou.avatar} style={{ width: 48, height: 48, borderRadius: 24 }} />
        <View style={{ marginLeft: 12, flex: 1 }}><Text size={15}>{ge_shou.name}</Text><Text size={11} color={zhu_ti['c-font-label']}>歌手 · {ge_shou.source == 'wy' ? '网易云音乐' : 'QQ音乐'}</Text></View>
      </TouchableOpacity>)}
      {ge_dan_lie_biao.length ? <><Text size={16} style={{ marginVertical: 10 }}>歌单 · {ge_dan_lie_biao.length}</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 14 }}>
          {ge_dan_lie_biao.map(tiao_mu => <TouchableOpacity key={`${tiao_mu.source}_${tiao_mu.id}`} accessibilityRole="button" accessibilityLabel={`打开歌单 ${tiao_mu.name}`}
            onPress={() => { navigations.pushSonglistDetailScreen(commonState.componentIds.home!, tiao_mu) }} style={{ width: 128, paddingBottom: 14 }}>
            <Image url={tiao_mu.img} style={{ width: 128, height: 128, borderRadius: 5 }} />
            <Text size={13} numberOfLines={2} style={{ marginTop: 6 }}>{tiao_mu.name}</Text>
            <Text size={10} color={zhu_ti['c-font-label']} numberOfLines={1}>{tiao_mu.source == 'wy' ? '网易云音乐' : 'QQ音乐'}{pai_xu == 'newest' && tiao_mu.time ? ` · ${tiao_mu.time}` : pai_xu == 'hot' && tiao_mu.play_count ? ` · ${tiao_mu.play_count}次` : ''}</Text>
          </TouchableOpacity>)}
        </ScrollView></> : null}
      {ke_jian ? <Text size={16} style={{ marginVertical: 10 }}>歌曲 · {ke_jian.songs.length}</Text> : null}
    </View>}
    />
  </View>
})

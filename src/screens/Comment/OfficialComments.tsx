import { useEffect, useMemo, useRef, useState } from 'react'
import { FlatList, Linking, RefreshControl, TextInput, TouchableOpacity, View } from 'react-native'
import InlineOptions, { OFFICIAL_PLATFORMS } from '@/components/common/InlineOptions'
import PageContent from '@/components/PageContent'
import Text from '@/components/common/Text'
import { Icon } from '@/components/common/Icon'
import Image from '@/components/common/Image'
import { setComponentId } from '@/core/common'
import { COMPONENT_IDS } from '@/config/constant'
import { useTheme } from '@/store/theme/hook'
import playerState from '@/store/player/state'
import { resolveOfficialTrack } from '@/core/music/officialInfo'
import musicSdk from '@/utils/musicSdk'
import { toOldMusicInfo } from '@/utils'
import { pop } from '@/navigation'
import { useStatusbarHeight } from '@/store/common/hook'
import StatusBar from '@/components/common/StatusBar'
import CommentFloor from './components/CommentFloor'
import { filterList, shai_xuan_ping_lun_lie_biao, type Comment, type CommentInfo } from './utils'

type LaiYuan = 'wy' | 'tx'
type PaiXu = 'hot' | 'new'
type GuanFangPingLunXinXi = Omit<CommentInfo, 'total'> & { total: number | null }

const huo_qu_dang_qian_ge_qu = () => {
  const yuan_shi = playerState.playMusicInfo.musicInfo
  return yuan_shi && ('progress' in yuan_shi ? yuan_shi.metadata.musicInfo : yuan_shi)
}

export default ({ componentId: zu_jian_biao_shi }: { componentId: string }) => {
  const zhu_ti = useTheme()
  const zhuang_tai_lan_gao_du = useStatusbarHeight()
  const [ge_qu, she_zhi_ge_qu] = useState(huo_qu_dang_qian_ge_qu)
  const [lai_yuan, she_zhi_lai_yuan] = useState<LaiYuan>(ge_qu?.source == 'tx' ? 'tx' : 'wy')
  const [pai_xu, she_zhi_pai_xu] = useState<PaiXu>('hot')
  const [ping_lun_lie_biao, she_zhi_ping_lun_lie_biao] = useState<Comment[]>([])
  const [sou_suo_guan_jian_ci, she_zhi_sou_suo_guan_jian_ci] = useState('')
  const [pi_pei_ge_qu, she_zhi_pi_pei_ge_qu] = useState<LX.Music.MusicInfoOnline | null>(null)
  const [zong_shu, she_zhi_zong_shu] = useState<number | null>(null)
  const [jia_zai_zhong, she_zhi_jia_zai_zhong] = useState(false)
  const [shua_xin_zhong, she_zhi_shua_xin_zhong] = useState(false)
  const [cuo_wu_xin_xi, she_zhi_cuo_wu_xin_xi] = useState('')
  const [chong_zai_ji_shu, she_zhi_chong_zai_ji_shu] = useState(0)
  const ban_ben_hao = useRef(0)
  const qing_qiu_zhong = useRef(false)
  const fen_ye_zhuang_tai = useRef({ page: 0, max: 1 })

  useEffect(() => { setComponentId(COMPONENT_IDS.comment, zu_jian_biao_shi) }, [zu_jian_biao_shi])
  useEffect(() => {
    const qing_qiu_hao = ++ban_ben_hao.current
    qing_qiu_zhong.current = true
    fen_ye_zhuang_tai.current = { page: 0, max: 1 }
    she_zhi_ping_lun_lie_biao([]); she_zhi_zong_shu(null); she_zhi_pi_pei_ge_qu(null); she_zhi_cuo_wu_xin_xi(''); she_zhi_jia_zai_zhong(true)
    const zhi_xing = async() => {
      if (!ge_qu) throw new Error('尚未选择歌曲')
      const pi_pei = await resolveOfficialTrack(ge_qu, lai_yuan)
      if (qing_qiu_hao != ban_ben_hao.current) return
      she_zhi_pi_pei_ge_qu(pi_pei)
      const qing_qiu_can_shu = toOldMusicInfo(pi_pei) as { songmid: string }
      const xiang_ying = await (pai_xu == 'hot'
        ? musicSdk[lai_yuan].comment.getHotComment(qing_qiu_can_shu, 1, 20)
        : musicSdk[lai_yuan].comment.getComment(qing_qiu_can_shu, 1, 20)) as GuanFangPingLunXinXi
      if (qing_qiu_hao != ban_ben_hao.current) return
      if (!Array.isArray(xiang_ying.comments)) throw new Error('平台返回的评论资料不完整')
      fen_ye_zhuang_tai.current = { page: 1, max: xiang_ying.maxPage }
      she_zhi_ping_lun_lie_biao(filterList(xiang_ying.comments)); she_zhi_zong_shu(xiang_ying.total)
    }
    void zhi_xing().catch((cuo_wu: unknown) => {
      if (qing_qiu_hao == ban_ben_hao.current) she_zhi_cuo_wu_xin_xi(cuo_wu instanceof Error ? cuo_wu.message : '评论同步失败，请稍后重试')
    }).finally(() => {
      if (qing_qiu_hao == ban_ben_hao.current) { qing_qiu_zhong.current = false; she_zhi_jia_zai_zhong(false); she_zhi_shua_xin_zhong(false) }
    })
    return () => { ban_ben_hao.current = qing_qiu_hao + 1 }
  }, [ge_qu, lai_yuan, pai_xu, chong_zai_ji_shu])

  const jia_zai_geng_duo = async() => {
    if (qing_qiu_zhong.current || !pi_pei_ge_qu || fen_ye_zhuang_tai.current.page < 1 || fen_ye_zhuang_tai.current.page >= fen_ye_zhuang_tai.current.max) return
    const qing_qiu_hao = ban_ben_hao.current
    const xia_yi_ye = fen_ye_zhuang_tai.current.page + 1
    qing_qiu_zhong.current = true; she_zhi_jia_zai_zhong(true); she_zhi_cuo_wu_xin_xi('')
    try {
      const qing_qiu_can_shu = toOldMusicInfo(pi_pei_ge_qu) as { songmid: string }
      const xiang_ying = await (pai_xu == 'hot'
        ? musicSdk[lai_yuan].comment.getHotComment(qing_qiu_can_shu, xia_yi_ye, 20)
        : musicSdk[lai_yuan].comment.getComment(qing_qiu_can_shu, xia_yi_ye, 20)) as GuanFangPingLunXinXi
      if (qing_qiu_hao != ban_ben_hao.current) return
      if (!Array.isArray(xiang_ying.comments)) throw new Error('平台返回的评论资料不完整')
      fen_ye_zhuang_tai.current = { page: xia_yi_ye, max: xiang_ying.maxPage }
      she_zhi_ping_lun_lie_biao(shang_yi => filterList([...shang_yi, ...xiang_ying.comments]))
    } catch (cuo_wu: unknown) {
      if (qing_qiu_hao == ban_ben_hao.current) she_zhi_cuo_wu_xin_xi(cuo_wu instanceof Error ? cuo_wu.message : '加载失败')
    } finally {
      if (qing_qiu_hao == ban_ben_hao.current) { qing_qiu_zhong.current = false; she_zhi_jia_zai_zhong(false) }
    }
  }

  const shua_xin = () => { she_zhi_shua_xin_zhong(true); she_zhi_ge_qu(huo_qu_dang_qian_ge_qu()); she_zhi_chong_zai_ji_shu(zhi => zhi + 1) }
  const ping_tai_ming = lai_yuan == 'wy' ? '网易云音乐' : 'QQ音乐'
  const ling_yi_lai_yuan: LaiYuan = lai_yuan == 'wy' ? 'tx' : 'wy'
  const ling_yi_ping_tai_ming = ling_yi_lai_yuan == 'wy' ? '网易云音乐' : 'QQ音乐'
  const feng_mian = ge_qu?.meta.picUrl ?? pi_pei_ge_qu?.meta.picUrl
  const zhan_shi_ping_lun = useMemo(
    () => shai_xuan_ping_lun_lie_biao(ping_lun_lie_biao, sou_suo_guan_jian_ci),
    [ping_lun_lie_biao, sou_suo_guan_jian_ci],
  )
  const you_sou_suo_ci = sou_suo_guan_jian_ci.trim().length > 0

  return <PageContent>
    <View style={{ flex: 1, paddingTop: zhuang_tai_lan_gao_du, backgroundColor: zhu_ti['c-content-background'] }}>
      <StatusBar />
      <View style={{ minHeight: 56, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center' }}>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="返回播放器" onPress={() => { void pop(zu_jian_biao_shi) }} style={{ width: 48, height: 48, justifyContent: 'center', alignItems: 'center' }}><Icon name="chevron-left" size={18} /></TouchableOpacity>
        <View style={{ flex: 1, alignItems: 'center' }}><Text size={18}>评论</Text></View>
        <View style={{ width: 48 }} />
      </View>
      <View style={{ marginHorizontal: 18, paddingVertical: 14, flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: zhu_ti['c-list-header-border-bottom'] }}>
        <View style={{ width: 58, height: 58, borderRadius: 29, backgroundColor: '#080809', borderWidth: 1, borderColor: zhu_ti['c-list-header-border-bottom'], alignItems: 'center', justifyContent: 'center' }}>
          <Image url={feng_mian} style={{ width: 38, height: 38, borderRadius: 19 }} />
        </View>
        <View style={{ flex: 1, marginLeft: 14 }}>
          <Text size={16} numberOfLines={1}>{ge_qu?.name ?? '歌曲评论'}</Text>
          <Text size={13} color={zhu_ti['c-font-label']} numberOfLines={1} style={{ marginTop: 6 }}>{ge_qu?.singer ?? '未知歌手'}</Text>
          <Text size={11} color={zhu_ti['c-font-label']} numberOfLines={1} style={{ marginTop: 4 }}>{ping_tai_ming}</Text>
        </View>
      </View>
      <View style={{ paddingHorizontal: 18, paddingTop: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text size={17}>评论（{zong_shu ?? (ping_lun_lie_biao.length ? `${ping_lun_lie_biao.length}+` : 0)}）</Text>
        <InlineOptions value={lai_yuan} options={OFFICIAL_PLATFORMS} onChange={she_zhi_lai_yuan} size={12} style={{ width: 148, flexShrink: 0 }} />
      </View>
      <View style={{ paddingHorizontal: 18, paddingTop: 8, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <TextInput
          value={sou_suo_guan_jian_ci}
          onChangeText={she_zhi_sou_suo_guan_jian_ci}
          placeholder="搜索已加载评论内容或用户名…"
          placeholderTextColor={zhu_ti['c-font-label']}
          style={{ flex: 1, height: 36, paddingHorizontal: 12, borderRadius: 8, borderWidth: 1, borderColor: zhu_ti['c-list-header-border-bottom'], color: zhu_ti['c-font'], fontSize: 13 }}
        />
        {you_sou_suo_ci ? <TouchableOpacity accessibilityRole="button" onPress={() => { she_zhi_sou_suo_guan_jian_ci('') }} style={{ paddingHorizontal: 10, height: 36, justifyContent: 'center' }}><Text size={12} color={zhu_ti['c-font-label']}>清空</Text></TouchableOpacity> : null}
      </View>
      <View style={{ paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: zhu_ti['c-list-header-border-bottom'] }}>
        {(['hot', 'new'] as const).map(lei_xing => <TouchableOpacity key={lei_xing} accessibilityRole="tab" accessibilityState={{ selected: pai_xu == lei_xing }} onPress={() => { she_zhi_pai_xu(lei_xing) }} style={{ minHeight: 46, marginRight: 26, justifyContent: 'center', borderBottomWidth: 2, borderBottomColor: pai_xu == lei_xing ? zhu_ti['c-font'] : 'transparent' }}><Text size={14} color={pai_xu == lei_xing ? zhu_ti['c-font'] : zhu_ti['c-font-label']}>{lei_xing == 'hot' ? '热门' : '最新'}</Text></TouchableOpacity>)}
        {you_sou_suo_ci ? <Text size={12} color={zhu_ti['c-font-label']}>匹配 {zhan_shi_ping_lun.length} 条</Text> : null}
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="刷新评论" onPress={shua_xin} style={{ marginLeft: 'auto', minHeight: 46, width: 44, justifyContent: 'center', alignItems: 'flex-end' }}><Icon name="available_updates" size={18} /></TouchableOpacity>
      </View>
      {pi_pei_ge_qu && pi_pei_ge_qu.id != ge_qu?.id ? <Text size={12} color={zhu_ti['c-font-label']} style={{ paddingHorizontal: 18, paddingTop: 10 }}>匹配歌曲：{pi_pei_ge_qu.name} · {pi_pei_ge_qu.singer}</Text> : null}
      <FlatList key={`${lai_yuan}_${pai_xu}_${ge_qu?.id}`} data={zhan_shi_ping_lun} keyExtractor={xiang => String(xiang.id)} contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: 24 }} renderItem={({ item: tiao_mu }) => <CommentFloor comment={tiao_mu} />}
        onEndReachedThreshold={0.3} onEndReached={() => { if (!cuo_wu_xin_xi) void jia_zai_geng_duo() }} refreshControl={<RefreshControl refreshing={shua_xin_zhong} onRefresh={shua_xin} colors={[zhu_ti['c-font']]} />}
        ListEmptyComponent={<View style={{ paddingVertical: 32 }}>
          <Text size={14} color={zhu_ti['c-font-label']}>{jia_zai_zhong ? `正在从${ping_tai_ming}同步评论…` : you_sou_suo_ci && ping_lun_lie_biao.length ? '未搜索到匹配的评论' : cuo_wu_xin_xi || '暂无公开评论'}</Text>
          {!jia_zai_zhong && !you_sou_suo_ci ? <TouchableOpacity accessibilityRole="button" onPress={() => { she_zhi_lai_yuan(ling_yi_lai_yuan) }} style={{ marginTop: 12 }}><Text size={13}>切换到{ling_yi_ping_tai_ming}查看评论</Text></TouchableOpacity> : null}
        </View>}
        ListFooterComponent={<View>
          {ping_lun_lie_biao.length && jia_zai_zhong ? <Text size={13} style={{ paddingVertical: 16 }}>正在加载…</Text> : null}
          {cuo_wu_xin_xi ? <TouchableOpacity accessibilityRole="button" onPress={() => { if (ping_lun_lie_biao.length) void jia_zai_geng_duo(); else she_zhi_chong_zai_ji_shu(zhi => zhi + 1) }} style={{ minHeight: 48, justifyContent: 'center' }}><Text size={13}>{ping_lun_lie_biao.length ? `${cuo_wu_xin_xi} · ` : ''}点击重试</Text></TouchableOpacity> : null}
          {pi_pei_ge_qu ? <TouchableOpacity accessibilityRole="button" onPress={() => { void Linking.openURL(lai_yuan == 'wy' ? `https://music.163.com/song?id=${pi_pei_ge_qu.meta.songId}` : `https://y.qq.com/n/ryqq/songDetail/${pi_pei_ge_qu.meta.songId}`).catch(() => { she_zhi_cuo_wu_xin_xi('无法打开官方歌曲页') }) }} style={{ minHeight: 48, justifyContent: 'center' }}><Text size={12} color={zhu_ti['c-font-label']}>查看{ping_tai_ming}原页面</Text></TouchableOpacity> : null}
        </View>} />
    </View>
  </PageContent>
}

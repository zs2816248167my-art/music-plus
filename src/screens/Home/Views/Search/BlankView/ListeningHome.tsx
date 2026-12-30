import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { DeviceEventEmitter, FlatList, InteractionManager, TouchableOpacity, useWindowDimensions, View } from 'react-native'
import { State } from 'react-native-track-player'
import Text from '@/components/common/Text'
import Image from '@/components/common/Image'
import { Icon } from '@/components/common/Icon'
import { useTheme } from '@/store/theme/hook'
import { useI18n } from '@/lang'
import { setNavActiveId } from '@/core/common'
import { getListMusics } from '@/core/list'
import { playLibraryMusic, getRecentTracks, LIBRARY_EVENT, type RecentTrack } from '@/core/music/library'
import { buildListeningProfile, getRecommendedSongs, getRecommendedPlaylists, getRecommendationSource, getRecommendationProfileKey, getTopLanguage, getPrivateFMRecommendations, MAX_RECOMMENDED_SONGS, type RecommendationMode, type RecommendedTrack } from '@/core/music/recommendation'
import { updateHomeWidgetRecommendationArtwork } from '@/core/music/homeWidget'
import { playList, togglePlay } from '@/core/player/player'
import { playPrivateFM, playRecommendedSongs as startRecommendedSongs } from '@/core/music/recommendationPlayback'
import { getRecommendationFeedback, recordRecommendationFeedbackAction, RECOMMENDATION_FEEDBACK_EVENT } from '@/core/music/recommendationFeedback'
import { usePlayerMusicInfo } from '@/store/player/hook'
import { usePlaybackState } from '@/plugins/player/hook'
import playerState from '@/store/player/state'
import { createStyle, toast } from '@/utils/tools'
import { getDesignTokens } from '@/theme/design'
import { LIST_IDS } from '@/config/constant'
import { type ListInfoItem } from '@/store/songlist/state'
import { navigations } from '@/navigation'
import commonState from '@/store/common/state'
import { getDislikeListRules } from '@/utils/data'

interface ListeningHomeProps {
  refreshKey: number
  onRefreshComplete: (key: number, part: 'catalog' | 'songs') => void
}

const PlayIndicatorIcon = memo(({ musicId, color }: { musicId: string, color: string }) => {
  const dang_qian = usePlayerMusicInfo()
  const bo_fang = usePlaybackState()
  return (
    <View style={yang_shi.playTarget}>
      <Icon name={dang_qian.id == musicId && bo_fang == State.Playing ? 'pause' : 'play'} size={17} color={color} />
    </View>
  )
})

const RecommendedSongRow = memo(({
  item: tiao_mu,
  mutedColor,
  textColor,
  unknownArtist,
  dislikeLabel,
  playLabel,
  onPress,
  onDislike,
  formatReason,
}: {
  item: RecommendedTrack
  mutedColor: string
  textColor: string
  unknownArtist: string
  dislikeLabel: string
  playLabel: string
  onPress: (music: LX.Music.MusicInfo) => void
  onDislike: (item: RecommendedTrack) => void
  formatReason: (item: RecommendedTrack) => string | undefined
}) => {
  const yin_yue = tiao_mu.music
  const yuan_yin_wen_ben = formatReason(tiao_mu)
  return (
    <TouchableOpacity
      style={yang_shi.song}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityLabel={`${playLabel} ${yin_yue.name}`}
      onPress={() => { onPress(yin_yue) }}
    >
      <Image url={yin_yue.meta.picUrl} style={yang_shi.songCover} />
      <View style={yang_shi.songInfo}>
        <Text size={15} numberOfLines={1}>{yin_yue.name}</Text>
        <Text size={12} numberOfLines={1} color={mutedColor} style={yang_shi.singer}>{yin_yue.singer || unknownArtist}</Text>
        {yuan_yin_wen_ben ? <Text size={11} numberOfLines={1} color={mutedColor} style={yang_shi.reason}>{yuan_yin_wen_ben}</Text> : null}
      </View>
      <TouchableOpacity
        style={yang_shi.dislike}
        accessibilityRole="button"
        accessibilityLabel={dislikeLabel}
        onPress={() => { onDislike(tiao_mu) }}
      >
        <Icon name="close" size={12} color={mutedColor} />
      </TouchableOpacity>
      <PlayIndicatorIcon musicId={yin_yue.id} color={textColor} />
    </TouchableOpacity>
  )
})

const FavoriteSongRow = memo(({
  music: ge_qu,
  index: suo_yin,
  mutedColor,
  textColor,
  unknownArtist,
  playLabel,
  onPress,
}: {
  music: LX.Music.MusicInfo
  index: number
  mutedColor: string
  textColor: string
  unknownArtist: string
  playLabel: string
  onPress: (music: LX.Music.MusicInfo, index: number) => void
}) => (
  <TouchableOpacity
    style={yang_shi.song}
    activeOpacity={0.7}
    accessibilityRole="button"
    accessibilityLabel={`${playLabel} ${ge_qu.name}`}
    onPress={() => { onPress(ge_qu, suo_yin) }}
  >
    <Image url={ge_qu.meta.picUrl} style={yang_shi.songCover} />
    <View style={yang_shi.songInfo}>
      <Text size={16} numberOfLines={1}>{ge_qu.name}</Text>
      <Text size={12} numberOfLines={1} color={mutedColor} style={yang_shi.singer}>{ge_qu.singer || unknownArtist}</Text>
    </View>
    <PlayIndicatorIcon musicId={ge_qu.id} color={textColor} />
  </TouchableOpacity>
))

const RecommendedPlaylistCard = memo(({
  item: tiao_mu,
  mutedColor,
  onPress,
}: {
  item: ListInfoItem
  mutedColor: string
  onPress: (item: ListInfoItem) => void
}) => (
  <TouchableOpacity
    style={yang_shi.playlist}
    activeOpacity={0.75}
    accessibilityRole="button"
    accessibilityLabel={tiao_mu.name}
    onPress={() => { onPress(tiao_mu) }}
  >
    <Image url={tiao_mu.img} style={yang_shi.playlistCover} />
    <Text size={15} numberOfLines={2} style={yang_shi.playlistName}>{tiao_mu.name}</Text>
    {tiao_mu.author ? <Text size={11} numberOfLines={1} color={mutedColor}>{tiao_mu.author}</Text> : null}
  </TouchableOpacity>
))

const GeDanJianGe = () => <View style={yang_shi.playlistGap} />

const an_pai_kong_xian_zhi_xing = (ren_wu: () => void, li_ji_zhi_xing: boolean, yan_chi_ms = 0) => {
  let yi_zhi_xing = false
  let yi_qu_xiao = false
  let ding_shi_qi: ReturnType<typeof setTimeout> | null = null
  let jiao_hu_ren_wu: { cancel: () => void } | null = null
  const zhi_xing = () => {
    if (yi_zhi_xing || yi_qu_xiao) return
    yi_zhi_xing = true
    if (ding_shi_qi != null) {
      clearTimeout(ding_shi_qi)
      ding_shi_qi = null
    }
    ren_wu()
  }
  if (li_ji_zhi_xing) {
    if (yan_chi_ms > 0) {
      ding_shi_qi = setTimeout(zhi_xing, yan_chi_ms)
      return () => {
        yi_qu_xiao = true
        if (ding_shi_qi != null) {
          clearTimeout(ding_shi_qi)
          ding_shi_qi = null
        }
      }
    }
    ren_wu()
    return () => {}
  }
  if (yan_chi_ms > 0) {
    ding_shi_qi = setTimeout(() => {
      ding_shi_qi = null
      if (yi_qu_xiao) return
      jiao_hu_ren_wu = InteractionManager.runAfterInteractions(zhi_xing)
      if (!yi_zhi_xing) ding_shi_qi = setTimeout(zhi_xing, 120)
    }, yan_chi_ms)
  } else {
    jiao_hu_ren_wu = InteractionManager.runAfterInteractions(zhi_xing)
    if (!yi_zhi_xing) ding_shi_qi = setTimeout(zhi_xing, 120)
  }
  return () => {
    yi_qu_xiao = true
    jiao_hu_ren_wu?.cancel()
    if (ding_shi_qi != null) {
      clearTimeout(ding_shi_qi)
      ding_shi_qi = null
    }
  }
}

export default ({ refreshKey: shua_xin_jian_ming, onRefreshComplete: xiang_ying_shua_xin_wan_cheng }: ListeningHomeProps) => {
  const yan_se_zu = getDesignTokens(useTheme())
  const fan_yi = useI18n()
  const { width: chuang_kou_kuan_du } = useWindowDimensions()
  const [chu_shi_jiu_xu, ji_he_chu_shi_jiu_xu] = useState(false)
  const [ge_dan_lie_biao, ji_he_ge_dan_lie_biao] = useState<ListInfoItem[]>([])
  const [zhuang_tai, ji_he_zhuang_tai] = useState<'loading' | 'ready' | 'error'>('loading')
  const [ge_qu_lie_biao, ji_he_ge_qu_lie_biao] = useState<LX.Music.MusicInfo[]>([])
  const [zui_jin, ji_he_zui_jin] = useState<RecentTrack[]>([])
  const [tui_jian_tiao_mu_zu, ji_he_tui_jian_tiao_mu_zu] = useState<RecommendedTrack[]>([])
  const tui_jian_lie_biao = useMemo(() => tui_jian_tiao_mu_zu.map(tiao_mu_9 => tiao_mu_9.music), [tui_jian_tiao_mu_zu])
  useEffect(() => {
    updateHomeWidgetRecommendationArtwork(tui_jian_lie_biao[0]?.meta?.picUrl)
  }, [tui_jian_lie_biao])
  const [shou_cang_biao_shi_zu, ji_he_shou_cang_biao_shi_zu] = useState<string[]>([])
  const [tui_jian_mo_shi, ji_he_tui_jian_mo_shi] = useState<RecommendationMode>('balanced')
  const [bu_xi_huan_gui_ze_jian, ji_he_bu_xi_huan_gui_ze_jian] = useState('')
  const [bo_fang_zhong_quan_bu, ji_he_bo_fang_zhong_quan_bu] = useState(false)
  const [tui_jian_zhuang_tai, ji_he_tui_jian_zhuang_tai] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle')

  const zui_jin_yin_yong = useRef<RecentTrack[]>([])
  const shou_cang_lie_biao_yin_yong = useRef<LX.Music.MusicInfo[]>([])
  const shou_cang_biao_shi_zu_yin_yong = useRef<string[]>([])
  const bian_liang_feedback_yin_yong = useRef<Awaited<ReturnType<typeof getRecommendationFeedback>> | null>(null)
  const bu_xi_huan_gui_ze_yin_yong = useRef<string[]>([])
  const bo_fang_quan_bu_deng_dai_zhong_yin_yong = useRef(false)
  const tui_jian_li_shi_yin_yong = useRef(new Set<string>())
  const ge_dan_li_shi_yin_yong = useRef(new Set<string>())
  const ben_ci_bu_xi_huan_biao_shi_yin_yong = useRef(new Set<string>())
  const tui_jian_qing_qiu_dai_ci_yin_yong = useRef(0)
  const ge_dan_qing_qiu_dai_ci_yin_yong = useRef(0)
  const shang_ci_hui_ding_shua_xin_jian_yin_yong = useRef(0)
  const ge_qu_lie_biao_gun_dong_yin_yong = useRef<FlatList<RecommendedTrack[]>>(null)

  const tui_jian_lai_yuan = useMemo(() => getRecommendationSource(zui_jin), [zui_jin])
  const lie_biao_shi = LIST_IDS.LOVE
  const hua_xiang = useMemo(() => buildListeningProfile(zui_jin), [zui_jin])
  const tui_jian_ming = useMemo(() => getRecommendationProfileKey(zui_jin), [zui_jin])
  const shou_cang_jian_ming = useMemo(() => shou_cang_biao_shi_zu.join('|'), [shou_cang_biao_shi_zu])
  const ge_qu_ye_shu = useMemo(() => {
    const ye_shu: RecommendedTrack[][] = []
    for (let suo_yin_3 = 0; suo_yin_3 < tui_jian_tiao_mu_zu.length; suo_yin_3 += 3) ye_shu.push(tui_jian_tiao_mu_zu.slice(suo_yin_3, suo_yin_3 + 3))
    return ye_shu
  }, [tui_jian_tiao_mu_zu])
  const ge_qu_ye_ma_kuan_du = Math.max(240, chuang_kou_kuan_du - 36 - 30)
  const bian_liang_language_biao_shi = getTopLanguage(hua_xiang)
  const bian_liang_language_biao_qian = bian_liang_language_biao_shi == 'zh' ? fan_yi('ui_recommend_language_zh') : bian_liang_language_biao_shi == 'yue' ? fan_yi('ui_recommend_language_yue') : bian_liang_language_biao_shi == 'en' ? fan_yi('ui_recommend_language_en') : bian_liang_language_biao_shi == 'ja' ? fan_yi('ui_recommend_language_ja') : bian_liang_language_biao_shi == 'ko' ? fan_yi('ui_recommend_language_ko') : ''

  const wan_cheng_shua_xin = useCallback((bu_fen: 'catalog' | 'songs') => {
    if (shua_xin_jian_ming > 0) xiang_ying_shua_xin_wan_cheng(shua_xin_jian_ming, bu_fen)
  }, [shua_xin_jian_ming, xiang_ying_shua_xin_wan_cheng])

  // 合并一次性加载首屏全部本地快照，避免 recent / feedback / favorites 分散返回触发多轮全网推荐风暴
  useEffect(() => {
    let ji_huo = true
    let zui_jin_ban_ben = 0
    let fan_kui_ban_ben = 0
    let shou_cang_ban_ben = 0
    const ying_yong_shou_cang = (shou_cang_lie_biao: LX.Music.MusicInfo[]) => {
      const biao_shi_zu = shou_cang_lie_biao.map(ge_qu_3 => ge_qu_3.id)
      shou_cang_lie_biao_yin_yong.current = shou_cang_lie_biao
      shou_cang_biao_shi_zu_yin_yong.current = biao_shi_zu
      ji_he_shou_cang_biao_shi_zu(biao_shi_zu)
      ji_he_ge_qu_lie_biao(shou_cang_lie_biao.slice(0, 6))
    }
    const ying_yong_fan_kui = (
      xia_yi_bian_liang_feedback: Awaited<ReturnType<typeof getRecommendationFeedback>> | null,
      gui_ze_wen_ben: string,
    ) => {
      bian_liang_feedback_yin_yong.current = xia_yi_bian_liang_feedback
      const mo_shi: RecommendationMode = xia_yi_bian_liang_feedback?.mode === 'taste' || xia_yi_bian_liang_feedback?.mode === 'discovery'
        ? xia_yi_bian_liang_feedback.mode
        : 'balanced'
      ji_he_tui_jian_mo_shi(mo_shi)
      const gui_ze_zu = gui_ze_wen_ben.split('\n').map(tiao_mu_8 => tiao_mu_8.trim()).filter(Boolean)
      bu_xi_huan_gui_ze_yin_yong.current = gui_ze_zu
      ji_he_bu_xi_huan_gui_ze_jian(gui_ze_zu.join('|'))
    }
    void Promise.allSettled([
      getRecentTracks(),
      getRecommendationFeedback(),
      getDislikeListRules(),
      getListMusics(LIST_IDS.LOVE),
    ]).then(([zui_jin_jie_guo, fan_kui_jie_guo, gui_ze_jie_guo, shou_cang_jie_guo]) => {
      if (!ji_huo) return
      if (zui_jin_ban_ben === 0) {
        const chu_shi_zui_jin = zui_jin_jie_guo.status === 'fulfilled' ? zui_jin_jie_guo.value : []
        zui_jin_yin_yong.current = chu_shi_zui_jin
        ji_he_zui_jin(chu_shi_zui_jin)
      }
      if (fan_kui_ban_ben === 0) {
        ying_yong_fan_kui(
          fan_kui_jie_guo.status === 'fulfilled' ? fan_kui_jie_guo.value : null,
          gui_ze_jie_guo.status === 'fulfilled' ? gui_ze_jie_guo.value : '',
        )
      }
      if (shou_cang_ban_ben === 0) {
        ying_yong_shou_cang(shou_cang_jie_guo.status === 'fulfilled' ? shou_cang_jie_guo.value : [])
      }
      ji_he_chu_shi_jiu_xu(true)
    })

    const jia_zai_zui_jin = () => {
      const dang_qian_ban_ben = ++zui_jin_ban_ben
      void getRecentTracks().then(tiao_mu_zu_4 => {
        if (!ji_huo || dang_qian_ban_ben != zui_jin_ban_ben) return
        zui_jin_yin_yong.current = tiao_mu_zu_4
        ji_he_zui_jin(tiao_mu_zu_4)
      }).catch(() => undefined)
    }
    const jia_zai_fan_kui = () => {
      const dang_qian_ban_ben = ++fan_kui_ban_ben
      void Promise.all([getRecommendationFeedback(), getDislikeListRules()]).then(([xia_yi_bian_liang_feedback, gui_ze_zu]) => {
        if (!ji_huo || dang_qian_ban_ben != fan_kui_ban_ben) return
        ying_yong_fan_kui(xia_yi_bian_liang_feedback, gui_ze_zu)
      }).catch(() => undefined)
    }
    const jia_zai_shou_cang = () => {
      const dang_qian_ban_ben = ++shou_cang_ban_ben
      void getListMusics(LIST_IDS.LOVE).then(shou_cang_lie_biao => {
        if (!ji_huo || dang_qian_ban_ben != shou_cang_ban_ben) return
        ying_yong_shou_cang(shou_cang_lie_biao)
      }).catch(() => {
        if (!ji_huo || dang_qian_ban_ben != shou_cang_ban_ben) return
        ying_yong_shou_cang([])
      })
    }
    const geng_xin_lie_biao = (biao_shi_zu: string[]) => {
      if (biao_shi_zu.includes(LIST_IDS.LOVE) || biao_shi_zu.includes(LIST_IDS.DEFAULT)) jia_zai_shou_cang()
    }
    const qu_ku_jian_ting = DeviceEventEmitter.addListener(LIBRARY_EVENT, jia_zai_zui_jin)
    const fan_kui_jian_ting = DeviceEventEmitter.addListener(RECOMMENDATION_FEEDBACK_EVENT, jia_zai_fan_kui)
    global.app_event.on('myListMusicUpdate', geng_xin_lie_biao)
    return () => {
      ji_huo = false
      qu_ku_jian_ting.remove()
      fan_kui_jian_ting.remove()
      global.app_event.off('myListMusicUpdate', geng_xin_lie_biao)
    }
  }, [])

  useEffect(() => {
    tui_jian_li_shi_yin_yong.current.clear()
    ge_dan_li_shi_yin_yong.current.clear()
  }, [tui_jian_ming, shou_cang_jian_ming, tui_jian_lai_yuan, tui_jian_mo_shi, bu_xi_huan_gui_ze_jian])

  useEffect(() => {
    if (!chu_shi_jiu_xu) return
    let ji_huo_4 = true
    const dang_qian_dai_ci = ++ge_dan_qing_qiu_dai_ci_yin_yong.current
    ji_he_zhuang_tai('loading')
    const qu_xiao_diao_du = an_pai_kong_xian_zhi_xing(() => {
      void (async() => {
        const ye_ma_3 = shua_xin_jian_ming ? shua_xin_jian_ming % 5 + 1 : 1
        const xuan_xiang = {
          favorites: shou_cang_lie_biao_yin_yong.current,
          feedback: bian_liang_feedback_yin_yong.current ?? undefined,
          mode: tui_jian_mo_shi,
          dislikeRules: bu_xi_huan_gui_ze_yin_yong.current,
          now: Date.now(),
        }
        let tiao_mu_zu_3 = await getRecommendedPlaylists(zui_jin_yin_yong.current, [...ge_dan_li_shi_yin_yong.current], ye_ma_3, xuan_xiang)
        if (!tiao_mu_zu_3.length && ge_dan_li_shi_yin_yong.current.size) {
          tiao_mu_zu_3 = await getRecommendedPlaylists(zui_jin_yin_yong.current, [], ye_ma_3, xuan_xiang)
          if (ji_huo_4 && dang_qian_dai_ci == ge_dan_qing_qiu_dai_ci_yin_yong.current && tiao_mu_zu_3.length) ge_dan_li_shi_yin_yong.current.clear()
        }
        if (!ji_huo_4 || dang_qian_dai_ci != ge_dan_qing_qiu_dai_ci_yin_yong.current) return
        for (const tiao_mu_7 of tiao_mu_zu_3) ge_dan_li_shi_yin_yong.current.add(`${tiao_mu_7.source}_${tiao_mu_7.id}`)
        ji_he_ge_dan_lie_biao(tiao_mu_zu_3)
        ji_he_zhuang_tai('ready')
      })().catch(() => {
        if (ji_huo_4 && dang_qian_dai_ci == ge_dan_qing_qiu_dai_ci_yin_yong.current) ji_he_zhuang_tai('error')
      }).finally(() => {
        if (ji_huo_4 && dang_qian_dai_ci == ge_dan_qing_qiu_dai_ci_yin_yong.current) wan_cheng_shua_xin('catalog')
      })
    }, shua_xin_jian_ming > 0, shua_xin_jian_ming > 0 ? 220 : 260)
    return () => {
      ji_huo_4 = false
      qu_xiao_diao_du()
    }
  }, [chu_shi_jiu_xu, tui_jian_ming, shou_cang_jian_ming, tui_jian_lai_yuan, tui_jian_mo_shi, bu_xi_huan_gui_ze_jian, shua_xin_jian_ming, wan_cheng_shua_xin])

  useEffect(() => {
    if (!chu_shi_jiu_xu) return
    let ji_huo_3 = true
    const dang_qian_dai_ci = ++tui_jian_qing_qiu_dai_ci_yin_yong.current
    ji_he_tui_jian_zhuang_tai('loading')
    const qu_xiao_diao_du = an_pai_kong_xian_zhi_xing(() => {
      const bian_liang_previously_bian_liang_shown = [...tui_jian_li_shi_yin_yong.current]
      const yi_bao_cun_biao_shi_zu = shou_cang_biao_shi_zu_yin_yong.current
      const ye_ma_2 = shua_xin_jian_ming ? shua_xin_jian_ming % 5 + 1 : 1
      const xuan_xiang = {
        favorites: shou_cang_lie_biao_yin_yong.current,
        feedback: bian_liang_feedback_yin_yong.current ?? undefined,
        mode: tui_jian_mo_shi,
        dislikeRules: bu_xi_huan_gui_ze_yin_yong.current,
        now: Date.now(),
      }
      void (async() => {
        let tiao_mu_zu_2 = await getRecommendedSongs(zui_jin_yin_yong.current, tui_jian_lai_yuan, [...yi_bao_cun_biao_shi_zu, ...bian_liang_previously_bian_liang_shown], ye_ma_2, xuan_xiang)
        if (!tiao_mu_zu_2.length && bian_liang_previously_bian_liang_shown.length) {
          tiao_mu_zu_2 = await getRecommendedSongs(zui_jin_yin_yong.current, tui_jian_lai_yuan, yi_bao_cun_biao_shi_zu, ye_ma_2, xuan_xiang)
          if (ji_huo_3 && dang_qian_dai_ci == tui_jian_qing_qiu_dai_ci_yin_yong.current && tiao_mu_zu_2.length) tui_jian_li_shi_yin_yong.current.clear()
        }
        if (!ji_huo_3 || dang_qian_dai_ci != tui_jian_qing_qiu_dai_ci_yin_yong.current) return
        const yi_ping_bi_ji_he = new Set<string>([
          ...ben_ci_bu_xi_huan_biao_shi_yin_yong.current,
          ...(bian_liang_feedback_yin_yong.current?.dislikedTrackIds ?? []),
        ])
        const guo_lv_hou_tiao_mu = tiao_mu_zu_2.filter(hou_xuan_3 => !yi_ping_bi_ji_he.has(hou_xuan_3.music.id))
        for (const tiao_mu_6 of guo_lv_hou_tiao_mu) tui_jian_li_shi_yin_yong.current.add(tiao_mu_6.music.id)
        ji_he_tui_jian_tiao_mu_zu(guo_lv_hou_tiao_mu.slice(0, MAX_RECOMMENDED_SONGS))
        if (shua_xin_jian_ming > shang_ci_hui_ding_shua_xin_jian_yin_yong.current) {
          shang_ci_hui_ding_shua_xin_jian_yin_yong.current = shua_xin_jian_ming
          ge_qu_lie_biao_gun_dong_yin_yong.current?.scrollToOffset({ offset: 0, animated: false })
        }
        ji_he_tui_jian_zhuang_tai('ready')
      })().catch(() => {
        if (ji_huo_3 && dang_qian_dai_ci == tui_jian_qing_qiu_dai_ci_yin_yong.current) ji_he_tui_jian_zhuang_tai('error')
      }).finally(() => {
        if (ji_huo_3 && dang_qian_dai_ci == tui_jian_qing_qiu_dai_ci_yin_yong.current) wan_cheng_shua_xin('songs')
      })
    }, shua_xin_jian_ming > 0)
    return () => {
      ji_huo_3 = false
      qu_xiao_diao_du()
    }
  }, [chu_shi_jiu_xu, tui_jian_ming, shou_cang_jian_ming, tui_jian_lai_yuan, tui_jian_mo_shi, bu_xi_huan_gui_ze_jian, shua_xin_jian_ming, wan_cheng_shua_xin])

  const da_kai_ge_dan = useCallback((tiao_mu_5: ListInfoItem) => {
    navigations.pushSonglistDetailScreen(commonState.componentIds.home!, tiao_mu_5)
  }, [])
  const bo_fang = useCallback((ge_qu_2: LX.Music.MusicInfo, suo_yin_2: number) => {
    if (playerState.musicInfo.id == ge_qu_2.id) togglePlay()
    else void playList(lie_biao_shi, suo_yin_2)
  }, [lie_biao_shi])
  const bo_fang_tui_jian_dan_qu = useCallback((yin_yue: LX.Music.MusicInfo) => {
    if (playerState.musicInfo.id == yin_yue.id) togglePlay()
    else void playLibraryMusic(yin_yue)
  }, [])
  const ge_shi_hua_tui_jian_yuan_yin = useCallback((tiao_mu_2: RecommendedTrack) => {
    return tiao_mu_2.reasonText ?? (tiao_mu_2.reasons.length ? tiao_mu_2.reasons.map(yuan_yin => fan_yi(yuan_yin)).join(' · ') : undefined)
  }, [fan_yi])
  const bo_fang_yi_tui_jian_ge_qu_lie_biao = useCallback(async() => {
    if (!tui_jian_lie_biao.length || bo_fang_quan_bu_deng_dai_zhong_yin_yong.current) return
    bo_fang_quan_bu_deng_dai_zhong_yin_yong.current = true
    ji_he_bo_fang_zhong_quan_bu(true)
    try {
      await startRecommendedSongs(tui_jian_lie_biao)
    } catch {
      toast(fan_yi('ui_recommend_play_error'))
    } finally {
      bo_fang_quan_bu_deng_dai_zhong_yin_yong.current = false
      ji_he_bo_fang_zhong_quan_bu(false)
    }
  }, [tui_jian_lie_biao, fan_yi])
  const bo_fang_bian_liang_private_man = useCallback(async() => {
    if (bo_fang_quan_bu_deng_dai_zhong_yin_yong.current) return
    bo_fang_quan_bu_deng_dai_zhong_yin_yong.current = true
    ji_he_bo_fang_zhong_quan_bu(true)
    try {
      const tiao_mu_zu = await getPrivateFMRecommendations(zui_jin_yin_yong.current, tui_jian_lai_yuan, {
        favorites: shou_cang_lie_biao_yin_yong.current,
        feedback: bian_liang_feedback_yin_yong.current ?? undefined,
        mode: tui_jian_mo_shi,
        dislikeRules: bu_xi_huan_gui_ze_yin_yong.current,
        now: Date.now(),
        limit: MAX_RECOMMENDED_SONGS,
      })
      const yi_qi_shi = await playPrivateFM(tiao_mu_zu.map(tiao_mu_4 => tiao_mu_4.music))
      if (!yi_qi_shi) toast(fan_yi('ui_recommend_fm_error'))
    } catch {
      toast(fan_yi('ui_recommend_fm_error'))
    } finally {
      bo_fang_quan_bu_deng_dai_zhong_yin_yong.current = false
      ji_he_bo_fang_zhong_quan_bu(false)
    }
  }, [tui_jian_lai_yuan, tui_jian_mo_shi, fan_yi])
  const bian_geng_tui_jian_mo_shi = useCallback((mo_shi_2: RecommendationMode) => {
    if (mo_shi_2 == tui_jian_mo_shi) return
    tui_jian_li_shi_yin_yong.current.clear()
    ge_dan_li_shi_yin_yong.current.clear()
    ji_he_tui_jian_mo_shi(mo_shi_2)
    void recordRecommendationFeedbackAction({ type: 'set_mode', mode: mo_shi_2 }).catch(() => undefined)
  }, [tui_jian_mo_shi])
  const bu_xi_huan_tui_jian = useCallback((tiao_mu_3: RecommendedTrack) => {
    ben_ci_bu_xi_huan_biao_shi_yin_yong.current.add(tiao_mu_3.music.id)
    void recordRecommendationFeedbackAction({ type: 'dislike_track', track: tiao_mu_3.music as unknown as any }).catch(() => undefined)
    ji_he_tui_jian_tiao_mu_zu(dang_qian => dang_qian.filter(hou_xuan_2 => hou_xuan_2.music.id != tiao_mu_3.music.id))
    toast(fan_yi('ui_recommend_disliked_toast'))
  }, [fan_yi])

  const wei_zhi_ge_shou = fan_yi('ui_unknown_artist')
  const bu_xi_huan_biao_qian = fan_yi('ui_recommend_dislike')
  const bo_fang_biao_qian = fan_yi('ui_play')

  const xuan_ran_tui_jian_ge_qu_ye = useCallback(({ item: ye_ma }: { item: RecommendedTrack[] }) => (
    <View style={{ width: ge_qu_ye_ma_kuan_du }}>
      {ye_ma.map(tiao_mu_2 => (
        <RecommendedSongRow
          key={tiao_mu_2.music.id}
          item={tiao_mu_2}
          mutedColor={yan_se_zu.muted}
          textColor={yan_se_zu.text}
          unknownArtist={wei_zhi_ge_shou}
          dislikeLabel={bu_xi_huan_biao_qian}
          playLabel={bo_fang_biao_qian}
          onPress={bo_fang_tui_jian_dan_qu}
          onDislike={bu_xi_huan_tui_jian}
          formatReason={ge_shi_hua_tui_jian_yuan_yin}
        />
      ))}
    </View>
  ), [ge_qu_ye_ma_kuan_du, yan_se_zu.muted, yan_se_zu.text, wei_zhi_ge_shou, bu_xi_huan_biao_qian, bo_fang_biao_qian, bo_fang_tui_jian_dan_qu, bu_xi_huan_tui_jian, ge_shi_hua_tui_jian_yuan_yin])

  const huo_qu_tui_jian_ye_bu_ju = useCallback((_: ArrayLike<RecommendedTrack[]> | null | undefined, suo_yin_4: number) => ({
    length: ge_qu_ye_ma_kuan_du,
    offset: ge_qu_ye_ma_kuan_du * suo_yin_4,
    index: suo_yin_4,
  }), [ge_qu_ye_ma_kuan_du])

  const xuan_ran_tui_jian_ge_dan = useCallback(({ item: tiao_mu }: { item: ListInfoItem }) => (
    <RecommendedPlaylistCard item={tiao_mu} mutedColor={yan_se_zu.muted} onPress={da_kai_ge_dan} />
  ), [yan_se_zu.muted, da_kai_ge_dan])

  const huo_qu_ge_dan_bu_ju = useCallback((_: ArrayLike<ListInfoItem> | null | undefined, suo_yin_5: number) => ({
    length: 144,
    offset: 18 + 156 * suo_yin_5,
    index: suo_yin_5,
  }), [])

  return (
    <View style={yang_shi.container}>
      <View style={yang_shi.sectionHead}>
        <Text size={19} style={yang_shi.heading}>{bian_liang_language_biao_qian ? fan_yi('ui_recommend_songs_language', { language: bian_liang_language_biao_qian }) : fan_yi('ui_recommend_songs')}</Text>
        <TouchableOpacity style={[yang_shi.playAll, !tui_jian_lie_biao.length || bo_fang_zhong_quan_bu ? yang_shi.playAllDisabled : null]} accessibilityRole="button"
          accessibilityLabel={fan_yi('play_all')} accessibilityState={{ disabled: !tui_jian_lie_biao.length || bo_fang_zhong_quan_bu, busy: bo_fang_zhong_quan_bu }}
          disabled={!tui_jian_lie_biao.length || bo_fang_zhong_quan_bu} onPress={() => { void bo_fang_yi_tui_jian_ge_qu_lie_biao() }}>
          <Icon name="play" size={13} color={yan_se_zu.text} />
          <Text size={12} color={yan_se_zu.text}>{fan_yi('play_all')}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[yang_shi.playAll, bo_fang_zhong_quan_bu ? yang_shi.playAllDisabled : null]} accessibilityRole="button"
          accessibilityLabel={fan_yi('ui_recommend_private_fm')} accessibilityState={{ disabled: bo_fang_zhong_quan_bu, busy: bo_fang_zhong_quan_bu }}
          disabled={bo_fang_zhong_quan_bu} onPress={() => { void bo_fang_bian_liang_private_man() }}>
          <Icon name="play" size={13} color={yan_se_zu.text} />
          <Text size={12} color={yan_se_zu.text}>{fan_yi('ui_recommend_private_fm')}</Text>
        </TouchableOpacity>
      </View>
      <View style={yang_shi.modeRow}>
        {(['taste', 'balanced', 'discovery'] as const).map(mo_shi => {
          const ji_huo = tui_jian_mo_shi == mo_shi
          const biao_qian = mo_shi == 'taste'
            ? fan_yi('ui_recommend_mode_taste')
            : mo_shi == 'discovery'
              ? fan_yi('ui_recommend_mode_discovery')
              : fan_yi('ui_recommend_mode_balanced')
          return (
            <TouchableOpacity
              key={mo_shi}
              style={[yang_shi.modePill, { borderColor: ji_huo ? yan_se_zu.accent : yan_se_zu.border, backgroundColor: ji_huo ? yan_se_zu.accent : 'transparent' }]}
              accessibilityRole="button"
              accessibilityState={{ selected: ji_huo }}
              onPress={() => { bian_geng_tui_jian_mo_shi(mo_shi) }}
            >
              <Text size={12} color={ji_huo ? yan_se_zu.onAccent : yan_se_zu.muted}>{biao_qian}</Text>
            </TouchableOpacity>
          )
        })}
      </View>
      {ge_qu_ye_shu.length ? (
        <FlatList
          ref={ge_qu_lie_biao_gun_dong_yin_yong}
          data={ge_qu_ye_shu}
          horizontal
          showsHorizontalScrollIndicator={false}
          snapToInterval={ge_qu_ye_ma_kuan_du}
          snapToAlignment="start"
          decelerationRate="fast"
          disableIntervalMomentum
          initialNumToRender={2}
          maxToRenderPerBatch={2}
          windowSize={3}
          getItemLayout={huo_qu_tui_jian_ye_bu_ju}
          keyExtractor={(_, ye_ma_suo_yin) => `recommendation-page-${ye_ma_suo_yin}`}
          renderItem={xuan_ran_tui_jian_ge_qu_ye}
        />
      ) : (
        <View style={yang_shi.recommendationState}>
          <Text size={13} color={yan_se_zu.muted}>
            {tui_jian_zhuang_tai == 'loading' ? fan_yi('ui_recommend_loading') : tui_jian_zhuang_tai == 'error' ? fan_yi('ui_recommend_error') : zui_jin.length ? fan_yi('ui_recommend_empty') : fan_yi('ui_recommend_start_listening')}
          </Text>
        </View>
      )}
      <View style={yang_shi.sectionHead}>
        <Text size={19} style={yang_shi.heading}>{fan_yi('ui_recommended_playlists')}</Text>
        <TouchableOpacity style={yang_shi.more} accessibilityRole="button" onPress={() => { setNavActiveId('nav_songlist') }}>
          <Text size={12} color={yan_se_zu.muted}>{fan_yi('ui_browse_all')}</Text>
          <Icon name="chevron-right" size={10} color={yan_se_zu.muted} />
        </TouchableOpacity>
      </View>
      {ge_dan_lie_biao.length ? (
        <FlatList
          data={ge_dan_lie_biao}
          horizontal
          showsHorizontalScrollIndicator={false}
          style={yang_shi.rail}
          contentContainerStyle={yang_shi.railContent}
          ItemSeparatorComponent={GeDanJianGe}
          initialNumToRender={4}
          maxToRenderPerBatch={3}
          windowSize={3}
          getItemLayout={huo_qu_ge_dan_bu_ju}
          keyExtractor={tiao_mu => `${tiao_mu.source}_${tiao_mu.id}`}
          renderItem={xuan_ran_tui_jian_ge_dan}
        />
      ) : (
        <View style={yang_shi.catalogState}>
          <Text size={13} color={yan_se_zu.muted}>{fan_yi(zhuang_tai == 'loading' ? 'ui_catalog_loading' : zhuang_tai == 'error' ? 'ui_catalog_error' : 'ui_catalog_empty')}</Text>
        </View>
      )}
      <View style={[yang_shi.sectionHead, yang_shi.libraryHead]}>
        <Text size={19} style={yang_shi.heading}>{fan_yi('ui_favorite_songs')}</Text>
        <TouchableOpacity style={yang_shi.more} accessibilityRole="button" onPress={() => { setNavActiveId('nav_love') }}>
          <Text size={12} color={yan_se_zu.muted}>{fan_yi('ui_browse_all')}</Text>
          <Icon name="chevron-right" size={10} color={yan_se_zu.muted} />
        </TouchableOpacity>
      </View>
      {ge_qu_lie_biao.length ? ge_qu_lie_biao.map((ge_qu, suo_yin) => (
        <FavoriteSongRow
          key={ge_qu.id}
          music={ge_qu}
          index={suo_yin}
          mutedColor={yan_se_zu.muted}
          textColor={yan_se_zu.text}
          unknownArtist={wei_zhi_ge_shou}
          playLabel={bo_fang_biao_qian}
          onPress={bo_fang}
        />
      )) : <Text size={13} color={yan_se_zu.muted} style={yang_shi.empty}>{fan_yi('ui_library_empty')}</Text>}
    </View>
  )
}

const yang_shi = createStyle({
  container: { paddingTop: 12, paddingBottom: 24 },
  sectionHead: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  heading: { fontWeight: '500', flexShrink: 1 },
  playAll: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 8 },
  playAllDisabled: { opacity: 0.45 },
  modeRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  modePill: { minHeight: 30, paddingHorizontal: 12, borderRadius: 15, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  more: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 6 },
  rail: { marginHorizontal: -18, marginTop: 8 },
  railContent: { paddingHorizontal: 18 },
  playlistGap: { width: 12 },
  playlist: { width: 144 },
  playlistCover: { width: 144, height: 160, borderRadius: 4 },
  playlistName: { lineHeight: 21, marginTop: 9, marginBottom: 4 },
  catalogState: { minHeight: 92, justifyContent: 'center', alignItems: 'flex-start' },
  libraryHead: { marginTop: 26, marginBottom: 10 },
  song: { minHeight: 66, flexDirection: 'row', alignItems: 'center', paddingVertical: 7 },
  songCover: { width: 48, height: 48, borderRadius: 4 },
  songInfo: { flex: 1, paddingLeft: 12, paddingRight: 6 },
  singer: { marginTop: 3 },
  reason: { marginTop: 3 },
  dislike: { width: 28, height: 40, alignItems: 'center', justifyContent: 'center' },
  playTarget: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  recommendationState: { minHeight: 92, justifyContent: 'center', alignItems: 'flex-start' },
  empty: { paddingTop: 10, paddingBottom: 24, lineHeight: 22 },
})

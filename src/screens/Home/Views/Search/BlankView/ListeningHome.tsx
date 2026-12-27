import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { DeviceEventEmitter, ScrollView, TouchableOpacity, useWindowDimensions, View } from 'react-native'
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

export default ({ refreshKey: shua_xin_jian_ming, onRefreshComplete: xiang_ying_shua_xin_wan_cheng }: ListeningHomeProps) => {
  const yan_se_zu = getDesignTokens(useTheme())
  const fan_yi = useI18n()
  const dang_qian_2 = usePlayerMusicInfo()
  const bo_fang_2 = usePlaybackState()
  const { width: chuang_kou_kuan_du } = useWindowDimensions()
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
  const [shou_cang_lie_biao_yi_jia_zai, ji_he_shou_cang_lie_biao_yi_jia_zai] = useState(false)
  const [shou_cang_lie_biao_2, ji_he_shou_cang_lie_biao] = useState<LX.Music.MusicInfo[]>([])
  const [bian_liang_feedback, ji_he_bian_liang_feedback] = useState<Awaited<ReturnType<typeof getRecommendationFeedback>> | null>(null)
  const tui_jian_mo_shi: RecommendationMode = bian_liang_feedback?.mode === 'taste' || bian_liang_feedback?.mode === 'discovery' ? bian_liang_feedback.mode : 'balanced'
  const [bu_xi_huan_gui_ze_zu, ji_he_bu_xi_huan_gui_ze_zu] = useState<string[]>([])
  const [bo_fang_zhong_quan_bu, ji_he_bo_fang_zhong_quan_bu] = useState(false)
  const [tui_jian_zhuang_tai, ji_he_tui_jian_zhuang_tai] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle')
  const tui_jian_lai_yuan = getRecommendationSource(zui_jin)
  const lie_biao_shi = LIST_IDS.LOVE
  const hua_xiang = useMemo(() => buildListeningProfile(zui_jin), [zui_jin])
  const yi_pai_hang_ge_dan_lie_biao = ge_dan_lie_biao
  const yi_pai_hang_ge_qu_lie_biao = useMemo(() => tui_jian_lie_biao.map(yin_yue_2 => ({ music: yin_yue_2 })), [tui_jian_lie_biao])
  const ge_qu_ye_shu = useMemo(() => {
    const ye_shu: Array<typeof yi_pai_hang_ge_qu_lie_biao> = []
    for (let suo_yin_3 = 0; suo_yin_3 < yi_pai_hang_ge_qu_lie_biao.length; suo_yin_3 += 3) ye_shu.push(yi_pai_hang_ge_qu_lie_biao.slice(suo_yin_3, suo_yin_3 + 3))
    return ye_shu
  }, [yi_pai_hang_ge_qu_lie_biao])
  const ge_qu_ye_ma_kuan_du = Math.max(240, chuang_kou_kuan_du - 36 - 30)
  const bian_liang_language_biao_shi = getTopLanguage(hua_xiang)
  const bian_liang_language_biao_qian = bian_liang_language_biao_shi == 'zh' ? fan_yi('ui_recommend_language_zh') : bian_liang_language_biao_shi == 'yue' ? fan_yi('ui_recommend_language_yue') : bian_liang_language_biao_shi == 'en' ? fan_yi('ui_recommend_language_en') : bian_liang_language_biao_shi == 'ja' ? fan_yi('ui_recommend_language_ja') : bian_liang_language_biao_shi == 'ko' ? fan_yi('ui_recommend_language_ko') : ''
  const zui_jin_yin_yong = useRef(zui_jin)
  const bo_fang_quan_bu_deng_dai_zhong_yin_yong = useRef(false)
  const tui_jian_li_shi_yin_yong = useRef(new Set<string>())
  const ge_dan_li_shi_yin_yong = useRef(new Set<string>())
  zui_jin_yin_yong.current = zui_jin
  const tui_jian_ming = getRecommendationProfileKey(zui_jin)
  const shou_cang_jian_ming = shou_cang_biao_shi_zu.join('|')
  const wan_cheng_shua_xin = useCallback((bu_fen: 'catalog' | 'songs') => {
    if (shua_xin_jian_ming > 0) xiang_ying_shua_xin_wan_cheng(shua_xin_jian_ming, bu_fen)
  }, [shua_xin_jian_ming, xiang_ying_shua_xin_wan_cheng])

  useEffect(() => {
    let ji_huo_6 = true
    const jia_zai_zui_jin = () => { void getRecentTracks().then(tiao_mu_zu_4 => { if (ji_huo_6) ji_he_zui_jin(tiao_mu_zu_4) }) }
    jia_zai_zui_jin()
    const jian_ting_qi_2 = DeviceEventEmitter.addListener(LIBRARY_EVENT, jia_zai_zui_jin)
    return () => { ji_huo_6 = false; jian_ting_qi_2.remove() }
  }, [])

  useEffect(() => {
    let ji_huo_5 = true
    const jia_zai_bian_liang_feedback = () => {
      void Promise.all([getRecommendationFeedback(), getDislikeListRules()]).then(([xia_yi_bian_liang_feedback, gui_ze_zu]) => {
        if (!ji_huo_5) return
        ji_he_bian_liang_feedback(xia_yi_bian_liang_feedback)
        ji_he_bu_xi_huan_gui_ze_zu(gui_ze_zu.split('\n').map(tiao_mu_8 => tiao_mu_8.trim()).filter(Boolean))
      }).catch(() => undefined)
    }
    jia_zai_bian_liang_feedback()
    const jian_ting_qi = DeviceEventEmitter.addListener(RECOMMENDATION_FEEDBACK_EVENT, jia_zai_bian_liang_feedback)
    return () => { ji_huo_5 = false; jian_ting_qi.remove() }
  }, [])

  useEffect(() => {
    tui_jian_li_shi_yin_yong.current.clear()
    ge_dan_li_shi_yin_yong.current.clear()
  }, [tui_jian_ming, shou_cang_jian_ming, tui_jian_lai_yuan, tui_jian_mo_shi, bian_liang_feedback?.updatedAt])

  useEffect(() => {
    let ji_huo_4 = true
    ji_he_zhuang_tai('loading')
    void (async() => {
      const ye_ma_3 = shua_xin_jian_ming ? shua_xin_jian_ming % 5 + 1 : 1
      let tiao_mu_zu_3 = await getRecommendedPlaylists(zui_jin_yin_yong.current, [...ge_dan_li_shi_yin_yong.current], ye_ma_3, { favorites: shou_cang_lie_biao_2, feedback: bian_liang_feedback ?? undefined, mode: tui_jian_mo_shi, dislikeRules: bu_xi_huan_gui_ze_zu, now: Date.now() })
      if (!tiao_mu_zu_3.length && ge_dan_li_shi_yin_yong.current.size) {
        tiao_mu_zu_3 = await getRecommendedPlaylists(zui_jin_yin_yong.current, [], ye_ma_3, { favorites: shou_cang_lie_biao_2, feedback: bian_liang_feedback ?? undefined, mode: tui_jian_mo_shi, dislikeRules: bu_xi_huan_gui_ze_zu, now: Date.now() })
        if (ji_huo_4 && tiao_mu_zu_3.length) ge_dan_li_shi_yin_yong.current.clear()
      }
      if (!ji_huo_4) return
      for (const tiao_mu_7 of tiao_mu_zu_3) ge_dan_li_shi_yin_yong.current.add(`${tiao_mu_7.source}_${tiao_mu_7.id}`)
      ji_he_ge_dan_lie_biao(tiao_mu_zu_3)
      ji_he_zhuang_tai('ready')
    })().catch(() => { if (ji_huo_4) ji_he_zhuang_tai('error') }).finally(() => { if (ji_huo_4) wan_cheng_shua_xin('catalog') })
    return () => { ji_huo_4 = false }
  }, [tui_jian_ming, tui_jian_lai_yuan, tui_jian_mo_shi, shua_xin_jian_ming, wan_cheng_shua_xin, shou_cang_lie_biao_2, bian_liang_feedback, bu_xi_huan_gui_ze_zu])

  useEffect(() => {
    let ji_huo_3 = true
    ji_he_tui_jian_zhuang_tai('loading')
    if (!shou_cang_lie_biao_yi_jia_zai) return () => { ji_huo_3 = false }
    const bian_liang_previously_bian_liang_shown = [...tui_jian_li_shi_yin_yong.current]
    const yi_bao_cun_biao_shi_zu = shou_cang_biao_shi_zu
    const ye_ma_2 = shua_xin_jian_ming ? shua_xin_jian_ming % 5 + 1 : 1
    void (async() => {
      let tiao_mu_zu_2 = await getRecommendedSongs(zui_jin_yin_yong.current, tui_jian_lai_yuan, [...yi_bao_cun_biao_shi_zu, ...bian_liang_previously_bian_liang_shown], ye_ma_2, { favorites: shou_cang_lie_biao_2, feedback: bian_liang_feedback ?? undefined, mode: tui_jian_mo_shi, dislikeRules: bu_xi_huan_gui_ze_zu, now: Date.now() })
      if (!tiao_mu_zu_2.length && bian_liang_previously_bian_liang_shown.length) {
        tiao_mu_zu_2 = await getRecommendedSongs(zui_jin_yin_yong.current, tui_jian_lai_yuan, yi_bao_cun_biao_shi_zu, ye_ma_2, { favorites: shou_cang_lie_biao_2, feedback: bian_liang_feedback ?? undefined, mode: tui_jian_mo_shi, dislikeRules: bu_xi_huan_gui_ze_zu, now: Date.now() })
        if (tiao_mu_zu_2.length) tui_jian_li_shi_yin_yong.current.clear()
      }
      if (!ji_huo_3) return
      const xia_yi_tui_jian_lie_biao = tiao_mu_zu_2
      for (const tiao_mu_6 of xia_yi_tui_jian_lie_biao) tui_jian_li_shi_yin_yong.current.add(tiao_mu_6.music.id)
      ji_he_tui_jian_tiao_mu_zu(xia_yi_tui_jian_lie_biao.slice(0, MAX_RECOMMENDED_SONGS))
      ji_he_tui_jian_zhuang_tai('ready')
    })().catch(() => { if (ji_huo_3) ji_he_tui_jian_zhuang_tai('error') }).finally(() => { if (ji_huo_3) wan_cheng_shua_xin('songs') })
    return () => { ji_huo_3 = false }
  }, [tui_jian_ming, shou_cang_jian_ming, shou_cang_biao_shi_zu, shou_cang_lie_biao_yi_jia_zai, tui_jian_lai_yuan, tui_jian_mo_shi, shua_xin_jian_ming, wan_cheng_shua_xin, shou_cang_lie_biao_2, bian_liang_feedback, bu_xi_huan_gui_ze_zu])

  useEffect(() => {
    let ji_huo_2 = true
    const jia_zai = () => {
      void getListMusics(LIST_IDS.LOVE).then(shou_cang_lie_biao => {
        if (!ji_huo_2) return
        ji_he_shou_cang_lie_biao(shou_cang_lie_biao)
        ji_he_shou_cang_biao_shi_zu(shou_cang_lie_biao.map(ge_qu_3 => ge_qu_3.id))
        ji_he_ge_qu_lie_biao([...shou_cang_lie_biao].slice(0, 6))
        ji_he_shou_cang_lie_biao_yi_jia_zai(true)
      }).catch(() => {
        if (!ji_huo_2) return
        ji_he_ge_qu_lie_biao([])
        ji_he_shou_cang_biao_shi_zu([])
        ji_he_shou_cang_lie_biao_yi_jia_zai(true)
      })
    }
    const geng_xin = (biao_shi_zu: string[]) => { if (biao_shi_zu.includes(LIST_IDS.LOVE) || biao_shi_zu.includes(LIST_IDS.DEFAULT)) jia_zai() }
    jia_zai()
    global.app_event.on('myListMusicUpdate', geng_xin)
    return () => { ji_huo_2 = false; global.app_event.off('myListMusicUpdate', geng_xin) }
  }, [])

  const da_kai_ge_dan = (tiao_mu_5: ListInfoItem) => {
    navigations.pushSonglistDetailScreen(commonState.componentIds.home!, tiao_mu_5)
  }
  const bo_fang = (ge_qu_2: LX.Music.MusicInfo, suo_yin_2: number) => {
    if (dang_qian_2.id == ge_qu_2.id) togglePlay()
    else void playList(lie_biao_shi, suo_yin_2)
  }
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
      const tiao_mu_zu = await getPrivateFMRecommendations(zui_jin_yin_yong.current, tui_jian_lai_yuan, { favorites: shou_cang_lie_biao_2, feedback: bian_liang_feedback ?? undefined, mode: tui_jian_mo_shi, dislikeRules: bu_xi_huan_gui_ze_zu, now: Date.now(), limit: MAX_RECOMMENDED_SONGS })
      const yi_qi_shi = await playPrivateFM(tiao_mu_zu.map(tiao_mu_4 => tiao_mu_4.music))
      if (!yi_qi_shi) toast(fan_yi('ui_recommend_fm_error'))
    } catch {
      toast(fan_yi('ui_recommend_fm_error'))
    } finally {
      bo_fang_quan_bu_deng_dai_zhong_yin_yong.current = false
      ji_he_bo_fang_zhong_quan_bu(false)
    }
  }, [tui_jian_lai_yuan, tui_jian_mo_shi, shou_cang_lie_biao_2, bian_liang_feedback, bu_xi_huan_gui_ze_zu, fan_yi])
  const bian_geng_tui_jian_mo_shi = useCallback((mo_shi_2: RecommendationMode) => {
    if (mo_shi_2 == tui_jian_mo_shi) return
    tui_jian_li_shi_yin_yong.current.clear()
    ge_dan_li_shi_yin_yong.current.clear()
    void recordRecommendationFeedbackAction({ type: 'set_mode', mode: mo_shi_2 }).catch(() => undefined)
  }, [tui_jian_mo_shi])
  const bu_xi_huan_tui_jian = useCallback((tiao_mu_3: RecommendedTrack) => {
    void recordRecommendationFeedbackAction({ type: 'dislike_track', track: tiao_mu_3.music as unknown as any }).catch(() => undefined)
    ji_he_tui_jian_tiao_mu_zu(dang_qian => dang_qian.filter(hou_xuan_2 => hou_xuan_2.music.id != tiao_mu_3.music.id))
    toast(fan_yi('ui_recommend_disliked_toast'))
  }, [fan_yi])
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
        <ScrollView
          key={`song-recommendations-${shua_xin_jian_ming}`}
          horizontal
          showsHorizontalScrollIndicator={false}
          snapToInterval={ge_qu_ye_ma_kuan_du}
          snapToAlignment="start"
          decelerationRate="fast"
          disableIntervalMomentum
        >
          {ge_qu_ye_shu.map((ye_ma, ye_ma_suo_yin) => (
            <View key={`recommendation-page-${ye_ma_suo_yin}`} style={{ width: ge_qu_ye_ma_kuan_du }}>
              {ye_ma.map(({ music: yin_yue }) => {
                const tiao_mu_2 = tui_jian_tiao_mu_zu.find(hou_xuan => hou_xuan.music.id == yin_yue.id)
                const yuan_yin_wen_ben = tiao_mu_2?.reasonText ?? tiao_mu_2?.reasons.map(yuan_yin => fan_yi(yuan_yin)).join(' · ')
                return (
                <TouchableOpacity key={yin_yue.id} style={yang_shi.song} activeOpacity={0.7} accessibilityRole="button"
                  accessibilityLabel={`${fan_yi(dang_qian_2.id == yin_yue.id && bo_fang_2 == State.Playing ? 'ui_pause' : 'ui_play')} ${yin_yue.name}`}
                  onPress={() => { if (dang_qian_2.id == yin_yue.id) togglePlay(); else void playLibraryMusic(yin_yue) }}>
                  <Image url={yin_yue.meta.picUrl} style={yang_shi.songCover} />
                  <View style={yang_shi.songInfo}>
                    <Text size={15} numberOfLines={1}>{yin_yue.name}</Text>
                    <Text size={12} numberOfLines={1} color={yan_se_zu.muted} style={yang_shi.singer}>{yin_yue.singer || fan_yi('ui_unknown_artist')}</Text>
                    {yuan_yin_wen_ben ? <Text size={11} numberOfLines={1} color={yan_se_zu.muted} style={yang_shi.reason}>{yuan_yin_wen_ben}</Text> : null}
                  </View>
                  <TouchableOpacity style={yang_shi.dislike} accessibilityRole="button" accessibilityLabel={fan_yi('ui_recommend_dislike')}
                    onPress={() => { if (tiao_mu_2) bu_xi_huan_tui_jian(tiao_mu_2) }}>
                    <Icon name="close" size={12} color={yan_se_zu.muted} />
                  </TouchableOpacity>
                  <View style={yang_shi.playTarget}>
                    <Icon name={dang_qian_2.id == yin_yue.id && bo_fang_2 == State.Playing ? 'pause' : 'play'} size={17} color={yan_se_zu.text} />
                  </View>
                </TouchableOpacity>
                )
              })}
            </View>
          ))}
        </ScrollView>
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
      {yi_pai_hang_ge_dan_lie_biao.length ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={yang_shi.rail} contentContainerStyle={yang_shi.railContent}>
          {yi_pai_hang_ge_dan_lie_biao.map(tiao_mu => (
            <TouchableOpacity key={`${tiao_mu.source}_${tiao_mu.id}`} style={yang_shi.playlist} activeOpacity={0.75}
              accessibilityRole="button" accessibilityLabel={tiao_mu.name} onPress={() => { da_kai_ge_dan(tiao_mu) }}>
              <Image url={tiao_mu.img} style={yang_shi.playlistCover} />
              <Text size={15} numberOfLines={2} style={yang_shi.playlistName}>{tiao_mu.name}</Text>
              {tiao_mu.author ? <Text size={11} numberOfLines={1} color={yan_se_zu.muted}>{tiao_mu.author}</Text> : null}
            </TouchableOpacity>
          ))}
        </ScrollView>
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
        <TouchableOpacity key={ge_qu.id} style={yang_shi.song} activeOpacity={0.7} accessibilityRole="button"
          accessibilityLabel={`${fan_yi(dang_qian_2.id == ge_qu.id && bo_fang_2 == State.Playing ? 'ui_pause' : 'ui_play')} ${ge_qu.name}`}
          onPress={() => { bo_fang(ge_qu, suo_yin) }}>
          <Image url={ge_qu.meta.picUrl} style={yang_shi.songCover} />
          <View style={yang_shi.songInfo}>
            <Text size={16} numberOfLines={1}>{ge_qu.name}</Text>
            <Text size={12} numberOfLines={1} color={yan_se_zu.muted} style={yang_shi.singer}>{ge_qu.singer || fan_yi('ui_unknown_artist')}</Text>
          </View>
          <View style={yang_shi.playTarget}>
            <Icon name={dang_qian_2.id == ge_qu.id && bo_fang_2 == State.Playing ? 'pause' : 'play'} size={17} color={yan_se_zu.text} />
          </View>
        </TouchableOpacity>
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
  railContent: { paddingHorizontal: 18, gap: 12 },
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

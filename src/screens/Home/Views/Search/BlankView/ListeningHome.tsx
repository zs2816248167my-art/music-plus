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

export default ({ refreshKey, onRefreshComplete }: ListeningHomeProps) => {
  const colors = getDesignTokens(useTheme())
  const t = useI18n()
  const current = usePlayerMusicInfo()
  const playback = usePlaybackState()
  const { width: windowWidth } = useWindowDimensions()
  const [playlists, setPlaylists] = useState<ListInfoItem[]>([])
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [songs, setSongs] = useState<LX.Music.MusicInfo[]>([])
  const [recent, setRecent] = useState<RecentTrack[]>([])
  const [recommendationItems, setRecommendationItems] = useState<RecommendedTrack[]>([])
  const recommendations = useMemo(() => recommendationItems.map(item => item.music), [recommendationItems])
  useEffect(() => {
    updateHomeWidgetRecommendationArtwork(recommendations[0]?.meta?.picUrl)
  }, [recommendations])
  const [favoriteIds, setFavoriteIds] = useState<string[]>([])
  const [favoritesLoaded, setFavoritesLoaded] = useState(false)
  const [favorites, setFavorites] = useState<LX.Music.MusicInfo[]>([])
  const [feedback, setFeedback] = useState<Awaited<ReturnType<typeof getRecommendationFeedback>> | null>(null)
  const recommendationMode: RecommendationMode = feedback?.mode === 'taste' || feedback?.mode === 'discovery' ? feedback.mode : 'balanced'
  const [dislikeRules, setDislikeRules] = useState<string[]>([])
  const [playingAll, setPlayingAll] = useState(false)
  const [recommendationStatus, setRecommendationStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle')
  const recommendationSource = getRecommendationSource(recent)
  const listId = LIST_IDS.LOVE
  const profile = useMemo(() => buildListeningProfile(recent), [recent])
  const rankedPlaylists = playlists
  const rankedSongs = useMemo(() => recommendations.map(music => ({ music })), [recommendations])
  const songPages = useMemo(() => {
    const pages: Array<typeof rankedSongs> = []
    for (let i = 0; i < rankedSongs.length; i += 3) pages.push(rankedSongs.slice(i, i + 3))
    return pages
  }, [rankedSongs])
  const songPageWidth = Math.max(240, windowWidth - 36 - 30)
  const languageId = getTopLanguage(profile)
  const languageLabel = languageId == 'zh' ? t('ui_recommend_language_zh') : languageId == 'yue' ? t('ui_recommend_language_yue') : languageId == 'en' ? t('ui_recommend_language_en') : languageId == 'ja' ? t('ui_recommend_language_ja') : languageId == 'ko' ? t('ui_recommend_language_ko') : ''
  const recentRef = useRef(recent)
  const playAllPendingRef = useRef(false)
  const recommendationHistoryRef = useRef(new Set<string>())
  const playlistHistoryRef = useRef(new Set<string>())
  recentRef.current = recent
  const recommendationKey = getRecommendationProfileKey(recent)
  const favoriteKey = favoriteIds.join('|')
  const completeRefresh = useCallback((part: 'catalog' | 'songs') => {
    if (refreshKey > 0) onRefreshComplete(refreshKey, part)
  }, [refreshKey, onRefreshComplete])

  useEffect(() => {
    let active = true
    const loadRecent = () => { void getRecentTracks().then(items => { if (active) setRecent(items) }) }
    loadRecent()
    const listener = DeviceEventEmitter.addListener(LIBRARY_EVENT, loadRecent)
    return () => { active = false; listener.remove() }
  }, [])

  useEffect(() => {
    let active = true
    const loadFeedback = () => {
      void Promise.all([getRecommendationFeedback(), getDislikeListRules()]).then(([nextFeedback, rules]) => {
        if (!active) return
        setFeedback(nextFeedback)
        setDislikeRules(rules.split('\n').map(item => item.trim()).filter(Boolean))
      }).catch(() => undefined)
    }
    loadFeedback()
    const listener = DeviceEventEmitter.addListener(RECOMMENDATION_FEEDBACK_EVENT, loadFeedback)
    return () => { active = false; listener.remove() }
  }, [])

  useEffect(() => {
    recommendationHistoryRef.current.clear()
    playlistHistoryRef.current.clear()
  }, [recommendationKey, favoriteKey, recommendationSource, recommendationMode, feedback?.updatedAt])

  useEffect(() => {
    let active = true
    setStatus('loading')
    void (async() => {
      const page = refreshKey ? refreshKey % 5 + 1 : 1
      let items = await getRecommendedPlaylists(recentRef.current, [...playlistHistoryRef.current], page, { favorites, feedback: feedback ?? undefined, mode: recommendationMode, dislikeRules, now: Date.now() })
      if (!items.length && playlistHistoryRef.current.size) {
        items = await getRecommendedPlaylists(recentRef.current, [], page, { favorites, feedback: feedback ?? undefined, mode: recommendationMode, dislikeRules, now: Date.now() })
        if (active && items.length) playlistHistoryRef.current.clear()
      }
      if (!active) return
      for (const item of items) playlistHistoryRef.current.add(`${item.source}_${item.id}`)
      setPlaylists(items)
      setStatus('ready')
    })().catch(() => { if (active) setStatus('error') }).finally(() => { if (active) completeRefresh('catalog') })
    return () => { active = false }
  }, [recommendationKey, recommendationSource, recommendationMode, refreshKey, completeRefresh, favorites, feedback, dislikeRules])

  useEffect(() => {
    let active = true
    setRecommendationStatus('loading')
    if (!favoritesLoaded) return () => { active = false }
    const previouslyShownIds = [...recommendationHistoryRef.current]
    const savedIds = favoriteIds
    const page = refreshKey ? refreshKey % 5 + 1 : 1
    void (async() => {
      let items = await getRecommendedSongs(recentRef.current, recommendationSource, [...savedIds, ...previouslyShownIds], page, { favorites, feedback: feedback ?? undefined, mode: recommendationMode, dislikeRules, now: Date.now() })
      if (!items.length && previouslyShownIds.length) {
        items = await getRecommendedSongs(recentRef.current, recommendationSource, savedIds, page, { favorites, feedback: feedback ?? undefined, mode: recommendationMode, dislikeRules, now: Date.now() })
        if (items.length) recommendationHistoryRef.current.clear()
      }
      if (!active) return
      const nextRecommendations = items
      for (const item of nextRecommendations) recommendationHistoryRef.current.add(item.music.id)
      setRecommendationItems(nextRecommendations.slice(0, MAX_RECOMMENDED_SONGS))
      setRecommendationStatus('ready')
    })().catch(() => { if (active) setRecommendationStatus('error') }).finally(() => { if (active) completeRefresh('songs') })
    return () => { active = false }
  }, [recommendationKey, favoriteKey, favoriteIds, favoritesLoaded, recommendationSource, recommendationMode, refreshKey, completeRefresh, favorites, feedback, dislikeRules])

  useEffect(() => {
    let active = true
    const load = () => {
      void getListMusics(LIST_IDS.LOVE).then(favorites => {
        if (!active) return
        setFavorites(favorites)
        setFavoriteIds(favorites.map(song => song.id))
        setSongs([...favorites].slice(0, 6))
        setFavoritesLoaded(true)
      }).catch(() => {
        if (!active) return
        setSongs([])
        setFavoriteIds([])
        setFavoritesLoaded(true)
      })
    }
    const update = (ids: string[]) => { if (ids.includes(LIST_IDS.LOVE) || ids.includes(LIST_IDS.DEFAULT)) load() }
    load()
    global.app_event.on('myListMusicUpdate', update)
    return () => { active = false; global.app_event.off('myListMusicUpdate', update) }
  }, [])

  const openPlaylist = (item: ListInfoItem) => {
    navigations.pushSonglistDetailScreen(commonState.componentIds.home!, item)
  }
  const play = (song: LX.Music.MusicInfo, index: number) => {
    if (current.id == song.id) togglePlay()
    else void playList(listId, index)
  }
  const playRecommendedSongs = useCallback(async() => {
    if (!recommendations.length || playAllPendingRef.current) return
    playAllPendingRef.current = true
    setPlayingAll(true)
    try {
      await startRecommendedSongs(recommendations)
    } catch {
      toast(t('ui_recommend_play_error'))
    } finally {
      playAllPendingRef.current = false
      setPlayingAll(false)
    }
  }, [recommendations, t])
  const playPrivateFMNow = useCallback(async() => {
    if (playAllPendingRef.current) return
    playAllPendingRef.current = true
    setPlayingAll(true)
    try {
      const items = await getPrivateFMRecommendations(recentRef.current, recommendationSource, { favorites, feedback: feedback ?? undefined, mode: recommendationMode, dislikeRules, now: Date.now(), limit: MAX_RECOMMENDED_SONGS })
      const started = await playPrivateFM(items.map(item => item.music))
      if (!started) toast(t('ui_recommend_fm_error'))
    } catch {
      toast(t('ui_recommend_fm_error'))
    } finally {
      playAllPendingRef.current = false
      setPlayingAll(false)
    }
  }, [recommendationSource, recommendationMode, favorites, feedback, dislikeRules, t])
  const changeRecommendationMode = useCallback((mode: RecommendationMode) => {
    if (mode == recommendationMode) return
    recommendationHistoryRef.current.clear()
    playlistHistoryRef.current.clear()
    void recordRecommendationFeedbackAction({ type: 'set_mode', mode }).catch(() => undefined)
  }, [recommendationMode])
  const dislikeRecommendation = useCallback((item: RecommendedTrack) => {
    void recordRecommendationFeedbackAction({ type: 'dislike_track', track: item.music as unknown as any }).catch(() => undefined)
    setRecommendationItems(current => current.filter(candidate => candidate.music.id != item.music.id))
    toast(t('ui_recommend_disliked_toast'))
  }, [t])
  return (
    <View style={styles.container}>
      <View style={styles.sectionHead}>
        <Text size={19} style={styles.heading}>{languageLabel ? t('ui_recommend_songs_language', { language: languageLabel }) : t('ui_recommend_songs')}</Text>
        <TouchableOpacity style={[styles.playAll, !recommendations.length || playingAll ? styles.playAllDisabled : null]} accessibilityRole="button"
          accessibilityLabel={t('play_all')} accessibilityState={{ disabled: !recommendations.length || playingAll, busy: playingAll }}
          disabled={!recommendations.length || playingAll} onPress={() => { void playRecommendedSongs() }}>
          <Icon name="play" size={13} color={colors.text} />
          <Text size={12} color={colors.text}>{t('play_all')}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.playAll, playingAll ? styles.playAllDisabled : null]} accessibilityRole="button"
          accessibilityLabel={t('ui_recommend_private_fm')} accessibilityState={{ disabled: playingAll, busy: playingAll }}
          disabled={playingAll} onPress={() => { void playPrivateFMNow() }}>
          <Icon name="play" size={13} color={colors.text} />
          <Text size={12} color={colors.text}>{t('ui_recommend_private_fm')}</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.modeRow}>
        {(['taste', 'balanced', 'discovery'] as const).map(mode => {
          const active = recommendationMode == mode
          const label = mode == 'taste'
            ? t('ui_recommend_mode_taste')
            : mode == 'discovery'
              ? t('ui_recommend_mode_discovery')
              : t('ui_recommend_mode_balanced')
          return (
            <TouchableOpacity
              key={mode}
              style={[styles.modePill, { borderColor: active ? colors.accent : colors.border, backgroundColor: active ? colors.accent : 'transparent' }]}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => { changeRecommendationMode(mode) }}
            >
              <Text size={12} color={active ? colors.onAccent : colors.muted}>{label}</Text>
            </TouchableOpacity>
          )
        })}
      </View>
      {songPages.length ? (
        <ScrollView
          key={`song-recommendations-${refreshKey}`}
          horizontal
          showsHorizontalScrollIndicator={false}
          snapToInterval={songPageWidth}
          snapToAlignment="start"
          decelerationRate="fast"
          disableIntervalMomentum
        >
          {songPages.map((page, pageIndex) => (
            <View key={`recommendation-page-${pageIndex}`} style={{ width: songPageWidth }}>
              {page.map(({ music }) => {
                const item = recommendationItems.find(candidate => candidate.music.id == music.id)
                const reasonText = item?.reasonText ?? item?.reasons.map(reason => t(reason)).join(' · ')
                return (
                <TouchableOpacity key={music.id} style={styles.song} activeOpacity={0.7} accessibilityRole="button"
                  accessibilityLabel={`${t(current.id == music.id && playback == State.Playing ? 'ui_pause' : 'ui_play')} ${music.name}`}
                  onPress={() => { if (current.id == music.id) togglePlay(); else void playLibraryMusic(music) }}>
                  <Image url={music.meta.picUrl} style={styles.songCover} />
                  <View style={styles.songInfo}>
                    <Text size={15} numberOfLines={1}>{music.name}</Text>
                    <Text size={12} numberOfLines={1} color={colors.muted} style={styles.singer}>{music.singer || t('ui_unknown_artist')}</Text>
                    {reasonText ? <Text size={11} numberOfLines={1} color={colors.muted} style={styles.reason}>{reasonText}</Text> : null}
                  </View>
                  <TouchableOpacity style={styles.dislike} accessibilityRole="button" accessibilityLabel={t('ui_recommend_dislike')}
                    onPress={() => { if (item) dislikeRecommendation(item) }}>
                    <Icon name="close" size={12} color={colors.muted} />
                  </TouchableOpacity>
                  <View style={styles.playTarget}>
                    <Icon name={current.id == music.id && playback == State.Playing ? 'pause' : 'play'} size={17} color={colors.text} />
                  </View>
                </TouchableOpacity>
                )
              })}
            </View>
          ))}
        </ScrollView>
      ) : (
        <View style={styles.recommendationState}>
          <Text size={13} color={colors.muted}>
            {recommendationStatus == 'loading' ? t('ui_recommend_loading') : recommendationStatus == 'error' ? t('ui_recommend_error') : recent.length ? t('ui_recommend_empty') : t('ui_recommend_start_listening')}
          </Text>
        </View>
      )}
      <View style={styles.sectionHead}>
        <Text size={19} style={styles.heading}>{t('ui_recommended_playlists')}</Text>
        <TouchableOpacity style={styles.more} accessibilityRole="button" onPress={() => { setNavActiveId('nav_songlist') }}>
          <Text size={12} color={colors.muted}>{t('ui_browse_all')}</Text>
          <Icon name="chevron-right" size={10} color={colors.muted} />
        </TouchableOpacity>
      </View>
      {rankedPlaylists.length ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.rail} contentContainerStyle={styles.railContent}>
          {rankedPlaylists.map(item => (
            <TouchableOpacity key={`${item.source}_${item.id}`} style={styles.playlist} activeOpacity={0.75}
              accessibilityRole="button" accessibilityLabel={item.name} onPress={() => { openPlaylist(item) }}>
              <Image url={item.img} style={styles.playlistCover} />
              <Text size={15} numberOfLines={2} style={styles.playlistName}>{item.name}</Text>
              {item.author ? <Text size={11} numberOfLines={1} color={colors.muted}>{item.author}</Text> : null}
            </TouchableOpacity>
          ))}
        </ScrollView>
      ) : (
        <View style={styles.catalogState}>
          <Text size={13} color={colors.muted}>{t(status == 'loading' ? 'ui_catalog_loading' : status == 'error' ? 'ui_catalog_error' : 'ui_catalog_empty')}</Text>
        </View>
      )}
      <View style={[styles.sectionHead, styles.libraryHead]}>
        <Text size={19} style={styles.heading}>{t('ui_favorite_songs')}</Text>
        <TouchableOpacity style={styles.more} accessibilityRole="button" onPress={() => { setNavActiveId('nav_love') }}>
          <Text size={12} color={colors.muted}>{t('ui_browse_all')}</Text>
          <Icon name="chevron-right" size={10} color={colors.muted} />
        </TouchableOpacity>
      </View>
      {songs.length ? songs.map((song, index) => (
        <TouchableOpacity key={song.id} style={styles.song} activeOpacity={0.7} accessibilityRole="button"
          accessibilityLabel={`${t(current.id == song.id && playback == State.Playing ? 'ui_pause' : 'ui_play')} ${song.name}`}
          onPress={() => { play(song, index) }}>
          <Image url={song.meta.picUrl} style={styles.songCover} />
          <View style={styles.songInfo}>
            <Text size={16} numberOfLines={1}>{song.name}</Text>
            <Text size={12} numberOfLines={1} color={colors.muted} style={styles.singer}>{song.singer || t('ui_unknown_artist')}</Text>
          </View>
          <View style={styles.playTarget}>
            <Icon name={current.id == song.id && playback == State.Playing ? 'pause' : 'play'} size={17} color={colors.text} />
          </View>
        </TouchableOpacity>
      )) : <Text size={13} color={colors.muted} style={styles.empty}>{t('ui_library_empty')}</Text>}
    </View>
  )
}

const styles = createStyle({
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

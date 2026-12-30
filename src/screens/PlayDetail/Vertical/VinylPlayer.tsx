import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { requireNativeComponent, useWindowDimensions, type NativeSyntheticEvent, type ViewProps } from 'react-native'
import { Navigation } from 'react-native-navigation'
import { State } from 'react-native-track-player'
import { usePlaybackState } from '@/plugins/player/hook'
import { usePlayerMusicInfo, usePlayMusicInfo, useProgress, useStatusText } from '@/store/player/hook'
import { useStatusbarHeight } from '@/store/common/hook'
import { collectMusic, uncollectMusic, togglePlay, playNext, playPrev, switchCurrentSource } from '@/core/player/player'
import MusicToggleModal, { type MusicToggleModalType } from '@/screens/Home/Views/Mylist/MusicList/MusicToggleModal'
import { getListMusics } from '@/core/list'
import { updateSetting, setNavActiveId } from '@/core/common'
import { LIST_IDS, MUSIC_TOGGLE_MODE_LIST } from '@/config/constant'
import { pop, navigations } from '@/navigation'
import settingState from '@/store/setting/state'
import { shareMusic, toast } from '@/utils/tools'
import { defaultHeaders } from '@/components/common/Image'
import { showPlaybackQueue } from '@/components/player/PlaybackQueue'
import { showPlayerTool } from '@/components/player/PlayerTools'
import { useSettingValue } from '@/store/setting/hook'
import { useLrcSet, useLrcPlay } from '@/plugins/lyric'
import ArtistPicker, { type ArtistPickerRef } from '../components/ArtistPicker'
import PlayerMoreSheet, { type PlayerMoreSheetRef } from '../components/PlayerMoreSheet'
import MusicAddModal, { type MusicAddModalType } from '@/components/MusicAddModal'
import { getTrackAlbum } from '@/core/music/artist'
import { normalizeLyricFont } from '@/utils/lyricAppearance'
import { normalizePageColor, normalizePageFont } from '@/utils/pageAppearance'
import { parseReactiveVisuals, type ReactiveVisuals } from '@/utils/reactiveVisuals'
import { matchLyricWords, type LyricWordTiming } from '@/utils/lyricWords'

interface PlayerActionEvent {
  action: string
  value: number
}
interface NativePlayerProps extends ViewProps {
  lyrics: { trackId: string, lines: Array<{ time: number, text: string, translation: string, words: LyricWordTiming[] }> }
  playerState: {
    trackId: string
    title: string
    artist: string
    artwork: string | null
    artworkUserAgent: string
    isPlaying: boolean
    hasTrack: boolean
    isStopped: boolean
    position: number
    duration: number
    playbackRate: number
    favorite: boolean
    status: string
    topInset: number
    lyricsVisible: boolean
    activeLyric: number
    seekRevision: number
    immersiveVisualsEnabled: boolean
    reactiveVisuals: ReactiveVisuals
    particleQuality: LX.AppSetting['player.particleQuality']
    lyricMotionEnabled: boolean
    lyricPulseEnabled: boolean
    starPulseEnabled: boolean
    lyricDisplayMode: LX.AppSetting['player.lyricDisplayMode']
    lyricColor: string
    lyricFontSize: number
    lyricFontFamily: LX.AppSetting['player.lyricFontFamily']
    pageFontFamily: LX.AppSetting['theme.pageFontFamily']
    pageFontColor: string
    lyricAlign: LX.AppSetting['player.lyricAlign']
    backgroundMotion: boolean
    respectReducedMotion: boolean
    wallpaperPath: string
    wallpaperKind: LX.AppSetting['theme.wallpaper.kind']
    wallpaperScope: LX.AppSetting['theme.wallpaper.scope']
    playMode: string
    bottomInset: number
  }
  onPlayerAction: (event: NativeSyntheticEvent<PlayerActionEvent>) => void
}
const NativeVinylPlayer = requireNativeComponent<NativePlayerProps>('LXVinylPlayer')

export default ({ componentId: zu_jian_biao_shi }: { componentId: string }) => {
  const hang_lie_biao = useLrcSet()
  const ge_ci = useLrcPlay()
  const bo_fang_mo_shi = useSettingValue('player.togglePlayMethod')
  const bo_fang_bei_su = useSettingValue('player.playbackRate')
  const bian_liang_immersive_bian_liang_visuals = useSettingValue('player.immersiveVisualsEnabled')
  const bian_liang_stored_bian_liang_reactive = useSettingValue('player.reactiveVisuals')
  const bian_liang_reactive_bian_liang_visuals = useMemo(() => parseReactiveVisuals(bian_liang_stored_bian_liang_reactive), [bian_liang_stored_bian_liang_reactive])
  const bian_liang_particle_yin_zhi = useSettingValue('player.particleQuality')
  const ge_ci_dong_xiao_yi_qi_yong = useSettingValue('player.lyricMotionEnabled')
  const ge_ci_bian_liang_pulse_yi_qi_yong = useSettingValue('player.lyricPulseEnabled')
  const xing_chen_bian_liang_pulse_yi_qi_yong = useSettingValue('player.starPulseEnabled')
  const ge_ci_bian_liang_display_mo_shi = useSettingValue('player.lyricDisplayMode')
  const ge_ci_yan_se = useSettingValue('player.lyricColor')
  const ge_ci_zi_ti_da_xiao = useSettingValue('player.lyricFontSize')
  const ge_ci_zi_ti_bian_liang_family = normalizeLyricFont(useSettingValue('player.lyricFontFamily'))
  const ye_ma_zi_ti_bian_liang_family = normalizePageFont(useSettingValue('theme.pageFontFamily'))
  const ye_ma_zi_ti_yan_se = normalizePageColor(useSettingValue('theme.pageFontColor'))
  const ge_ci_dui_qi = useSettingValue('player.lyricAlign')
  const bei_jing_dong_xiao = useSettingValue('player.backgroundMotion')
  const bian_liang_respect_bian_liang_reduced_dong_xiao = useSettingValue('player.respectReducedMotion')
  const bi_zhi_lu_jing = useSettingValue('theme.wallpaper.path')
  const bi_zhi_zhong_lei = useSettingValue('theme.wallpaper.kind')
  const bi_zhi_zuo_yong_yu = useSettingValue('theme.wallpaper.scope')
  const [ge_ci_ke_jian, ji_he_ge_ci_ke_jian] = useState(false)
  const { width: kuan_du, height: gao_du } = useWindowDimensions()
  const heng_ping = kuan_du > gao_du
  const [tiao_zhuan_bian_liang_revision, ji_he_tiao_zhuan_bian_liang_revision] = useState(0)
  const yin_yue = usePlayerMusicInfo()
  const dang_qian = usePlayMusicInfo()
  const ge_shou_xuan_ze_qi = useRef<ArtistPickerRef>(null)
  const ge_ci_she_zhi = useRef<PlayerMoreSheetRef>(null)
  const yin_yue_tian_jia = useRef<MusicAddModalType>(null)
  const lai_yuan_xuan_ze_qi = useRef<MusicToggleModalType>(null)
  const lai_yuan_xuan_qu = useRef(dang_qian)
  const zhuan_ji_qing_qiu = useRef(0)
  useEffect(() => {
    const bian_liang_counter = zhuan_ji_qing_qiu
    bian_liang_counter.current++
    return () => { bian_liang_counter.current++ }
  }, [yin_yue.id])
  const ge_qu = dang_qian.musicInfo && ('progress' in dang_qian.musicInfo ? dang_qian.musicInfo.metadata.musicInfo : dang_qian.musicInfo)
  const jin_du = useProgress()
  const bo_fang = usePlaybackState()
  const zhuang_tai_wen_ben = useStatusText()
  const ding_bu_bian_liang_inset = useStatusbarHeight()
  const [shou_cang, ji_he_shou_cang] = useState(false)
  const you_qu_mu = !!dang_qian.musicInfo
  const shou_cang_biao_shi = dang_qian.musicInfo && ('progress' in dang_qian.musicInfo ? dang_qian.musicInfo.metadata.musicInfo.id : dang_qian.musicInfo.id)

  useEffect(() => {
    Navigation.mergeOptions(zu_jian_biao_shi, {
      layout: { orientation: ['portrait', 'landscape'] },
      statusBar: { style: 'light', backgroundColor: 'transparent' },
      navigationBar: { visible: !heng_ping, backgroundColor: '#000000' },
    })
  }, [zu_jian_biao_shi, heng_ping])

  useEffect(() => {
    // The original event also handles MediaSession/notification seeks, not just this screen.
    const xiang_ying_tiao_zhuan = (wei_zhi: number) => {
      if (Number.isFinite(wei_zhi)) ji_he_tiao_zhuan_bian_liang_revision(bian_liang_revision => bian_liang_revision + 1)
    }
    global.app_event.on('seekCompleted', xiang_ying_tiao_zhuan)
    return () => { global.app_event.off('seekCompleted', xiang_ying_tiao_zhuan) }
  }, [])

  useEffect(() => {
    let ji_huo = true
    const geng_xin = () => {
      void getListMusics(LIST_IDS.LOVE).then(lie_biao => {
        if (ji_huo) ji_he_shou_cang(!!shou_cang_biao_shi && lie_biao.some(tiao_mu => tiao_mu.id == shou_cang_biao_shi))
      })
    }
    const xiang_ying_lie_biao_geng_xin = (biao_shi_zu: string[]) => { if (biao_shi_zu.includes(LIST_IDS.LOVE)) geng_xin() }
    geng_xin()
    global.app_event.on('myListMusicUpdate', xiang_ying_lie_biao_geng_xin)
    return () => { ji_huo = false; global.app_event.off('myListMusicUpdate', xiang_ying_lie_biao_geng_xin) }
  }, [shou_cang_biao_shi])

  const bian_liang_go_bian_liang_home = useCallback((biao_shi?: 'nav_search' | 'nav_songlist' | 'nav_love' | 'nav_setting') => {
    if (biao_shi) setNavActiveId(biao_shi)
    void pop(zu_jian_biao_shi)
  }, [zu_jian_biao_shi])

  const chu_li_bo_fang_qi_dong_zuo = (dong_zuo_2: string, shu_zhi: number) => {
    switch (dong_zuo_2) {
      case 'back': bian_liang_go_bian_liang_home(); break
      case 'lyrics': ji_he_ge_ci_ke_jian(shu_zhi == 1); break
      case 'mode':
        {
          const suo_yin_2 = (MUSIC_TOGGLE_MODE_LIST.indexOf(settingState.setting['player.togglePlayMethod']) + 1) % MUSIC_TOGGLE_MODE_LIST.length
          updateSetting({ 'player.togglePlayMethod': MUSIC_TOGGLE_MODE_LIST[suo_yin_2] })
          toast(['列表循环', '随机播放', '顺序播放', '单曲循环', '播完停止'][suo_yin_2])
        }
        break
      case 'comment': if (you_qu_mu) navigations.pushCommentScreen(zu_jian_biao_shi); break
      case 'artist': if (you_qu_mu) ge_shou_xuan_ze_qi.current?.open(); break
      case 'queue': showPlaybackQueue(); break
      case 'settings': ge_ci_she_zhi.current?.show(); break
      case 'source':
        if (ge_qu) {
          lai_yuan_xuan_qu.current = dang_qian
          lai_yuan_xuan_ze_qi.current?.show({ musicInfo: ge_qu, listId: dang_qian.listId ?? '' })
        }
        break
      case 'addToPlaylist': if (ge_qu) yin_yue_tian_jia.current?.show({ musicInfo: ge_qu, listId: dang_qian.listId ?? '', isMove: false }); break
      case 'share': if (ge_qu) shareMusic('system', settingState.setting['download.fileName'], ge_qu); break
      case 'album':
        if (ge_qu) {
          const qing_qiu = ++zhuan_ji_qing_qiu.current
          toast('正在读取专辑资料')
          void getTrackAlbum(ge_qu).then(async zhuan_ji => {
            if (qing_qiu == zhuan_ji_qing_qiu.current) return navigations.pushAlbumScreen(zu_jian_biao_shi, zhuan_ji)
          }).catch((cuo_wu: unknown) => { if (qing_qiu == zhuan_ji_qing_qiu.current) toast(cuo_wu instanceof Error ? cuo_wu.message : '专辑打开失败') })
        }
        break
      case 'info': if (you_qu_mu) showPlayerTool('info'); break
      case 'download': if (you_qu_mu) showPlayerTool('download'); break
      case 'toggle': if (you_qu_mu) togglePlay(); break
      case 'previous': if (you_qu_mu) void playPrev(); break
      case 'next': if (you_qu_mu) void playNext(); break
      case 'seek':
        if (you_qu_mu && Number.isFinite(shu_zhi) && Number.isFinite(jin_du.maxPlayTime) && jin_du.maxPlayTime > 0) {
          global.app_event.setProgress(Math.max(0, Math.min(shu_zhi, jin_du.maxPlayTime)))
        }
        break
      case 'seekLyric':
        if (you_qu_mu && Number.isFinite(shu_zhi) && Number.isFinite(jin_du.maxPlayTime) &&
          jin_du.maxPlayTime > 0 && shu_zhi >= 0 && shu_zhi <= jin_du.maxPlayTime) {
          global.app_event.seekLyric(shu_zhi)
        }
        break
      case 'favorite':
        if (you_qu_mu) { if (shou_cang) uncollectMusic(); else collectMusic() }
        break
      case 'search': bian_liang_go_bian_liang_home('nav_search'); break
      case 'bottomTab':
        if (shu_zhi == 0) bian_liang_go_bian_liang_home()
        else if (shu_zhi == 1) bian_liang_go_bian_liang_home('nav_search')
        else if (shu_zhi == 2) bian_liang_go_bian_liang_home('nav_love')
        else if (shu_zhi == 3) bian_liang_go_bian_liang_home('nav_setting')
        break
    }
  }

  const bian_liang_native_ge_ci = useMemo(() => {
    const ci_lie_biao = matchLyricWords(hang_lie_biao, yin_yue.lxlrc ?? '')
    return hang_lie_biao.map((hang, suo_yin) => ({ time: hang.time, text: hang.text, translation: hang.extendedLyrics.join('\n'), words: ci_lie_biao[suo_yin] }))
  }, [hang_lie_biao, yin_yue.lxlrc])
  const bian_liang_native_ge_ci_zai_he = useMemo(() => ({ trackId: yin_yue.id ?? '', lines: bian_liang_native_ge_ci }), [yin_yue.id, bian_liang_native_ge_ci])
  const bo_fang_qi_zhuang_tai = useMemo<NativePlayerProps['playerState']>(() => ({
    trackId: yin_yue.id ?? '',
    title: you_qu_mu ? yin_yue.name : '暂无播放歌曲',
    artist: you_qu_mu ? yin_yue.singer : '从搜索或我的音乐中选择一首歌曲',
    artwork: you_qu_mu && yin_yue.pic ? yin_yue.pic.startsWith('/') ? `file://${yin_yue.pic}` : yin_yue.pic : null,
    artworkUserAgent: defaultHeaders['User-Agent'],
    isPlaying: bo_fang == State.Playing && you_qu_mu,
    hasTrack: you_qu_mu,
    isStopped: !you_qu_mu || bo_fang == State.Stopped || bo_fang == State.None,
    position: jin_du.nowPlayTime,
    duration: jin_du.maxPlayTime,
    playbackRate: bo_fang_bei_su,
    favorite: shou_cang,
    status: !you_qu_mu ? '选择歌曲后即可播放' : bo_fang == State.Buffering || bo_fang == State.Connecting ? '缓冲中' : zhuang_tai_wen_ben,
    lyricsVisible: ge_ci_ke_jian,
    activeLyric: ge_ci.line,
    seekRevision: tiao_zhuan_bian_liang_revision,
    immersiveVisualsEnabled: bian_liang_immersive_bian_liang_visuals,
    reactiveVisuals: bian_liang_reactive_bian_liang_visuals,
    particleQuality: bian_liang_particle_yin_zhi,
    lyricMotionEnabled: ge_ci_dong_xiao_yi_qi_yong,
    lyricPulseEnabled: ge_ci_bian_liang_pulse_yi_qi_yong,
    starPulseEnabled: xing_chen_bian_liang_pulse_yi_qi_yong,
    lyricDisplayMode: ge_ci_bian_liang_display_mo_shi,
    lyricColor: ge_ci_yan_se,
    lyricFontSize: ge_ci_zi_ti_da_xiao,
    lyricFontFamily: ge_ci_zi_ti_bian_liang_family,
    pageFontFamily: ye_ma_zi_ti_bian_liang_family,
    pageFontColor: ye_ma_zi_ti_yan_se,
    lyricAlign: ge_ci_dui_qi,
    backgroundMotion: bei_jing_dong_xiao,
    respectReducedMotion: bian_liang_respect_bian_liang_reduced_dong_xiao,
    wallpaperPath: bi_zhi_lu_jing,
    wallpaperKind: bi_zhi_zhong_lei,
    wallpaperScope: bi_zhi_zuo_yong_yu,
    playMode: bo_fang_mo_shi,
    topInset: ding_bu_bian_liang_inset,
    bottomInset: 0,
  }), [yin_yue, you_qu_mu, bo_fang, jin_du, shou_cang, zhuang_tai_wen_ben, ding_bu_bian_liang_inset, ge_ci_ke_jian, ge_ci.line, tiao_zhuan_bian_liang_revision, bo_fang_mo_shi, bo_fang_bei_su, bian_liang_immersive_bian_liang_visuals, bian_liang_reactive_bian_liang_visuals, bian_liang_particle_yin_zhi, ge_ci_dong_xiao_yi_qi_yong, ge_ci_bian_liang_pulse_yi_qi_yong, xing_chen_bian_liang_pulse_yi_qi_yong, ge_ci_bian_liang_display_mo_shi, ge_ci_yan_se, ge_ci_zi_ti_da_xiao, ge_ci_zi_ti_bian_liang_family, ye_ma_zi_ti_bian_liang_family, ye_ma_zi_ti_yan_se, ge_ci_dui_qi, bei_jing_dong_xiao, bian_liang_respect_bian_liang_reduced_dong_xiao, bi_zhi_lu_jing, bi_zhi_zhong_lei, bi_zhi_zuo_yong_yu])

  return <>
    <NativeVinylPlayer style={{ flex: 1 }} lyrics={bian_liang_native_ge_ci_zai_he} playerState={bo_fang_qi_zhuang_tai} onPlayerAction={({ nativeEvent: bian_liang_native_shi_jian }) => { chu_li_bo_fang_qi_dong_zuo(bian_liang_native_shi_jian.action, bian_liang_native_shi_jian.value) }} />
    <ArtistPicker ref={ge_shou_xuan_ze_qi} componentId={zu_jian_biao_shi} music={ge_qu} />
    <MusicAddModal ref={yin_yue_tian_jia} />
    <MusicToggleModal ref={lai_yuan_xuan_ze_qi} previewOnSelect={false} onConfirm={async mu_biao => {
      try {
        const yi_bian_geng = await switchCurrentSource(mu_biao, lai_yuan_xuan_qu.current)
        if (!yi_bian_geng) toast('当前歌曲已切换，请重新打开换源面板')
        return true
      } catch {
        toast('保存音源选择失败，请重试')
        return false
      }
    }} />
    <PlayerMoreSheet ref={ge_ci_she_zhi} componentId={zu_jian_biao_shi} music={yin_yue} hasTrack={you_qu_mu} favorite={shou_cang}
      onAction={dong_zuo => { chu_li_bo_fang_qi_dong_zuo(dong_zuo, 0) }} />
  </>
}

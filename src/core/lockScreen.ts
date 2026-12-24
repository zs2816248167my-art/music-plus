import { NativeModules } from 'react-native'
import TrackPlayer, { Event, State } from 'react-native-track-player'
import playerState from '@/store/player/state'
import settingState from '@/store/setting/state'
import { subscribeLyrics, type Line } from '@/plugins/lyric'
import { defaultHeaders } from '@/components/common/Image'
import { matchLyricWords } from '@/utils/lyricWords'
import { parseReactiveVisuals } from '@/utils/reactiveVisuals'

const suo_ping_yuan_sheng_mo_kuai = NativeModules.LockScreenLyrics as {
  setEnabled: (enabled: boolean) => void
  updatePlayer: (state: object) => void
}
const zhuo_mian_xiao_zu_jian_mo_kuai = NativeModules.MusicHomeWidget as { updatePlayer: (state: object) => void } | undefined

/** 进程级订阅：在主页或播放详情页未挂载时持续同步锁屏与桌面小组件状态。 */
export default () => {
  let shi_fou_qi_yong = settingState.setting['player.lockScreenLyrics']
  let ge_ci_hang_lie_biao: Line[] = []
  let ge_ci_shu_ju: Array<{ time: number, text: string, translation: string, words: ReturnType<typeof matchLyricWords>[number] }> = []
  let dang_qian_ge_ci_suo_yin = -1
  let tiao_zhuan_ban_ben = 0
  let bo_fang_zhuang_tai = State.None
  let bo_fang_zhuang_tai_ban_ben = 0

  const shua_xin_zhuang_tai = () => {
    const dang_qian_she_zhi = settingState.setting
    const bo_fang_qi_ge_qu = playerState.musicInfo
    const shi_fou_you_ge_qu = !!playerState.playMusicInfo.musicInfo
    const xiao_zu_jian_zhuang_tai = {
      trackId: bo_fang_qi_ge_qu.id ?? '',
      title: bo_fang_qi_ge_qu.name,
      artist: bo_fang_qi_ge_qu.singer,
      artwork: shi_fou_you_ge_qu && bo_fang_qi_ge_qu.pic ? bo_fang_qi_ge_qu.pic.startsWith('/') ? `file://${bo_fang_qi_ge_qu.pic}` : bo_fang_qi_ge_qu.pic : null,
      artworkUserAgent: defaultHeaders['User-Agent'],
      hasTrack: shi_fou_you_ge_qu,
      isPlaying: shi_fou_you_ge_qu && bo_fang_zhuang_tai == State.Playing,
      position: playerState.progress.nowPlayTime,
      duration: playerState.progress.maxPlayTime,
      seekRevision: tiao_zhuan_ban_ben,
    }
    zhuo_mian_xiao_zu_jian_mo_kuai?.updatePlayer(xiao_zu_jian_zhuang_tai)
    if (!shi_fou_qi_yong) return
    suo_ping_yuan_sheng_mo_kuai.updatePlayer({
      ...xiao_zu_jian_zhuang_tai,
      isStopped: !shi_fou_you_ge_qu || bo_fang_zhuang_tai == State.Stopped || bo_fang_zhuang_tai == State.None,
      playbackRate: dang_qian_she_zhi['player.playbackRate'],
      status: playerState.statusText,
      lyrics: ge_ci_shu_ju,
      activeLyric: dang_qian_ge_ci_suo_yin,
      seekRevision: tiao_zhuan_ban_ben,
      immersiveVisualsEnabled: dang_qian_she_zhi['player.immersiveVisualsEnabled'],
      reactiveVisuals: parseReactiveVisuals(dang_qian_she_zhi['player.reactiveVisuals']),
      particleQuality: dang_qian_she_zhi['player.particleQuality'],
      lyricMotionEnabled: dang_qian_she_zhi['player.lyricMotionEnabled'],
      lyricPulseEnabled: dang_qian_she_zhi['player.lyricPulseEnabled'],
      starPulseEnabled: dang_qian_she_zhi['player.starPulseEnabled'],
      lyricColor: dang_qian_she_zhi['player.lyricColor'],
      lyricFontSize: dang_qian_she_zhi['player.lyricFontSize'],
      lyricFontFamily: dang_qian_she_zhi['player.lyricFontFamily'],
      pageFontFamily: dang_qian_she_zhi['theme.pageFontFamily'],
      pageFontColor: dang_qian_she_zhi['theme.pageFontColor'],
      backgroundMotion: dang_qian_she_zhi['player.backgroundMotion'],
      respectReducedMotion: dang_qian_she_zhi['player.respectReducedMotion'],
      wallpaperPath: dang_qian_she_zhi['player.lockScreenWallpaper.path'],
      wallpaperKind: dang_qian_she_zhi['player.lockScreenWallpaper.kind'],
      wallpaperScope: 'player',
    })
  }
  const gou_jian_ge_ci = () => {
    const zhu_zi_shi_jian_biao = matchLyricWords(ge_ci_hang_lie_biao, playerState.musicInfo.lxlrc ?? '')
    ge_ci_shu_ju = ge_ci_hang_lie_biao.map((ge_ci_hang, hang_suo_yin) => ({
      time: ge_ci_hang.time,
      text: ge_ci_hang.text,
      translation: ge_ci_hang.extendedLyrics.join('\n'),
      words: zhu_zi_shi_jian_biao[hang_suo_yin],
    }))
  }
  suo_ping_yuan_sheng_mo_kuai.setEnabled(shi_fou_qi_yong)
  const qu_xiao_ge_ci_ding_yue = subscribeLyrics(
    xin_ge_ci_hang => { ge_ci_hang_lie_biao = xin_ge_ci_hang; gou_jian_ge_ci(); shua_xin_zhuang_tai() },
    hang_hao => { dang_qian_ge_ci_suo_yin = hang_hao; shua_xin_zhuang_tai() },
  )
  const chu_li_ge_qu_xin_xi_bian_geng = () => { gou_jian_ge_ci(); shua_xin_zhuang_tai() }
  const chu_li_qu_mu_qie_huan = () => { ge_ci_hang_lie_biao = []; ge_ci_shu_ju = []; dang_qian_ge_ci_suo_yin = -1; shua_xin_zhuang_tai() }
  const chu_li_tiao_zhuan_wan_cheng = () => { tiao_zhuan_ban_ben++; shua_xin_zhuang_tai() }
  const chu_li_she_zhi_geng_xin: typeof global.state_event.configUpdated = (bian_geng_jian_lie_biao) => {
    const xin_qi_yong_zhuang_tai = settingState.setting['player.lockScreenLyrics']
    if (xin_qi_yong_zhuang_tai != shi_fou_qi_yong) {
      shi_fou_qi_yong = xin_qi_yong_zhuang_tai
      suo_ping_yuan_sheng_mo_kuai.setEnabled(shi_fou_qi_yong)
      if (shi_fou_qi_yong) gou_jian_ge_ci()
    }
    if (bian_geng_jian_lie_biao.some(she_zhi_jian => she_zhi_jian.startsWith('player.') || she_zhi_jian.startsWith('theme.'))) shua_xin_zhuang_tai()
  }
  const bo_fang_zhuang_tai_ding_yue = TrackPlayer.addEventListener(Event.PlaybackState, shi_jian_shu_ju => {
    bo_fang_zhuang_tai_ban_ben++
    bo_fang_zhuang_tai = shi_jian_shu_ju.state as State
    shua_xin_zhuang_tai()
  })
  const chu_shi_ban_ben = bo_fang_zhuang_tai_ban_ben
  void TrackPlayer.getState().then(yuan_sheng_zhuang_tai => {
    if (chu_shi_ban_ben != bo_fang_zhuang_tai_ban_ben) return
    bo_fang_zhuang_tai = yuan_sheng_zhuang_tai
    shua_xin_zhuang_tai()
  }).catch(cuo_wu => { console.warn('Lock screen playback state unavailable', cuo_wu) })
  global.state_event.on('playerMusicInfoChanged', chu_li_ge_qu_xin_xi_bian_geng)
  global.state_event.on('playMusicInfoChanged', chu_li_qu_mu_qie_huan)
  global.state_event.on('playProgressChanged', shua_xin_zhuang_tai)
  global.state_event.on('configUpdated', chu_li_she_zhi_geng_xin)
  global.app_event.on('seekCompleted', chu_li_tiao_zhuan_wan_cheng)
  return () => {
    shi_fou_qi_yong = false
    bo_fang_zhuang_tai_ban_ben++
    qu_xiao_ge_ci_ding_yue()
    bo_fang_zhuang_tai_ding_yue.remove()
    global.state_event.off('playerMusicInfoChanged', chu_li_ge_qu_xin_xi_bian_geng)
    global.state_event.off('playMusicInfoChanged', chu_li_qu_mu_qie_huan)
    global.state_event.off('playProgressChanged', shua_xin_zhuang_tai)
    global.state_event.off('configUpdated', chu_li_she_zhi_geng_xin)
    global.app_event.off('seekCompleted', chu_li_tiao_zhuan_wan_cheng)
    suo_ping_yuan_sheng_mo_kuai.setEnabled(false)
  }
}

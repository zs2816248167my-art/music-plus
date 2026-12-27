import {
  play as lrcPlay,
  setLyric as lrcSetLyric,
  pause as lrcPause,
  setPlaybackRate as lrcSetPlaybackRate,
  toggleTranslation as lrcToggleTranslation,
  toggleRoma as lrcToggleRoma,
  init as lrcInit,
} from '@/plugins/lyric'
import {
  playDesktopLyric,
  setDesktopLyric,
  pauseDesktopLyric,
  setDesktopLyricPlaybackRate,
  toggleDesktopLyricTranslation,
  toggleDesktopLyricRoma,
} from '@/core/desktopLyric'
import { getPosition } from '@/plugins/player'
import playerState from '@/store/player/state'
import settingState from '@/store/setting/state'
import { updateNowPlayingTitles } from '@/plugins/player/utils'

let wei_zhi_bian_liang_revision = 0
let ge_ci_bian_liang_anchor: { time: number, at: number } | null = null

/**
 * init lyric
 */
export const init = async() => {
  return lrcInit()
}

/**
 * set lyric
 * @param ge_ci lyric str
 * @param fan_yi lyric translation
 */
const chu_li_ji_he_ge_ci = async(ge_ci: string, fan_yi = '', bian_liang_romalrc = '') => {
  lrcSetLyric(ge_ci, fan_yi, bian_liang_romalrc)
  await setDesktopLyric(ge_ci, fan_yi, bian_liang_romalrc)
  if (settingState.setting['player.isShowBluetoothFullLyric']) {
    void updateNowPlayingTitles({
      lyric: ge_ci,
    })
  }
}

/**
 * play lyric
 * @param shi_jian_2 play time
 */
export const handlePlay = (shi_jian_2: number) => {
  ge_ci_bian_liang_anchor = { time: shi_jian_2, at: Date.now() }
  lrcPlay(shi_jian_2)
  void playDesktopLyric(shi_jian_2)
}

/**
 * pause lyric
 */
export const pause = () => {
  wei_zhi_bian_liang_revision++
  ge_ci_bian_liang_anchor = null
  lrcPause()
  void pauseDesktopLyric()
}

/**
 * stop lyric
 */
export const stop = () => {
  wei_zhi_bian_liang_revision++
  ge_ci_bian_liang_anchor = null
  void chu_li_ji_he_ge_ci('')
}

/** Audio is the master clock, including during buffering, pauses and failed seeks. */
export const syncPosition = (miao_zu: number, qiang_zhi = false) => {
  if (!Number.isFinite(miao_zu)) return
  const shi_jian = miao_zu * 1000
  const bian_liang_expected = ge_ci_bian_liang_anchor && ge_ci_bian_liang_anchor.time + (playerState.isPlay ? (Date.now() - ge_ci_bian_liang_anchor.at) * settingState.setting['player.playbackRate'] : 0)
  if (!qiang_zhi && bian_liang_expected != null && Math.abs(bian_liang_expected - shi_jian) < 200) return
  wei_zhi_bian_liang_revision++
  handlePlay(shi_jian)
  if (!playerState.isPlay) pause()
}

/**
 * set playback rate
 * @param bo_fang_bei_su playback rate
 */
export const setPlaybackRate = async(bo_fang_bei_su: number) => {
  lrcSetPlaybackRate(bo_fang_bei_su)
  await setDesktopLyricPlaybackRate(bo_fang_bei_su)
  if (playerState.isPlay) {
    play()
  }
}

/**
 * toggle show translation
 * @param shi_fou_xian_shi_fan_yi is show translation
 */
export const toggleTranslation = async(shi_fou_xian_shi_fan_yi: boolean) => {
  lrcToggleTranslation(shi_fou_xian_shi_fan_yi)
  await toggleDesktopLyricTranslation(shi_fou_xian_shi_fan_yi)
  if (playerState.isPlay) play()
}

/**
 * toggle show roma lyric
 * @param shi_fou_xian_shi_ge_ci_bian_liang_roma is show roma lyric
 */
export const toggleRoma = async(shi_fou_xian_shi_ge_ci_bian_liang_roma: boolean) => {
  lrcToggleRoma(shi_fou_xian_shi_ge_ci_bian_liang_roma)
  await toggleDesktopLyricRoma(shi_fou_xian_shi_ge_ci_bian_liang_roma)
  if (playerState.isPlay) play()
}

export const play = () => {
  const bian_liang_revision = ++wei_zhi_bian_liang_revision
  const biao_shi = playerState.musicInfo.id
  void getPosition().then((wei_zhi) => {
    if (bian_liang_revision != wei_zhi_bian_liang_revision || biao_shi != playerState.musicInfo.id || !playerState.isPlay) return
    syncPosition(wei_zhi, true)
  }).catch(cuo_wu => { console.warn('Lyric clock unavailable', cuo_wu) })
}


export const setLyric = async() => {
  if (!playerState.musicInfo.id) return
  await chu_li_ji_he_ge_ci(playerState.musicInfo.lrc ?? '', playerState.musicInfo.tlrc ?? '', playerState.musicInfo.rlrc ?? '')

  if (playerState.isPlay) play()
}

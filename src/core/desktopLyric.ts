import {
  hideDesktopLyricView,
  showDesktopLyricView,
  setSendLyricTextEvent,
  setLyric,
  play,
  pause,
  setPlaybackRate,
  toggleTranslation,
  toggleRoma,
  toggleLock,
  setColor,
  setAlpha,
  setTextSize,
  setShowToggleAnima,
  setSingleLine,
  setPosition,
  setMaxLineNum,
  setWidth,
  setLyricTextPosition,
  checkOverlayPermission,
  openOverlayPermissionActivity,
  onPositionChange,
} from '@/utils/nativeModules/lyricDesktop'
import settingState from '@/store/setting/state'
import playerState from '@/store/player/state'
import { tranditionalize } from '@/utils/simplify-chinese-main'
import { getPosition } from '@/plugins/player'
export {
  onLyricLinePlay,
} from '@/utils/nativeModules/lyricDesktop'

export const showDesktopLyric = async() => {
  const she_zhi = settingState.setting
  await showDesktopLyricView({
    isShowToggleAnima: she_zhi['desktopLyric.showToggleAnima'],
    isSingleLine: she_zhi['desktopLyric.isSingleLine'],
    isLock: she_zhi['desktopLyric.isLock'],
    unplayColor: she_zhi['desktopLyric.style.lyricUnplayColor'],
    playedColor: she_zhi['desktopLyric.style.lyricPlayedColor'],
    shadowColor: she_zhi['desktopLyric.style.lyricShadowColor'],
    opacity: she_zhi['desktopLyric.style.opacity'],
    textSize: she_zhi['desktopLyric.style.fontSize'],
    width: she_zhi['desktopLyric.width'],
    maxLineNum: she_zhi['desktopLyric.maxLineNum'],
    positionX: she_zhi['desktopLyric.position.x'],
    positionY: she_zhi['desktopLyric.position.y'],
    textPositionX: she_zhi['desktopLyric.textPosition.x'],
    textPositionY: she_zhi['desktopLyric.textPosition.y'],
  })
  let ge_ci_2 = playerState.musicInfo.lrc ?? ''
  let yi_wen_ge_ci_2 = playerState.musicInfo.tlrc ?? ''
  let luo_ma_ge_ci_2 = playerState.musicInfo.rlrc ?? ''
  if (she_zhi['player.isS2t']) {
    ge_ci_2 = tranditionalize(ge_ci_2)
    yi_wen_ge_ci_2 = tranditionalize(yi_wen_ge_ci_2)
  }
  await setLyric(ge_ci_2, yi_wen_ge_ci_2, luo_ma_ge_ci_2)
  if (playerState.isPlay && !global.lx.gettingUrlId) {
    void getPosition().then(wei_zhi_2 => {
      void play(wei_zhi_2 * 1000)
    })
  }
}

export const hideDesktopLyric = async() => {
  return hideDesktopLyricView()
}

export const playDesktopLyric = play
export const pauseDesktopLyric = pause
export const setDesktopLyric = setLyric
export const setDesktopLyricPlaybackRate = setPlaybackRate
export const toggleDesktopLyricTranslation = toggleTranslation
export const toggleDesktopLyricRoma = toggleRoma
export const toggleDesktopLyricLock = toggleLock
export const setDesktopLyricColor = async(bian_liang_unplay_yan_se: string | null, yi_bo_fang_yan_se: string | null, yin_ying_yan_se: string | null) => {
  return setColor(bian_liang_unplay_yan_se ?? settingState.setting['desktopLyric.style.lyricUnplayColor'],
    yi_bo_fang_yan_se ?? settingState.setting['desktopLyric.style.lyricPlayedColor'],
    yin_ying_yan_se ?? settingState.setting['desktopLyric.style.lyricShadowColor'],
  )
}
export const setDesktopLyricAlpha = setAlpha
export const setDesktopLyricTextSize = setTextSize
export const setShowDesktopLyricToggleAnima = setShowToggleAnima
export const setDesktopLyricSingleLine = setSingleLine
export const setDesktopLyricPosition = setPosition
export const setDesktopLyricMaxLineNum = setMaxLineNum
export const setDesktopLyricWidth = setWidth
export const setDesktopLyricTextPosition = async(heng_zhi: LX.AppSetting['desktopLyric.textPosition.x'] | null, zong_zhi: LX.AppSetting['desktopLyric.textPosition.y'] | null) => {
  return setLyricTextPosition(heng_zhi ?? settingState.setting['desktopLyric.textPosition.x'], zong_zhi ?? settingState.setting['desktopLyric.textPosition.y'])
}
export const checkDesktopLyricOverlayPermission = checkOverlayPermission
export const openDesktopLyricOverlayPermissionActivity = openOverlayPermissionActivity
export const onDesktopLyricPositionChange = onPositionChange


export const showRemoteLyric = async(shi_fou_fa_song: boolean) => {
  await setSendLyricTextEvent(shi_fou_fa_song)
  if (shi_fou_fa_song) {
    let ge_ci = playerState.musicInfo.lrc ?? ''
    let yi_wen_ge_ci = playerState.musicInfo.tlrc ?? ''
    let luo_ma_ge_ci = playerState.musicInfo.rlrc ?? ''
    if (settingState.setting['player.isS2t']) {
      ge_ci = tranditionalize(ge_ci)
      yi_wen_ge_ci = tranditionalize(yi_wen_ge_ci)
    }
    await setLyric(ge_ci, yi_wen_ge_ci, luo_ma_ge_ci)
    if (playerState.isPlay && !global.lx.gettingUrlId) {
      void getPosition().then(wei_zhi => {
        void play(wei_zhi * 1000)
      })
    }
  }
}

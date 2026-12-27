import { NativeModules, NativeEventEmitter } from 'react-native'

const { LyricModule } = NativeModules

// export const themes = [
//   { id: 'green', value: '#07c556' },
//   { id: 'yellow', value: '#fffa12' },
//   { id: 'blue', value: '#19b5fe' },
//   { id: 'red', value: '#ff1222' },
//   { id: 'pink', value: '#f1828d' },
//   { id: 'purple', value: '#c851d4' },
//   { id: 'orange', value: '#ffad12' },
//   { id: 'grey', value: '#bdc3c7' },
//   { id: 'black', value: '#333333' },
//   { id: 'white', value: '#ffffff' },
// ]

// export const textPositionX = [
//   { id: 'left', value: 'LEFT' },
//   { id: 'center', value: 'CENTER' },
//   { id: 'right', value: 'RIGHT' },
// ]
// export const textPositionY = [
//   { id: 'top', value: 'TOP' },
//   { id: 'center', value: 'CENTER' },
//   { id: 'bottom', value: 'BOTTOM' },
// ]

// const getThemeColor = themeId => (themes.find(t => t.id == themeId) || themes[0]).value
// const getTextPositionX = x => (textPositionX.find(t => t.id == x) || textPositionX[0]).value
// const getTextPositionY = y => (textPositionY.find(t => t.id == y) || textPositionY[0]).value
const huo_qu_bian_liang_alpha = (shu_zi_2: number) => shu_zi_2 / 100
const huo_qu_wen_ben_da_xiao = (shu_zi: number) => shu_zi / 10

/**
 * 发送歌词事件
 * @param isShow
 * @returns
 */
export const setSendLyricTextEvent = async(shi_fou_fa_song: boolean) => {
  return LyricModule.setSendLyricTextEvent(shi_fou_fa_song)
}

/**
 * show lyric
 */
export const showDesktopLyricView = async({
  isShowToggleAnima: shi_fou_xian_shi_qie_huan_bian_liang_anima_2,
  isSingleLine: shi_fou_dan_ge_hang_2,
  width: kuan_du_2,
  maxLineNum: zui_da_hang_shu_zi_2,
  isLock: shi_fou_suo_2,
  unplayColor: bian_liang_unplay_yan_se_2,
  playedColor: yi_bo_fang_yan_se_2,
  shadowColor: yin_ying_yan_se_2,
  opacity: tou_ming_du,
  textSize: wen_ben_da_xiao,
  positionX: wei_zhi_heng_zhi,
  positionY: wei_zhi_zong_zhi,
  textPositionX: wen_ben_wei_zhi_heng_zhi,
  textPositionY: wen_ben_wei_zhi_zong_zhi,
}: {
  isShowToggleAnima: boolean
  isSingleLine: boolean
  width: number
  maxLineNum: number
  isLock: boolean
  unplayColor: string
  playedColor: string
  shadowColor: string
  opacity: number
  textSize: number
  positionX: number
  positionY: number
  textPositionX: LX.AppSetting['desktopLyric.textPosition.x']
  textPositionY: LX.AppSetting['desktopLyric.textPosition.y']
}): Promise<void> => {
  return LyricModule.showDesktopLyric({
    isSingleLine: shi_fou_dan_ge_hang_2,
    isShowToggleAnima: shi_fou_xian_shi_qie_huan_bian_liang_anima_2,
    isLock: shi_fou_suo_2,
    unplayColor: bian_liang_unplay_yan_se_2,
    playedColor: yi_bo_fang_yan_se_2,
    shadowColor: yin_ying_yan_se_2,
    alpha: huo_qu_bian_liang_alpha(tou_ming_du),
    textSize: huo_qu_wen_ben_da_xiao(wen_ben_da_xiao),
    lyricViewX: wei_zhi_heng_zhi,
    lyricViewY: wei_zhi_zong_zhi,
    textX: wen_ben_wei_zhi_heng_zhi.toUpperCase(),
    textY: wen_ben_wei_zhi_zong_zhi.toUpperCase(),
    width: kuan_du_2,
    maxLineNum: zui_da_hang_shu_zi_2,
  })
}

/**
 * hide lyric
 */
export const hideDesktopLyricView = async(): Promise<void> => {
  return LyricModule.hideDesktopLyric()
}


/**
 * play lyric
 * @param {Number} shi_jian_3 play time
 * @returns {Promise} Promise
 */
export const play = async(shi_jian_3: number): Promise<void> => {
  return LyricModule.play(shi_jian_3)
}

/**
 * pause lyric
 */
export const pause = async(): Promise<void> => {
  return LyricModule.pause()
}

/**
 * set lyric
 * @param ge_ci lyric str
 * @param fan_yi lyric translation
 * @param bian_liang_romalrc lyric translation
 */
export const setLyric = async(ge_ci: string, fan_yi: string, bian_liang_romalrc: string): Promise<void> => {
  return LyricModule.setLyric(ge_ci, fan_yi || '', bian_liang_romalrc || '')
}

export const setPlaybackRate = async(bei_su: number): Promise<void> => {
  return LyricModule.setPlaybackRate(bei_su)
}

/**
 * toggle show translation
 * @param shi_fou_xian_shi_fan_yi is show translation
 */
export const toggleTranslation = async(shi_fou_xian_shi_fan_yi: boolean): Promise<void> => {
  return LyricModule.toggleTranslation(shi_fou_xian_shi_fan_yi)
}

/**
 * toggle show roma lyric
 * @param shi_fou_xian_shi_bian_liang_roma is show roma lyric
 */
export const toggleRoma = async(shi_fou_xian_shi_bian_liang_roma: boolean): Promise<void> => {
  return LyricModule.toggleRoma(shi_fou_xian_shi_bian_liang_roma)
}

/**
 * toggle is lock lyric window
 * @param shi_fou_suo is lock lyric window
 */
export const toggleLock = async(shi_fou_suo: boolean): Promise<void> => {
  return LyricModule.toggleLock(shi_fou_suo)
}

/**
 * set color
 * @param bian_liang_unplay_yan_se
 * @param yi_bo_fang_yan_se
 * @param yin_ying_yan_se
 */
export const setColor = async(bian_liang_unplay_yan_se: string, yi_bo_fang_yan_se: string, yin_ying_yan_se: string): Promise<void> => {
  return LyricModule.setColor(bian_liang_unplay_yan_se, yi_bo_fang_yan_se, yin_ying_yan_se)
}

/**
 * set text alpha
 * @param bian_liang_alpha text alpha
 */
export const setAlpha = async(bian_liang_alpha: number): Promise<void> => {
  return LyricModule.setAlpha(huo_qu_bian_liang_alpha(bian_liang_alpha))
}

/**
 * set text size
 * @param da_xiao text size
 */
export const setTextSize = async(da_xiao: number): Promise<void> => {
  return LyricModule.setTextSize(huo_qu_wen_ben_da_xiao(da_xiao))
}

export const setShowToggleAnima = async(shi_fou_xian_shi_qie_huan_bian_liang_anima: boolean): Promise<void> => {
  return LyricModule.setShowToggleAnima(shi_fou_xian_shi_qie_huan_bian_liang_anima)
}

export const setSingleLine = async(shi_fou_dan_ge_hang: boolean): Promise<void> => {
  return LyricModule.setSingleLine(shi_fou_dan_ge_hang)
}

export const setPosition = async(heng_zhi: number, zong_zhi: number): Promise<void> => {
  return LyricModule.setPosition(heng_zhi, zong_zhi)
}

export const setMaxLineNum = async(zui_da_hang_shu_zi: number): Promise<void> => {
  return LyricModule.setMaxLineNum(zui_da_hang_shu_zi)
}

export const setWidth = async(kuan_du: number): Promise<void> => {
  return LyricModule.setWidth(kuan_du)
}

// export const fixViewPosition = async(): Promise<void> => {
//   return LyricModule.fixViewPosition()
// }

export const setLyricTextPosition = async(wen_ben_heng_zhi: LX.AppSetting['desktopLyric.textPosition.x'], wen_ben_zong_zhi: LX.AppSetting['desktopLyric.textPosition.y']): Promise<void> => {
  return LyricModule.setLyricTextPosition(wen_ben_heng_zhi.toUpperCase(), wen_ben_zong_zhi.toUpperCase())
}

export const checkOverlayPermission = async(): Promise<void> => {
  return LyricModule.checkOverlayPermission()
}

export const openOverlayPermissionActivity = async(): Promise<void> => {
  return LyricModule.openOverlayPermissionActivity()
}

export const onPositionChange = (chu_li_qi_2: (position: { x: number, y: number }) => void): () => void => {
  // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
  const shi_jian_bian_liang_emitter_2 = new NativeEventEmitter(LyricModule)
  const shi_jian_ting_qi_2 = shi_jian_bian_liang_emitter_2.addListener('set-position', shi_jian_2 => {
    chu_li_qi_2(shi_jian_2 as { x: number, y: number })
  })

  return () => {
    shi_jian_ting_qi_2.remove()
  }
}

export const onLyricLinePlay = (chu_li_qi: (lineInfo: { text: string, extendedLyrics: string[] }) => void): () => void => {
  // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
  const shi_jian_bian_liang_emitter = new NativeEventEmitter(LyricModule)
  const shi_jian_ting_qi = shi_jian_bian_liang_emitter.addListener('lyric-line-play', shi_jian => {
    chu_li_qi(shi_jian as { text: string, extendedLyrics: string[] })
  })

  return () => {
    shi_jian_ting_qi.remove()
  }
}


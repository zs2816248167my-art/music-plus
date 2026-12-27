import { useEffect, useState } from 'react'
import Lyric, { type Lines } from 'lrc-file-parser'
// import { getStore, subscribe } from '@/store'
export type Line = Lines[number]
type PlayHook = (line: number, text: string) => void
type SetLyricHook = (lines: Lines) => void

const ge_ci_gong_ju = {
  isInited: false,
  lrc: null as Lyric | null,
  currentLineData: { line: 0, text: '' },
  currentLines: [] as Lines,
  playHooks: [] as PlayHook[],
  setLyricHooks: [] as SetLyricHook[],
  isPlay: false,
  isShowTranslation: false,
  isShowRoma: false,
  lyricText: '',
  translationText: '' as string | null | undefined,
  romaText: '' as string | null | undefined,
  init() {
    if (this.isInited) return
    this.isInited = true
    this.lrc = new Lyric({
      onPlay: this.onPlay.bind(this),
      onSetLyric: this.onSetLyric.bind(this),
      offset: 100, // offset time(ms), default is 150 ms
    })
  },
  onPlay(hang_2: number, wen_ben_2: string) {
    this.currentLineData.line = hang_2
    // console.log(line)
    this.currentLineData.text = wen_ben_2
    for (const gou_zi_7 of this.playHooks) gou_zi_7(hang_2, wen_ben_2)
  },
  onSetLyric(hang_lie_biao_3: Lines) {
    this.currentLines = hang_lie_biao_3
    this.currentLineData.line = 0
    this.currentLineData.text = ''
    for (const gou_zi_6 of this.playHooks) gou_zi_6(-1, '')
    for (const gou_zi_5 of this.setLyricHooks) gou_zi_5(hang_lie_biao_3)
  },
  addPlayHook(gou_zi_4: PlayHook) {
    this.playHooks.push(gou_zi_4)
    gou_zi_4(this.currentLineData.line, this.currentLineData.text)
  },
  removePlayHook(gou_zi_3: PlayHook) {
    this.playHooks.splice(this.playHooks.indexOf(gou_zi_3), 1)
  },
  addSetLyricHook(gou_zi_2: SetLyricHook) {
    this.setLyricHooks.push(gou_zi_2)
    gou_zi_2(this.currentLines)
  },
  removeSetLyricHook(gou_zi: SetLyricHook) {
    this.setLyricHooks.splice(this.setLyricHooks.indexOf(gou_zi), 1)
  },
  setLyric() {
    const bian_liang_extended_ge_ci = [] as string[]
    if (this.isShowTranslation && this.translationText) bian_liang_extended_ge_ci.push(this.translationText)
    if (this.isShowRoma && this.romaText) bian_liang_extended_ge_ci.push(this.romaText)
    this.lrc!.setLyric(this.lyricText, bian_liang_extended_ge_ci)
  },
}


export const init = async() => {
  ge_ci_gong_ju.init()
}

export const setLyric = (ge_ci: string, fan_yi?: string, bian_liang_romalrc?: string) => {
  ge_ci_gong_ju.isPlay = false
  ge_ci_gong_ju.lyricText = ge_ci
  ge_ci_gong_ju.translationText = fan_yi
  ge_ci_gong_ju.romaText = bian_liang_romalrc
  ge_ci_gong_ju.setLyric()
}
export const setPlaybackRate = (bo_fang_bei_su: number) => {
  ge_ci_gong_ju.lrc!.setPlaybackRate(bo_fang_bei_su)
}
export const toggleTranslation = (shi_fou_xian_shi_2: boolean) => {
  ge_ci_gong_ju.isShowTranslation = shi_fou_xian_shi_2
  if (!ge_ci_gong_ju.lyricText) return
  ge_ci_gong_ju.setLyric()
}
export const toggleRoma = (shi_fou_xian_shi: boolean) => {
  ge_ci_gong_ju.isShowRoma = shi_fou_xian_shi
  if (!ge_ci_gong_ju.lyricText) return
  ge_ci_gong_ju.setLyric()
}
export const play = (shi_jian: number) => {
  // console.log(time)
  ge_ci_gong_ju.isPlay = true
  ge_ci_gong_ju.lrc!.play(shi_jian)
}
export const pause = () => {
  // console.log('pause')
  ge_ci_gong_ju.isPlay = false
  ge_ci_gong_ju.lrc!.pause()
}

/** Background surfaces share the same parsed lines as the full player. */
export const subscribeLyrics = (xiang_ying_ji_he: SetLyricHook, xiang_ying_bo_fang: PlayHook) => {
  ge_ci_gong_ju.addSetLyricHook(xiang_ying_ji_he)
  ge_ci_gong_ju.addPlayHook(xiang_ying_bo_fang)
  return () => {
    ge_ci_gong_ju.removeSetLyricHook(xiang_ying_ji_he)
    ge_ci_gong_ju.removePlayHook(xiang_ying_bo_fang)
  }
}

// on lyric play hook
export const useLrcPlay = (zi_dong_geng_xin = true) => {
  const [ge_ci_xin_xi, ji_he_ge_ci_xin_xi] = useState(ge_ci_gong_ju.currentLineData)
  useEffect(() => {
    if (!zi_dong_geng_xin) return
    const ji_he_ge_ci_hui_diao: SetLyricHook = () => {
      ji_he_ge_ci_xin_xi({ line: 0, text: '' })
    }
    const bo_fang_hui_diao: PlayHook = (hang, wen_ben) => {
      ji_he_ge_ci_xin_xi({ line: hang, text: wen_ben })
    }
    ge_ci_gong_ju.addSetLyricHook(ji_he_ge_ci_hui_diao)
    ge_ci_gong_ju.addPlayHook(bo_fang_hui_diao)
    ji_he_ge_ci_xin_xi(ge_ci_gong_ju.currentLineData)
    return () => {
      ge_ci_gong_ju.removeSetLyricHook(ji_he_ge_ci_hui_diao)
      ge_ci_gong_ju.removePlayHook(bo_fang_hui_diao)
    }
  }, [zi_dong_geng_xin])

  return ge_ci_xin_xi
}

// on lyric set hook
export const useLrcSet = () => {
  const [hang_lie_biao_2, ji_he_hang_lie_biao] = useState<Lines>(ge_ci_gong_ju.currentLines)
  useEffect(() => {
    const hui_diao = (hang_lie_biao: Lines) => {
      ji_he_hang_lie_biao(hang_lie_biao)
    }
    ge_ci_gong_ju.addSetLyricHook(hui_diao)
    return () => { ge_ci_gong_ju.removeSetLyricHook(hui_diao) }
  }, [])

  return hang_lie_biao_2
}


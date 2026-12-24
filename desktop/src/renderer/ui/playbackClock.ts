import { useSyncExternalStore } from 'react'

export interface PlaybackSnapshot {
  currentTime: number
  duration: number
  buffered: number
}

// 播放进度快照外部存储，避免高频播放进度变更引起全局组件树重渲染
const chu_shi_bo_fang_kuai_zhao: PlaybackSnapshot = { currentTime: 0, duration: 0, buffered: 0 }
let dang_qian_bo_fang_kuai_zhao = chu_shi_bo_fang_kuai_zhao
const ding_yue_jian_ting_qi_ji_he = new Set<() => void>()

const you_xian_shu_huo_gui_ling = (shu_zhi: number): number => (Number.isFinite(shu_zhi) && shu_zhi >= 0 ? shu_zhi : 0)

const fa_bu_bo_fang_kuai_zhao = (xia_yi_kuai_zhao: PlaybackSnapshot): void => {
  if (
    xia_yi_kuai_zhao.currentTime === dang_qian_bo_fang_kuai_zhao.currentTime &&
    xia_yi_kuai_zhao.duration === dang_qian_bo_fang_kuai_zhao.duration &&
    xia_yi_kuai_zhao.buffered === dang_qian_bo_fang_kuai_zhao.buffered
  ) return
  dang_qian_bo_fang_kuai_zhao = xia_yi_kuai_zhao
  ding_yue_jian_ting_qi_ji_he.forEach((jian_ting_qi) => jian_ting_qi())
}

export const setPlaybackTime = (
  dang_qian_shi_jian: number,
  zong_shi_chang: number,
  yi_huan_chong_shi_jian = dang_qian_bo_fang_kuai_zhao.buffered,
): void => {
  fa_bu_bo_fang_kuai_zhao({
    currentTime: you_xian_shu_huo_gui_ling(dang_qian_shi_jian),
    duration: you_xian_shu_huo_gui_ling(zong_shi_chang),
    buffered: you_xian_shu_huo_gui_ling(yi_huan_chong_shi_jian),
  })
}

export const getPlaybackSnapshot = (): PlaybackSnapshot => dang_qian_bo_fang_kuai_zhao

export const subscribePlayback = (jian_ting_qi: () => void): (() => void) => {
  ding_yue_jian_ting_qi_ji_he.add(jian_ting_qi)
  return () => ding_yue_jian_ting_qi_ji_he.delete(jian_ting_qi)
}

export const usePlaybackClock = (): PlaybackSnapshot =>
  useSyncExternalStore(subscribePlayback, getPlaybackSnapshot, getPlaybackSnapshot)

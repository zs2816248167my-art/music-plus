import playerActions from '@/store/player/action'

export const setNowPlayTime = (shi_jian_2: number) => {
  playerActions.setNowPlayTime(shi_jian_2)
}

export const setMaxplayTime = (shi_jian: number) => {
  playerActions.setMaxplayTime(shi_jian)
}

export const setProgress = (dang_qian_shi_jian: number, zong_shu_shi_jian: number) => {
  playerActions.setProgress(dang_qian_shi_jian, zong_shu_shi_jian)
}


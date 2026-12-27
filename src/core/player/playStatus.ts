import playerActions from '@/store/player/action'
import playerState from '@/store/player/state'


export const setIsPlay = (shu_zhi_2: boolean) => {
  if (playerState.isPlay == shu_zhi_2) return
  playerActions.setIsPlay(shu_zhi_2)
}


export const setStatusText = (shu_zhi: string) => {
  if (playerState.statusText == shu_zhi) return
  playerActions.setStatusText(shu_zhi)
}

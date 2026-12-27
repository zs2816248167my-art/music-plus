import { isActive } from '@/utils/tools'
import { useEffect, useState } from 'react'
import state, { type InitState } from './state'

export const usePlayerMusicInfo = () => {
  const [shu_zhi_6, geng_xin_6] = useState(state.musicInfo)

  useEffect(() => {
    global.state_event.on('playerMusicInfoChanged', geng_xin_6)
    return () => {
      global.state_event.off('playerMusicInfoChanged', geng_xin_6)
    }
  }, [])

  return shu_zhi_6
}

export const usePlayMusicInfo = () => {
  const [shu_zhi_5, geng_xin_5] = useState(state.playMusicInfo)

  useEffect(() => {
    global.state_event.on('playMusicInfoChanged', geng_xin_5)
    return () => {
      global.state_event.off('playMusicInfoChanged', geng_xin_5)
    }
  }, [])

  return shu_zhi_5
}

export const usePlayInfo = () => {
  const [shu_zhi_4, geng_xin_4] = useState(state.playInfo)

  useEffect(() => {
    global.state_event.on('playInfoChanged', geng_xin_4)
    return () => {
      global.state_event.off('playInfoChanged', geng_xin_4)
    }
  }, [])

  return shu_zhi_4
}

export const useStatusText = () => {
  const [shu_zhi_3, geng_xin_3] = useState(state.statusText)

  useEffect(() => {
    global.state_event.on('playStateTextChanged', geng_xin_3)
    return () => {
      global.state_event.off('playStateTextChanged', geng_xin_3)
    }
  }, [])

  return shu_zhi_3
}

export const useIsPlay = () => {
  const [shu_zhi_2, geng_xin_2] = useState(state.isPlay)

  useEffect(() => {
    global.state_event.on('playStateChanged', geng_xin_2)
    return () => {
      global.state_event.off('playStateChanged', geng_xin_2)
    }
  }, [])

  return shu_zhi_2
}

export const useProgress = (zi_dong_geng_xin = true) => {
  const [shu_zhi, geng_xin] = useState(state.progress)

  useEffect(() => {
    if (!zi_dong_geng_xin) return
    const chu_li_geng_xin = (jin_du: InitState['progress']) => {
      if (isActive()) geng_xin(jin_du)
    }
    geng_xin(state.progress)
    global.state_event.on('playProgressChanged', chu_li_geng_xin)
    return () => {
      global.state_event.off('playProgressChanged', chu_li_geng_xin)
    }
  }, [zi_dong_geng_xin])

  return shu_zhi
}

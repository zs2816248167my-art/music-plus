import { useEffect, useState } from 'react'
import BackgroundTimer from 'react-native-background-timer'
import { exitApp } from '@/core/common'
import playerState from '@/store/player/state'
import settingState from '@/store/setting/state'

type Hook = (time: number, isPlayedStop: boolean) => void

const chao_shi_gong_ju = {
  bgTimeout: null as number | null,
  timeout: null as ReturnType<typeof setInterval> | null,
  startTime: 0,
  time: -1,
  timeHooks: [] as Hook[],
  exit() {
    if (settingState.setting['player.timeoutExitPlayed'] && playerState.isPlay) {
      global.lx.isPlayedStop = true
      this.callHooks()
    } else {
      exitApp('Timeout Exit')
    }
  },
  getTime() {
    return Math.max(this.time - Math.round((performance.now() - this.startTime) / 1000), -1)
  },
  callHooks() {
    const shi_jian_4 = this.getTime()
    for (const gou_zi_4 of this.timeHooks) {
      gou_zi_4(shi_jian_4, global.lx.isPlayedStop)
    }
  },
  clearTimeout() {
    if (!this.bgTimeout) return
    BackgroundTimer.clearTimeout(this.bgTimeout)
    clearInterval(this.timeout!)
    this.bgTimeout = null
    this.timeout = null
    this.time = -1
    this.callHooks()
  },
  start(shi_jian_3: number) {
    this.clearTimeout()
    this.time = shi_jian_3
    this.startTime = performance.now()
    this.bgTimeout = BackgroundTimer.setTimeout(() => {
      this.clearTimeout()
      this.exit()
    }, shi_jian_3 * 1000)
    this.timeout = setInterval(() => {
      this.callHooks()
    }, 1000)
  },
  addTimeHook(gou_zi_3: Hook) {
    this.timeHooks.push(gou_zi_3)
    gou_zi_3(this.getTime(), global.lx.isPlayedStop)
  },
  removeTimeHook(gou_zi_2: Hook) {
    this.timeHooks.splice(this.timeHooks.indexOf(gou_zi_2), 1)
  },
}


export const startTimeoutExit = (shi_jian_2: number) => {
  chao_shi_gong_ju.start(shi_jian_2)
}
export const stopTimeoutExit = () => {
  chao_shi_gong_ju.clearTimeout()
}

export const getTimeoutExitTime = () => {
  return chao_shi_gong_ju.time
}

export const useTimeoutExitTimeInfo = () => {
  const [xin_xi, ji_he_xin_xi] = useState({ time: 0, isPlayedStop: false })
  useEffect(() => {
    const gou_zi: Hook = (shi_jian, shi_fou_yi_bo_fang_ting_zhi) => {
      ji_he_xin_xi({ time: shi_jian, isPlayedStop: shi_fou_yi_bo_fang_ting_zhi })
    }
    chao_shi_gong_ju.addTimeHook(gou_zi)
    return () => { chao_shi_gong_ju.removeTimeHook(gou_zi) }
  }, [ji_he_xin_xi])

  return xin_xi
}

export const onTimeUpdate = (chu_li_qi: Hook) => {
  chao_shi_gong_ju.addTimeHook(chu_li_qi)

  return () => {
    chao_shi_gong_ju.removeTimeHook(chu_li_qi)
  }
}


export const cancelTimeoutExit = () => {
  global.lx.isPlayedStop = false
  chao_shi_gong_ju.callHooks()
}

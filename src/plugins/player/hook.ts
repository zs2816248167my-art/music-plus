import { useEffect, useState, useRef } from 'react'
import TrackPlayer, { State, Event } from 'react-native-track-player'

/** Get current playback state and subsequent updatates  */
export const usePlaybackState = () => {
  const [zhuang_tai_4, ji_he_zhuang_tai_2] = useState(State.None)

  useEffect(() => {
    async function ji_he_bo_fang_qi_zhuang_tai() {
      const bo_fang_qi_zhuang_tai_2 = await TrackPlayer.getState()
      ji_he_zhuang_tai_2(bo_fang_qi_zhuang_tai_2)
    }

    void ji_he_bo_fang_qi_zhuang_tai()

    const zi_2 = TrackPlayer.addEventListener(Event.PlaybackState, shu_ju_2 => {
      ji_he_zhuang_tai_2(shu_ju_2.state as State)
    })

    return () => { zi_2.remove() }
  }, [])

  return zhuang_tai_4
}

/**
 * Attaches a handler to the given TrackPlayer events and performs cleanup on unmount
 * @param events - TrackPlayer events to subscribe to
 * @param handler - callback invoked when the event fires
 */
// export const useTrackPlayerEvents = (events, handler) => {
//   const savedHandler = useRef()

//   useEffect(() => {
//     savedHandler.current = handler
//   }, [handler])

//   useEffect(() => {
//     // eslint-disable-next-line no-undef
//     if (__DEV__) {
//       const allowedTypes = Object.values(Event)
//       const invalidTypes = events.filter(type => !allowedTypes.includes(type))
//       if (invalidTypes.length) {
//         console.warn(
//           'One or more of the events provided to useTrackPlayerEvents is ' +
//             `not a valid TrackPlayer event: ${invalidTypes.join("', '")}. ` +
//             'A list of available events can be found at ' +
//             'https://react-native-kit.github.io/react-native-track-player/documentation/#events',
//         )
//       }
//     }

//     const subs = events.map(event =>
//       TrackPlayer.addEventListener(event, payload => savedHandler.current({ ...payload, type: event })),
//     )

//     return () => subs.forEach(sub => sub.remove())
//   }, [events])
// }

const bian_liang_poll_qu_mu_bo_fang_qi_zhuang_tai_zu = [
  State.Playing,
  State.Buffering,
] as const
/**
 * Poll for track progress for the given interval (in miliseconds)
 * @param geng_xin_shi_chang - ms interval
 */
export function useProgress(geng_xin_shi_chang: number) {
  const [zhuang_tai_3, ji_he_zhuang_tai] = useState({ position: 0, duration: 0, buffered: 0 })
  const bo_fang_qi_zhuang_tai = usePlaybackState()
  const zhuang_tai_yin_yong = useRef(zhuang_tai_3)
  const shi_fou_yi_xie_zai_yin_yong = useRef(true)
  useEffect(() => {
    shi_fou_yi_xie_zai_yin_yong.current = false
    return () => {
      shi_fou_yi_xie_zai_yin_yong.current = true
    }
  }, [])

  const huo_qu_jin_du = async() => {
    const [wei_zhi, shi_chang_3, yi_huan_chong_3] = await Promise.all([
      TrackPlayer.getPosition(),
      TrackPlayer.getDuration(),
      TrackPlayer.getBufferedPosition(),
    ])
    // After the asynchronous code is executed, if the component has been uninstalled, do not update the status
    if (shi_fou_yi_xie_zai_yin_yong.current) return

    if (
      wei_zhi === zhuang_tai_yin_yong.current.position &&
      shi_chang_3 === zhuang_tai_yin_yong.current.duration &&
      yi_huan_chong_3 === zhuang_tai_yin_yong.current.buffered
    ) return

    const zhuang_tai_2 = { position: wei_zhi, duration: shi_chang_3, buffered: yi_huan_chong_3 }
    zhuang_tai_yin_yong.current = zhuang_tai_2
    ji_he_zhuang_tai(zhuang_tai_2)
  }

  useEffect(() => {
    // @ts-expect-error
    if (!bian_liang_poll_qu_mu_bo_fang_qi_zhuang_tai_zu.includes(bo_fang_qi_zhuang_tai)) return

    void huo_qu_jin_du()

    // eslint-disable-next-line @typescript-eslint/no-misused-promises
    const bian_liang_poll = setInterval(huo_qu_jin_du, geng_xin_shi_chang || 1000)
    return () => { clearInterval(bian_liang_poll) }
  }, [bo_fang_qi_zhuang_tai, geng_xin_shi_chang])

  return zhuang_tai_3
}

export function useBufferProgress() {
  const [jin_du, ji_he_jin_du] = useState(0)

  useEffect(() => {
    let shi_fou_yi_xie_zai = false
    let bian_liang_pre_yi_huan_chong = 0
    let shi_chang_2 = 0
    let shi_chang: ReturnType<typeof setInterval> | null = null

    const qing_kong_bian_liang_itv = () => {
      if (!shi_chang) return
      clearInterval(shi_chang)
      shi_chang = null
    }
    const geng_xin_huan_chong = async() => {
      const yi_huan_chong_2 = await (shi_chang_2 ? TrackPlayer.getBufferedPosition() : Promise.all([TrackPlayer.getBufferedPosition(), TrackPlayer.getDuration()]).then(([yi_huan_chong, nei_bu_shi_chang]) => {
        shi_chang_2 = nei_bu_shi_chang
        return yi_huan_chong
      }))
      // console.log('updateBuffer', buffered, duration, buffered > 0, buffered == duration)
      // After the asynchronous code is executed, if the component has been uninstalled, do not update the status
      if (yi_huan_chong_2 > 0 && yi_huan_chong_2 == shi_chang_2) qing_kong_bian_liang_itv()
      if (yi_huan_chong_2 == bian_liang_pre_yi_huan_chong || shi_fou_yi_xie_zai) return
      bian_liang_pre_yi_huan_chong = yi_huan_chong_2
      ji_he_jin_du(shi_chang_2 ? (yi_huan_chong_2 / shi_chang_2) : 0)
    }

    const zi = TrackPlayer.addEventListener(Event.PlaybackState, shu_ju => {
      switch (shu_ju.state) {
        case State.None:
          // console.log('state', 'None')
          ji_he_jin_du(0)
          break
        // case State.Ready:
        //   console.log('state', 'Ready')
        //   break
        // case State.Stopped:
        //   console.log('state', 'Stopped')
        //   break
        // case State.Paused:
        //   console.log('state', 'Paused')
        //   break
        // case State.Playing:
        //   console.log('state', 'Playing')
        //   break
        case State.Buffering:
          // console.log('state', 'Buffering')
          qing_kong_bian_liang_itv()
          shi_chang_2 = 0
          shi_chang = setInterval(geng_xin_huan_chong, 1000)
          void geng_xin_huan_chong()
          break
        // case State.Connecting:
        //   console.log('state', 'Connecting')
        //   break
        // default:
        //   console.log('playback-state', data)
        //   break
      }
    })

    void geng_xin_huan_chong()
    void TrackPlayer.getState().then((zhuang_tai) => {
      if (shi_fou_yi_xie_zai) return
      if (zhuang_tai == State.Buffering) {
        qing_kong_bian_liang_itv()
        shi_chang = setInterval(geng_xin_huan_chong, 1000)
      }
    }).catch(() => {})
    return () => {
      shi_fou_yi_xie_zai = true
      zi.remove()
      qing_kong_bian_liang_itv()
    }
  }, [])

  return jin_du
}

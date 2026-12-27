import { useEffect, useState } from 'react'
import state from './state'

export const useStatus = () => {
  const [shu_zhi, geng_xin] = useState(state.status)

  useEffect(() => {
    global.state_event.on('syncStatusUpdated', geng_xin)
    return () => {
      global.state_event.off('syncStatusUpdated', geng_xin)
    }
  }, [])

  return shu_zhi
}

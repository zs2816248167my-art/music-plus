import { useEffect, useState } from 'react'
import { state } from './state'
import { event } from './event'

export const useStatus = () => {
  const [shu_zhi_2, geng_xin_2] = useState(state.status)

  useEffect(() => {
    event.on('status_changed', geng_xin_2)
    return () => {
      event.off('status_changed', geng_xin_2)
    }
  }, [])

  return shu_zhi_2
}

export const useUserApiList = () => {
  const [shu_zhi, geng_xin] = useState(state.list)

  useEffect(() => {
    event.on('list_changed', geng_xin)
    return () => {
      event.off('list_changed', geng_xin)
    }
  }, [])

  return shu_zhi
}

import { useEffect, useState } from 'react'
import state from './state'
export const useAccountState = () => {
  const [, update] = useState(0)
  useEffect(() => {
    const listener = () => { update(value => value + 1) }
    global.state_event.on('accountSyncUpdated', listener)
    return () => global.state_event.off('accountSyncUpdated', listener)
  }, [])
  return state
}

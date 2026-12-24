import { useEffect, useState } from 'react'
import state from './state'
export const useAccountState = () => {
  const [, chu_fa_shua_xin] = useState(0)
  useEffect(() => {
    const jian_ting_qi = () => { chu_fa_shua_xin(ji_shu => ji_shu + 1) }
    global.state_event.on('accountSyncUpdated', jian_ting_qi)
    return () => global.state_event.off('accountSyncUpdated', jian_ting_qi)
  }, [])
  return state
}

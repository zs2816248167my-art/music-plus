import { useEffect, useState } from 'react'
import { state } from './state'
import { event } from './event'


export const useRuleNum = () => {
  const [shu_zi, ji_he_shu_zi] = useState(state.dislikeInfo.musicNames.size + state.dislikeInfo.singerNames.size + state.dislikeInfo.names.size)

  useEffect(() => {
    const chu_li_geng_xin = () => {
      ji_he_shu_zi(state.dislikeInfo.musicNames.size + state.dislikeInfo.singerNames.size + state.dislikeInfo.names.size)
    }
    event.on('dislike_changed', chu_li_geng_xin)
    return () => {
      event.off('dislike_changed', chu_li_geng_xin)
    }
  }, [])

  return shu_zi
}


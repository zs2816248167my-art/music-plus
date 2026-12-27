import { useEffect, useRef } from 'react'

export function useUnmounted() {
  const shi_fou_yi_xie_zai_yin_yong = useRef(false)
  useEffect(() => {
    shi_fou_yi_xie_zai_yin_yong.current = false
    return () => {
      shi_fou_yi_xie_zai_yin_yong.current = true
    }
  }, [])

  return shi_fou_yi_xie_zai_yin_yong
}

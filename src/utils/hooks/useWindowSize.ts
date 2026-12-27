import { useEffect, useState } from 'react'
import { type SizeHandler, windowSizeTools } from '@/utils/windowSizeTools'

export default () => {
  const [da_xiao_2, ji_he_da_xiao] = useState(windowSizeTools.getSize())

  useEffect(() => {
    const xiang_ying_bian_geng: SizeHandler = (da_xiao) => {
      ji_he_da_xiao(da_xiao)
    }

    const yi_chu = windowSizeTools.onSizeChanged(xiang_ying_bian_geng)
    return () => {
      yi_chu()
    }
  }, [])

  return da_xiao_2
}

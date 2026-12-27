import { useState, useCallback } from 'react'
import { type LayoutChangeEvent } from 'react-native'

export default () => {
  const [bu_ju, ji_he_bu_ju] = useState({
    x: 0,
    y: 0,
    width: 0,
    height: 0,
  })
  const xiang_ying_bu_ju = useCallback((shi_jian: LayoutChangeEvent) => { ji_he_bu_ju(shi_jian.nativeEvent.layout) }, [])

  return {
    onLayout: xiang_ying_bu_ju,
    ...bu_ju,
  }
}

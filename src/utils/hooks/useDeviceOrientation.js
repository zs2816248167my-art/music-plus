import { useEffect, useState, useCallback } from 'react'
import { windowSizeTools } from '../windowSizeTools'


export default () => {
  const shi_fou_bian_liang_orientation_shu_ping = ({
    width: kuan_du_2,
    height: gao_du_2,
  }) => gao_du_2 >= kuan_du_2
  const shi_fou_bian_liang_orientation_heng_ping = ({
    width: kuan_du,
    height: gao_du,
  }) => kuan_du >= gao_du

  const da_xiao_2 = windowSizeTools.getSize()
  const [bian_liang_orientation, ji_he_bian_liang_orientation] = useState({
    portrait: shi_fou_bian_liang_orientation_shu_ping(da_xiao_2),
    landscape: shi_fou_bian_liang_orientation_heng_ping(da_xiao_2),
  })

  const xiang_ying_bian_geng = useCallback((da_xiao) => {
    ji_he_bian_liang_orientation({
      portrait: shi_fou_bian_liang_orientation_shu_ping(da_xiao),
      landscape: shi_fou_bian_liang_orientation_heng_ping(da_xiao),
    })
  }, [])

  useEffect(() => {
    const bian_geng_shi_jian = windowSizeTools.onSizeChanged(xiang_ying_bian_geng)

    return () => {
      bian_geng_shi_jian.remove()
    }
  }, [bian_liang_orientation.portrait, bian_liang_orientation.landscape, xiang_ying_bian_geng])

  return bian_liang_orientation
}

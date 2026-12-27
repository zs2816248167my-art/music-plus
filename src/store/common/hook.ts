import { type COMPONENT_IDS } from '@/config/constant'
import { useEffect, useState } from 'react'
import state, { type InitState } from './state'

export const useFontSize = () => {
  const [shu_zhi_7, geng_xin_7] = useState(state.fontSize)

  useEffect(() => {
    global.state_event.on('fontSizeUpdated', geng_xin_7)
    return () => {
      global.state_event.off('fontSizeUpdated', geng_xin_7)
    }
  }, [])

  return shu_zhi_7
}

export const useStatusbarHeight = () => {
  const [shu_zhi_6, geng_xin_6] = useState(state.statusbarHeight)

  useEffect(() => {
    global.state_event.on('statusbarHeightUpdated', geng_xin_6)
    return () => {
      global.state_event.off('statusbarHeightUpdated', geng_xin_6)
    }
  }, [])

  return shu_zhi_6
}

export const useComponentIds = () => {
  const [shu_zhi_5, geng_xin_5] = useState(state.componentIds)

  useEffect(() => {
    global.state_event.on('componentIdsUpdated', geng_xin_5)
    return () => {
      global.state_event.off('componentIdsUpdated', geng_xin_5)
    }
  }, [])

  return shu_zhi_5
}

const you_ke_jian = (ke_jian_ming_cheng_zu_2: COMPONENT_IDS[], biao_shi_zu_2: InitState['componentIds']) => {
  const ming_cheng_zu = Object.keys(biao_shi_zu_2)
  return ming_cheng_zu.length == ke_jian_ming_cheng_zu_2.length ? ke_jian_ming_cheng_zu_2.every(shu_liang => ming_cheng_zu.includes(shu_liang)) : false
}
export const usePageVisible = (ke_jian_ming_cheng_zu: COMPONENT_IDS[], xiang_ying_bian_geng: (visible: boolean) => void) => {
  useEffect(() => {
    let ke_jian = you_ke_jian(ke_jian_ming_cheng_zu, state.componentIds)
    const bian_liang_handlecheck = (biao_shi_zu: InitState['componentIds']) => {
      const xiang_ying = you_ke_jian(ke_jian_ming_cheng_zu, biao_shi_zu)
      // console.log(visible, res, res == visible)
      if (xiang_ying == ke_jian) return
      ke_jian = xiang_ying
      xiang_ying_bian_geng(ke_jian)
    }
    global.state_event.on('componentIdsUpdated', bian_liang_handlecheck)
    return () => {
      global.state_event.off('componentIdsUpdated', bian_liang_handlecheck)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
}


export const useAssertApiSupport = (lai_yuan: LX.Source) => {
  const [shu_zhi_4, geng_xin_4] = useState(global.lx.qualityList[lai_yuan] != null || lai_yuan == 'local')

  useEffect(() => {
    const chu_li_geng_xin = () => {
      geng_xin_4(global.lx.qualityList[lai_yuan] != null || lai_yuan == 'local')
    }

    global.state_event.on('apiSourceUpdated', chu_li_geng_xin)
    return () => {
      global.state_event.off('apiSourceUpdated', chu_li_geng_xin)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return shu_zhi_4
}


export const useNavActiveId = () => {
  const [shu_zhi_3, geng_xin_3] = useState(state.navActiveId)

  useEffect(() => {
    global.state_event.on('navActiveIdUpdated', geng_xin_3)
    return () => {
      global.state_event.off('navActiveIdUpdated', geng_xin_3)
    }
  }, [])

  return shu_zhi_3
}

export const useBgPic = () => {
  const [shu_zhi_2, geng_xin_2] = useState(state.bgPic)

  useEffect(() => {
    global.state_event.on('bgPicUpdated', geng_xin_2)
    return () => {
      global.state_event.off('bgPicUpdated', geng_xin_2)
    }
  }, [])

  return shu_zhi_2
}


export const useSourceNames = () => {
  const [shu_zhi, geng_xin] = useState(state.sourceNames)

  useEffect(() => {
    global.state_event.on('sourceNamesUpdated', geng_xin)
    return () => {
      global.state_event.off('sourceNamesUpdated', geng_xin)
    }
  }, [])

  return shu_zhi
}


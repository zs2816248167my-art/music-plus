import { useEffect, useState } from 'react'
import state, { type InitState } from './state'
import { getListMusics } from '@/core/list'

export const useMyList = () => {
  const [lie_biao_zu_2, ji_he_lie_biao_2] = useState(state.allList)
  lie_biao_zu_2[0].name = global.i18n.t('list_name_default')
  lie_biao_zu_2[1].name = global.i18n.t('list_name_love')

  useEffect(() => {
    const chu_li_pei_zhi_geng_xin = (jian_ming_zu: Array<keyof LX.AppSetting>) => {
      if (!jian_ming_zu.includes('common.langId')) return
      ji_he_lie_biao_2((lie_biao_zu) => {
        lie_biao_zu[0].name = global.i18n.t('list_name_default')
        lie_biao_zu[1].name = global.i18n.t('list_name_love')
        return [...lie_biao_zu]
      })
    }
    global.state_event.on('mylistUpdated', ji_he_lie_biao_2)
    global.state_event.on('configUpdated', chu_li_pei_zhi_geng_xin)
    return () => {
      global.state_event.off('mylistUpdated', ji_he_lie_biao_2)
      global.state_event.off('configUpdated', chu_li_pei_zhi_geng_xin)
    }
  }, [])

  return lie_biao_zu_2
}

export const useActiveListId = () => {
  const [biao_shi, ji_he_biao_shi] = useState(state.activeListId)

  useEffect(() => {
    global.state_event.on('mylistToggled', ji_he_biao_shi)
    return () => {
      global.state_event.off('mylistToggled', ji_he_biao_shi)
    }
  }, [])

  return biao_shi
}


export const useMusicList = () => {
  const [lie_biao_4, ji_he_lie_biao] = useState<LX.List.ListMusics>([])

  useEffect(() => {
    const chu_li_qie_huan = (ji_huo_lie_biao_shi: string) => {
      void getListMusics(ji_huo_lie_biao_shi).then((lie_biao_3) => {
        ji_he_lie_biao([...lie_biao_3])
      })
    }
    const chu_li_bian_geng = (biao_shi_zu: string[]) => {
      if (!biao_shi_zu.includes(state.activeListId)) return
      void getListMusics(state.activeListId).then((lie_biao_2) => {
        ji_he_lie_biao([...lie_biao_2])
      })
    }
    global.state_event.on('mylistToggled', chu_li_qie_huan)
    global.app_event.on('myListMusicUpdate', chu_li_bian_geng)

    chu_li_qie_huan(state.activeListId)

    return () => {
      global.state_event.off('mylistToggled', chu_li_qie_huan)
      global.app_event.off('myListMusicUpdate', chu_li_bian_geng)
    }
  }, [])

  return lie_biao_4
}

export const useMusicExistsList = (lie_biao: LX.List.MyListInfo, yin_yue_xin_xi: LX.Music.MusicInfo) => {
  const [shi_fou_bian_liang_exists, ji_he_bian_liang_exists] = useState(false)

  useEffect(() => {
    void getListMusics(lie_biao.id).then((yin_yue_zu) => {
      ji_he_bian_liang_exists(yin_yue_zu.some(wen_ben => wen_ben.id == yin_yue_xin_xi.id))
    })
  }, [lie_biao.id, yin_yue_xin_xi.id])

  return shi_fou_bian_liang_exists
}

export const useListFetching = (lie_biao_shi: string) => {
  const [la_qu_zhong, ji_he_la_qu_zhong] = useState(!!state.fetchingListStatus[lie_biao_shi])

  useEffect(() => {
    let shang_yi_zhuang_tai = state.fetchingListStatus[lie_biao_shi]
    const chu_li_geng_xin = (zhuang_tai: InitState['fetchingListStatus']) => {
      let dang_qian_zhuang_tai = zhuang_tai[lie_biao_shi]
      if (dang_qian_zhuang_tai == null || shang_yi_zhuang_tai == zhuang_tai[lie_biao_shi]) return
      ji_he_la_qu_zhong(shang_yi_zhuang_tai = dang_qian_zhuang_tai)
    }
    global.state_event.on('fetchingListStatusUpdated', chu_li_geng_xin)
    return () => {
      global.state_event.off('fetchingListStatusUpdated', chu_li_geng_xin)
    }
  }, [lie_biao_shi])

  return la_qu_zhong
}


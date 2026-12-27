import { getMusicUrl } from '@/core/music'
import { getNextPlayMusicInfo, resetRandomNextMusicInfo } from '@/core/player/player'
import { checkUrl } from '@/utils/request'
import playerState from '@/store/player/state'
import { isCached } from '@/plugins/player/utils'


const yu_jia_zai_yin_yue_xin_xi = {
  isLoading: false,
  preProgress: 0,
  info: null as LX.Player.PlayMusicInfo | null,
}
const chong_zhi_yu_jia_zai_xin_xi = () => {
  yu_jia_zai_yin_yue_xin_xi.preProgress = 0
  yu_jia_zai_yin_yue_xin_xi.info = null
  yu_jia_zai_yin_yue_xin_xi.isLoading = false
}
const yu_jia_zai_xia_yi_yin_yue_di_zhi = async(dang_qian_shi_jian: number) => {
  if (yu_jia_zai_yin_yue_xin_xi.isLoading || dang_qian_shi_jian < 3 || (yu_jia_zai_yin_yue_xin_xi.preProgress > 0 && dang_qian_shi_jian - yu_jia_zai_yin_yue_xin_xi.preProgress < 3)) return
  yu_jia_zai_yin_yue_xin_xi.isLoading = true
  yu_jia_zai_yin_yue_xin_xi.preProgress = dang_qian_shi_jian
  console.log('preload next music url')
  const xin_xi = await getNextPlayMusicInfo()
  if (xin_xi) {
    yu_jia_zai_yin_yue_xin_xi.info = xin_xi
    const di_zhi_2 = await getMusicUrl({ musicInfo: xin_xi.musicInfo }).catch(() => '')
    if (di_zhi_2) {
      console.log('preload url', di_zhi_2)
      const [yi_huan_cun, bian_liang_available] = await Promise.all([isCached(di_zhi_2), checkUrl(di_zhi_2).then(() => true).catch(() => false)])
      if (!yi_huan_cun && !bian_liang_available) {
        const di_zhi = await getMusicUrl({ musicInfo: xin_xi.musicInfo, isRefresh: true }).catch(() => '')
        console.log('preload url refresh', di_zhi)
      }
    }
  }
  yu_jia_zai_yin_yue_xin_xi.isLoading = false
}

export default () => {
  const ji_he_jin_du = (shi_jian: number) => {
    if (!playerState.musicInfo.id) return
    if (shi_jian <= 0) yu_jia_zai_yin_yue_xin_xi.preProgress = 0
  }

  const chu_li_ji_he_bo_fang_xin_xi = () => {
    chong_zhi_yu_jia_zai_xin_xi()
  }

  const chu_li_pei_zhi_yi_geng_xin: typeof global.state_event.configUpdated = (jian_ming_zu, she_zhi) => {
    if (!jian_ming_zu.includes('player.togglePlayMethod')) return
    if (!yu_jia_zai_yin_yue_xin_xi.info || yu_jia_zai_yin_yue_xin_xi.info.isTempPlay) return
    resetRandomNextMusicInfo()
    yu_jia_zai_yin_yue_xin_xi.info = null
    yu_jia_zai_yin_yue_xin_xi.preProgress = 0
  }

  const chu_li_bo_fang_jin_du_yi_bian_geng: typeof global.state_event.playProgressChanged = (jin_du) => {
    const shi_chang = jin_du.maxPlayTime
    if (jin_du.nowPlayTime >= 3 && !yu_jia_zai_yin_yue_xin_xi.info) {
      void yu_jia_zai_xia_yi_yin_yue_di_zhi(jin_du.nowPlayTime)
    } else if (shi_chang > 10 && shi_chang - jin_du.nowPlayTime < 10 && !yu_jia_zai_yin_yue_xin_xi.info) {
      void yu_jia_zai_xia_yi_yin_yue_di_zhi(jin_du.nowPlayTime)
    }
  }

  global.app_event.on('setProgress', ji_he_jin_du)
  global.app_event.on('musicToggled', chu_li_ji_he_bo_fang_xin_xi)
  global.state_event.on('configUpdated', chu_li_pei_zhi_yi_geng_xin)
  global.state_event.on('playProgressChanged', chu_li_bo_fang_jin_du_yi_bian_geng)
}

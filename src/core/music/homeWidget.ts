import { DeviceEventEmitter, NativeModules } from 'react-native'
import { defaultHeaders } from '@/components/common/Image'
import { getListMusics } from '@/core/list'
import { getListeningReport, getRecentTracks, LIBRARY_EVENT } from '@/core/music/library'
import { LIST_IDS } from '@/config/constant'

interface ShortcutArtworks {
  favorites?: string
  recent?: string
  recommendation?: string
  report?: string
  artworkUserAgent?: string
}

const xiao_zu_jian = NativeModules.MusicHomeWidget as {
  updateShortcutArtworks: (artworks: ShortcutArtworks) => void
} | undefined

const gui_fan_hua_feng_mian = (zhi?: string | null) => {
  if (!zhi) return ''
  return zhi.startsWith('/') ? `file://${zhi}` : zhi
}

export const updateHomeWidgetRecommendationArtwork = (feng_mian?: string | null) => {
  if (!feng_mian?.trim()) return
  xiao_zu_jian?.updateShortcutArtworks({
    recommendation: gui_fan_hua_feng_mian(feng_mian),
    artworkUserAgent: defaultHeaders['User-Agent'],
  })
}

export const startHomeWidgetArtworkSync = () => {
  if (!xiao_zu_jian) return () => {}

  let huo_yue = true
  let ban_ben_hao = 0
  let ding_shi_qi: ReturnType<typeof setTimeout> | undefined

  const tong_bu = async() => {
    const dang_qian_ban_ben_hao = ++ban_ben_hao
    const [shou_cang_lie_biao_jie_guo, zui_jin_jie_guo, bao_gao_jie_guo] = await Promise.allSettled([
      getListMusics(LIST_IDS.LOVE),
      getRecentTracks(),
      getListeningReport('day'),
    ])
    if (!huo_yue || dang_qian_ban_ben_hao != ban_ben_hao) return

    const zui_jin = zui_jin_jie_guo.status == 'fulfilled' ? zui_jin_jie_guo.value : []
    const zui_jin_feng_mian = gui_fan_hua_feng_mian(zui_jin[0]?.music.meta?.picUrl)
    const feng_mian_lie_biao: ShortcutArtworks = {
      artworkUserAgent: defaultHeaders['User-Agent'],
    }
    if (shou_cang_lie_biao_jie_guo.status == 'fulfilled') {
      feng_mian_lie_biao.favorites = gui_fan_hua_feng_mian(shou_cang_lie_biao_jie_guo.value[0]?.meta?.picUrl) || zui_jin_feng_mian
    } else {
      feng_mian_lie_biao.favorites = zui_jin_feng_mian
    }
    if (zui_jin_jie_guo.status == 'fulfilled') {
      feng_mian_lie_biao.recent = zui_jin_feng_mian
    }
    feng_mian_lie_biao.recommendation = zui_jin_feng_mian
    if (bao_gao_jie_guo.status == 'fulfilled') {
      const bang_shou_qu_mu = bao_gao_jie_guo.value.topSong?.track
      const hou_bei = bang_shou_qu_mu && zui_jin.find(xiang => xiang.music.id == bang_shou_qu_mu.id)?.music.meta?.picUrl
      const bang_shou_feng_mian = bang_shou_qu_mu?.picUrl?.trim() ? bang_shou_qu_mu.picUrl : hou_bei
      feng_mian_lie_biao.report = gui_fan_hua_feng_mian(bang_shou_feng_mian) || zui_jin_feng_mian
    } else {
      feng_mian_lie_biao.report = zui_jin_feng_mian
    }
    xiao_zu_jian.updateShortcutArtworks(feng_mian_lie_biao)
  }

  const an_pai_tong_bu = () => {
    if (ding_shi_qi) clearTimeout(ding_shi_qi)
    ding_shi_qi = setTimeout(() => { void tong_bu() }, 250)
  }

  const qu_ku_subscription = DeviceEventEmitter.addListener(LIBRARY_EVENT, an_pai_tong_bu)
  const jian_ting_lie_biao_geng_xin = () => { an_pai_tong_bu() }
  global.app_event.on('myListMusicUpdate', jian_ting_lie_biao_geng_xin)
  void tong_bu()

  return () => {
    huo_yue = false
    ban_ben_hao++
    if (ding_shi_qi) clearTimeout(ding_shi_qi)
    qu_ku_subscription.remove()
    global.app_event.off('myListMusicUpdate', jian_ting_lie_biao_geng_xin)
  }
}

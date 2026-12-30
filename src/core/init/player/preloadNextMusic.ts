import { getMusicUrl } from '@/core/music'
import { getPlayQuality } from '@/core/music/utils'
import { getNextPlayMusicInfo, resetRandomNextMusicInfo } from '@/core/player/player'
import { saveTrackCacheMeta } from '@/utils/data'
import playerState from '@/store/player/state'
import settingState from '@/store/setting/state'
import { buildAudioCacheKey, buildAudioRequestHeaders, getCacheStatus, prefetchToCache } from '@/plugins/player/utils'


const yu_jia_zai_yin_yue_xin_xi = {
  isLoading: false,
  preProgress: 0,
  loadedKey: '',
  info: null as LX.Player.PlayMusicInfo | null,
}
const chong_zhi_yu_jia_zai_xin_xi = () => {
  yu_jia_zai_yin_yue_xin_xi.preProgress = 0
  yu_jia_zai_yin_yue_xin_xi.loadedKey = ''
  yu_jia_zai_yin_yue_xin_xi.info = null
  yu_jia_zai_yin_yue_xin_xi.isLoading = false
}

const yu_jia_zai_xia_yi_yin_yue_di_zhi = async(dang_qian_shi_jian: number) => {
  if (
    yu_jia_zai_yin_yue_xin_xi.isLoading ||
    dang_qian_shi_jian < 1.5 ||
    (yu_jia_zai_yin_yue_xin_xi.preProgress > 0 && dang_qian_shi_jian - yu_jia_zai_yin_yue_xin_xi.preProgress < 3)
  ) return
  yu_jia_zai_yin_yue_xin_xi.isLoading = true
  yu_jia_zai_yin_yue_xin_xi.preProgress = dang_qian_shi_jian
  try {
    const xin_xi = await getNextPlayMusicInfo()
    if (!xin_xi) return
    const yuan_qu = 'progress' in xin_xi.musicInfo ? xin_xi.musicInfo.metadata.musicInfo : xin_xi.musicInfo
    const yin_yuan_biao_shi = settingState.setting['common.apiSource'] ?? ''
    if (yuan_qu.source == 'local' || 'progress' in xin_xi.musicInfo) {
      const ben_di_jian = `${yin_yuan_biao_shi}:${yuan_qu.source}:${yuan_qu.id}:local`
      if (yu_jia_zai_yin_yue_xin_xi.loadedKey === ben_di_jian) return
      yu_jia_zai_yin_yue_xin_xi.info = xin_xi
      yu_jia_zai_yin_yue_xin_xi.loadedKey = ben_di_jian
      return
    }
    const mu_biao_yin_zhi = getPlayQuality(settingState.setting['player.playQuality'], yuan_qu)
    const qu_mu_jian = `${yin_yuan_biao_shi}:${yuan_qu.source}:${yuan_qu.id}:${mu_biao_yin_zhi}`
    if (yu_jia_zai_yin_yue_xin_xi.loadedKey === qu_mu_jian) return
    const huan_cun_jian = buildAudioCacheKey(yin_yuan_biao_shi, yuan_qu.source, yuan_qu.id, mu_biao_yin_zhi)

    // 先查本地 ExoPlayer SimpleCache：已整曲或已有首段连续缓存时直接跳过联网解析与无谓 HEAD 校验
    const huan_cun_zhuang_tai = await getCacheStatus(huan_cun_jian)
    if (huan_cun_zhuang_tai.fullyCached || huan_cun_zhuang_tai.hasStart) {
      yu_jia_zai_yin_yue_xin_xi.info = xin_xi
      yu_jia_zai_yin_yue_xin_xi.loadedKey = qu_mu_jian
      return
    }

    const di_zhi_2 = await getMusicUrl({ musicInfo: xin_xi.musicInfo }).catch(() => '')
    if (!di_zhi_2) return
    const qing_qiu_tou = buildAudioRequestHeaders(di_zhi_2)
    // 将下一曲前 384 KiB 真实预下载写入 ExoPlayer 同一个 SimpleCache（有硬字节上限防护）
    const yi_xie_ru = await prefetchToCache(di_zhi_2, huan_cun_jian, 384 * 1024, qing_qiu_tou)
    if (yi_xie_ru) {
      saveTrackCacheMeta(`${yin_yuan_biao_shi}:${yuan_qu.source}:${yuan_qu.id}:${mu_biao_yin_zhi}`, {
        cacheKey: huan_cun_jian,
        apiId: yin_yuan_biao_shi,
        source: yuan_qu.source,
        musicId: yuan_qu.id,
        quality: mu_biao_yin_zhi,
        url: di_zhi_2,
        updatedAt: Date.now(),
      })
      yu_jia_zai_yin_yue_xin_xi.info = xin_xi
      yu_jia_zai_yin_yue_xin_xi.loadedKey = qu_mu_jian
    }
  } finally {
    yu_jia_zai_yin_yue_xin_xi.isLoading = false
  }
}

export default () => {
  const ji_he_jin_du = (shi_jian: number) => {
    if (!playerState.musicInfo.id) return
    if (shi_jian <= 0) yu_jia_zai_yin_yue_xin_xi.preProgress = 0
  }

  const chu_li_ji_he_bo_fang_xin_xi = () => {
    chong_zhi_yu_jia_zai_xin_xi()
  }

  const chu_li_pei_zhi_yi_geng_xin: typeof global.state_event.configUpdated = (jian_ming_zu) => {
    if (!jian_ming_zu.includes('player.togglePlayMethod')) return
    if (!yu_jia_zai_yin_yue_xin_xi.info || yu_jia_zai_yin_yue_xin_xi.info.isTempPlay) return
    resetRandomNextMusicInfo()
    yu_jia_zai_yin_yue_xin_xi.info = null
    yu_jia_zai_yin_yue_xin_xi.loadedKey = ''
    yu_jia_zai_yin_yue_xin_xi.preProgress = 0
  }

  const chu_li_bo_fang_jin_du_yi_bian_geng: typeof global.state_event.playProgressChanged = (jin_du) => {
    const shi_chang = jin_du.maxPlayTime
    if (jin_du.nowPlayTime >= 1.5 && !yu_jia_zai_yin_yue_xin_xi.loadedKey) {
      void yu_jia_zai_xia_yi_yin_yue_di_zhi(jin_du.nowPlayTime)
    } else if (shi_chang > 10 && shi_chang - jin_du.nowPlayTime < 10 && !yu_jia_zai_yin_yue_xin_xi.loadedKey) {
      void yu_jia_zai_xia_yi_yin_yue_di_zhi(jin_du.nowPlayTime)
    }
  }

  global.app_event.on('setProgress', ji_he_jin_du)
  global.app_event.on('musicToggled', chu_li_ji_he_bo_fang_xin_xi)
  global.state_event.on('configUpdated', chu_li_pei_zhi_yi_geng_xin)
  global.state_event.on('playProgressChanged', chu_li_bo_fang_jin_du_yi_bian_geng)
}

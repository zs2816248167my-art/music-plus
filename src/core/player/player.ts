import {
  isInitialized,
  initial as playerInitial,
  isEmpty,
  setPause,
  setPlay,
  setResource,
  setStop,
  initTrackInfo,
  getPosition,
  prepareSwitch as preparePlayerSwitch,
  buildAudioCacheKey,
  buildAudioRequestHeaders,
  getCacheStatus,
  removeCache,
  prefetchToCache,
} from '@/plugins/player'
import {
  setStatusText,
} from '@/core/player/playStatus'
import playerState from '@/store/player/state'
import settingState from '@/store/setting/state'
import {
  getList,
  setPlayMusicInfo,
  setMusicInfo,
  setPlayListId,
} from '@/core/player/playInfo'
import {
  clearPlayedList,
  addPlayedList,
  removePlayedList,
} from '@/core/player/playedList'
import {
  clearTempPlayeList,
  removeTempPlayList,
} from '@/core/player/tempPlayList'
import { getMusicUrl, getPicPath, getLyricInfo } from '@/core/music'
import { getPlayQuality } from '@/core/music/utils'
import {
  hasMusicUrlMemoryCache,
  getTrackCacheMeta,
  getTrackCacheMetaSync,
  saveTrackCacheMeta,
  removeTrackCacheMeta,
} from '@/utils/data'
import { requestMsg } from '@/utils/message'
import { getRandom } from '@/utils/common'
import { createPlaybackUrlResolver, isEncryptedAudioUrl, withPlaybackTimeout } from './urlResolver'
import { filterList } from './utils'
import BackgroundTimer from 'react-native-background-timer'
import { checkIgnoringBatteryOptimization, checkNotificationPermission } from '@/utils/tools'
import { LIST_IDS } from '@/config/constant'
import { addListMusics, removeListMusics, updateListMusics } from '@/core/list'
import { addDislikeInfo } from '@/core/dislikeList'
import { setNowPlayTime } from './progress'
import { setApiSource } from '@/core/apiSource'
import { markPlayStart, markUrlResolved, markCacheChecked, markNativeSubmitted } from './ttfs'

const zhun_bei_qie_huan = () => {
  if (typeof preparePlayerSwitch == 'function') preparePlayerSwitch()
}

// import { checkMusicFileAvailable } from '@renderer/utils/music'

const chuang_jian_yan_chi_xia_yi_ge_chao_shi = (yan_chi: number) => {
  let chao_shi: number | null
  const qing_kong_yan_chi_xia_yi_ge_chao_shi = () => {
    // console.log(this.timeout)
    if (chao_shi) {
      BackgroundTimer.clearTimeout(chao_shi)
      chao_shi = null
    }
  }

  const tian_jia_yan_chi_xia_yi_ge_chao_shi = () => {
    qing_kong_yan_chi_xia_yi_ge_chao_shi()
    chao_shi = BackgroundTimer.setTimeout(() => {
      chao_shi = null
      if (global.lx.isPlayedStop) return
      console.log('delay next timeout timeout', yan_chi)
      void playNext(true)
    }, yan_chi)
  }

  return {
    clearDelayNextTimeout: qing_kong_yan_chi_xia_yi_ge_chao_shi,
    addDelayNextTimeout: tian_jia_yan_chi_xia_yi_ge_chao_shi,
  }
}
const { addDelayNextTimeout: tian_jia_yan_chi_xia_yi_ge_chao_shi, clearDelayNextTimeout: qing_kong_yan_chi_xia_yi_ge_chao_shi } = chuang_jian_yan_chi_xia_yi_ge_chao_shi(5000)
const { addDelayNextTimeout: tian_jia_jia_zai_chao_shi, clearDelayNextTimeout: qing_kong_jia_zai_chao_shi } = chuang_jian_yan_chi_xia_yi_ge_chao_shi(100000)

const chuang_jian_bian_liang_getting_di = (ge_qu_xin_xi: LX.Music.MusicInfo | LX.Download.ListItem) => {
  const qu_mu_xiang_xin_xi = 'progress' in ge_qu_xin_xi ? ge_qu_xin_xi.metadata.musicInfo.meta.toggleMusicInfo : ge_qu_xin_xi.meta.toggleMusicInfo
  return `${ge_qu_xin_xi.id}_${qu_mu_xiang_xin_xi?.id ?? ''}`
}
let di_zhi_xuan_ze: typeof playerState.playMusicInfo | undefined
let di_zhi_xuan_ze_biao_shi_biao_shi = ''
let di_zhi_xuan_ze_ban_ben = 0
let di_zhi_yin_yuan_lai_yuan: string | undefined
let jie_xi_bo_fang_di_zhi: ReturnType<typeof createPlaybackUrlResolver>
let huo_yue_di_zhi_qing_qiu: object | null = null
let shang_ci_cache_only_jian = ''

export const setMusicUrl = (ge_qu_xin_xi: LX.Player.PlayMusic, shi_fou_shua_xin = false, qiang_zhi_shou_xuan = false) => {
  const xuan_ze = playerState.playMusicInfo
  const xuan_ze_biao_shi_biao_shi = chuang_jian_bian_liang_getting_di(ge_qu_xin_xi)
  if (xuan_ze.musicInfo !== ge_qu_xin_xi || global.lx.isPlayedStop) return
  const yin_yuan_lai_yuan = settingState.setting['common.apiSource']
  const yi_bian_geng = di_zhi_xuan_ze !== xuan_ze || di_zhi_xuan_ze_biao_shi_biao_shi != xuan_ze_biao_shi_biao_shi || di_zhi_yin_yuan_lai_yuan != yin_yuan_lai_yuan
  if (yi_bian_geng) di_zhi_xuan_ze_ban_ben++
  const ban_ben = di_zhi_xuan_ze_ban_ben
  const shi_fou_dang_qian = () => playerState.playMusicInfo === xuan_ze &&
    chuang_jian_bian_liang_getting_di(ge_qu_xin_xi) == xuan_ze_biao_shi_biao_shi && ban_ben == di_zhi_xuan_ze_ban_ben &&
    settingState.setting['common.apiSource'] == di_zhi_yin_yuan_lai_yuan && !global.lx.isPlayedStop
  if (yi_bian_geng) {
    di_zhi_xuan_ze = xuan_ze
    di_zhi_xuan_ze_biao_shi_biao_shi = xuan_ze_biao_shi_biao_shi
    di_zhi_yin_yuan_lai_yuan = yin_yuan_lai_yuan
    huo_yue_di_zhi_qing_qiu = null
    const jian_ting_zi_dong_qie_huan_yin_yuan = (xia_yi_ge_yin_yuan_biao_shi_biao_shi_2: string) => {
      di_zhi_yin_yuan_lai_yuan = xia_yi_ge_yin_yuan_biao_shi_biao_shi_2
    }
    const qie_huan_builtin_yin_yuan = async(xia_yi_ge_yin_yuan_biao_shi_biao_shi: string) => {
      setStatusText(global.i18n.t('toggle_source_try'))
      setApiSource(xia_yi_ge_yin_yuan_biao_shi_biao_shi)
      jian_ting_zi_dong_qie_huan_yin_yuan(xia_yi_ge_yin_yuan_biao_shi_biao_shi)
      try {
        return await withPlaybackTimeout(global.lx.apiInitPromise[0], 6000)
      } catch {
        return false
      }
    }
    jie_xi_bo_fang_di_zhi = createPlaybackUrlResolver(ge_qu_xin_xi, shi_fou_dang_qian, () => {
      if (shi_fou_dang_qian()) setStatusText(global.i18n.t('toggle_source_try'))
    }, qiang_zhi_shou_xuan, qie_huan_builtin_yin_yuan, jian_ting_zi_dong_qie_huan_yin_yuan)
  }
  if (huo_yue_di_zhi_qing_qiu) return
  const qing_qiu = {}
  huo_yue_di_zhi_qing_qiu = qing_qiu
  const fa_xing = () => {
    if (huo_yue_di_zhi_qing_qiu !== qing_qiu) return
    huo_yue_di_zhi_qing_qiu = null
    global.lx.gettingUrlId = ''
    qing_kong_jia_zai_chao_shi()
  }
  global.lx.gettingUrlId = xuan_ze_biao_shi_biao_shi
  setStatusText(global.i18n.t(shi_fou_shua_xin ? 'player__refresh_url' : 'player__getting_url'))
  tian_jia_jia_zai_chao_shi()
  const yuan_shi_xin_xi = 'progress' in ge_qu_xin_xi ? ge_qu_xin_xi.metadata.musicInfo : ge_qu_xin_xi
  const dang_qian_api_id = settingState.setting['common.apiSource'] ?? ''
  const mu_biao_yin_zhi = yuan_shi_xin_xi.source != 'local' && !('progress' in ge_qu_xin_xi)
    ? getPlayQuality(settingState.setting['player.playQuality'], yuan_shi_xin_xi)
    : '128k'
  const suo_yin_jian = `${dang_qian_api_id}:${yuan_shi_xin_xi.source}:${yuan_shi_xin_xi.id}:${mu_biao_yin_zhi}`
  if (shi_fou_shua_xin) {
    const jiu_yuan_shu_ju = typeof getTrackCacheMetaSync == 'function' ? getTrackCacheMetaSync(suo_yin_jian) : null
    if (typeof removeTrackCacheMeta == 'function') removeTrackCacheMeta(suo_yin_jian)
    const dai_shan_jian = new Set<string>()
    if (jiu_yuan_shu_ju?.cacheKey) dai_shan_jian.add(jiu_yuan_shu_ju.cacheKey)
    if (shang_ci_cache_only_jian) {
      dai_shan_jian.add(shang_ci_cache_only_jian)
      shang_ci_cache_only_jian = ''
    }
    if (typeof buildAudioCacheKey == 'function' && yuan_shi_xin_xi.source != 'local') {
      dai_shan_jian.add(buildAudioCacheKey(dang_qian_api_id, yuan_shi_xin_xi.source, yuan_shi_xin_xi.id, mu_biao_yin_zhi))
    }
    if (typeof removeCache == 'function') {
      for (const jian of dai_shan_jian) void removeCache(jian)
    }
  }

  const kai_shi_jie_xi_bing_bo_fang = (yu_zhi_huan_cun_zhuang_tai: 'disk_partial' | null = null) => {
    const yu_yi_huan_cun = !shi_fou_shua_xin && yuan_shi_xin_xi.source != 'local' && !('progress' in ge_qu_xin_xi) &&
      hasMusicUrlMemoryCache(yuan_shi_xin_xi, mu_biao_yin_zhi, dang_qian_api_id)
    void jie_xi_bo_fang_di_zhi(shi_fou_shua_xin).then((di_zhi) => {
      if (!shi_fou_dang_qian() || huo_yue_di_zhi_qing_qiu !== qing_qiu) return
      // Native load/playing events may arrive immediately when setting a track.
      fa_xing()
      setStatusText('')
      const huan_cun_zhuang_tai = yu_zhi_huan_cun_zhuang_tai ?? (yu_yi_huan_cun ? 'url_hit' : 'miss')
      markUrlResolved(ge_qu_xin_xi, { cache: huan_cun_zhuang_tai })
      let bo_fang_xuan_xiang: { cacheKey?: string, cacheOnly?: boolean, headers?: Record<string, string> } | undefined
      if (
        yuan_shi_xin_xi.source != 'local' &&
        !('progress' in ge_qu_xin_xi) &&
        typeof buildAudioCacheKey == 'function' &&
        /^https?:\/\//i.test(di_zhi)
      ) {
        const jie_xi_yuan_shu_ju = typeof jie_xi_bo_fang_di_zhi.getLastResolvedMeta == 'function'
          ? jie_xi_bo_fang_di_zhi.getLastResolvedMeta()
          : null
        const shi_ji_api_id = jie_xi_yuan_shu_ju?.apiId ?? dang_qian_api_id
        const shi_ji_lai_yuan = jie_xi_yuan_shu_ju?.source ?? yuan_shi_xin_xi.source
        const shi_ji_ge_qu_id = jie_xi_yuan_shu_ju?.musicId ?? yuan_shi_xin_xi.id
        const shi_ji_yin_zhi = jie_xi_yuan_shu_ju?.quality ?? mu_biao_yin_zhi
        const huan_cun_jian = buildAudioCacheKey(shi_ji_api_id, shi_ji_lai_yuan, shi_ji_ge_qu_id, shi_ji_yin_zhi)
        const qing_qiu_tou = typeof buildAudioRequestHeaders == 'function' ? buildAudioRequestHeaders(di_zhi) : undefined
        // 仅当实际音质匹配请求音质时写入该逻辑索引，防止 128k 降级长期污染 320k/flac
        if (typeof saveTrackCacheMeta == 'function' && shi_ji_yin_zhi === mu_biao_yin_zhi) {
          saveTrackCacheMeta(suo_yin_jian, {
            cacheKey: huan_cun_jian,
            apiId: shi_ji_api_id,
            source: shi_ji_lai_yuan,
            musicId: shi_ji_ge_qu_id,
            quality: shi_ji_yin_zhi,
            url: di_zhi,
            updatedAt: Date.now(),
          })
        }
        bo_fang_xuan_xiang = { cacheKey: huan_cun_jian, headers: qing_qiu_tou }
      }
      shang_ci_cache_only_jian = ''
      if (typeof markNativeSubmitted == 'function') markNativeSubmitted(ge_qu_xin_xi)
      if (bo_fang_xuan_xiang) setResource(ge_qu_xin_xi, di_zhi, playerState.progress.nowPlayTime, bo_fang_xuan_xiang)
      else setResource(ge_qu_xin_xi, di_zhi, playerState.progress.nowPlayTime)
    }).catch((cuo_wu: Error) => {
      if (!shi_fou_dang_qian() || huo_yue_di_zhi_qing_qiu !== qing_qiu || cuo_wu.message == requestMsg.cancelRequest) return
      setStatusText(cuo_wu.message)
      global.app_event.error()
      tian_jia_yan_chi_xia_yi_ge_chao_shi()
    }).finally(fa_xing)
  }

  // 非强刷在线单曲：先探测本地 ExoPlayer SimpleCache，整曲命中直接 0 联网解析秒播
  if (
    !shi_fou_shua_xin &&
    yuan_shi_xin_xi.source != 'local' &&
    !('progress' in ge_qu_xin_xi) &&
    typeof getCacheStatus == 'function' &&
    typeof buildAudioCacheKey == 'function'
  ) {
    void (async() => {
      try {
        const ben_di_yuan_shu_ju_yuan_shi = (typeof getTrackCacheMetaSync == 'function' ? getTrackCacheMetaSync(suo_yin_jian) : null) ??
          (typeof getTrackCacheMeta == 'function' ? await withPlaybackTimeout(getTrackCacheMeta(suo_yin_jian), 120).catch(() => null) : null)
        if (!shi_fou_dang_qian() || huo_yue_di_zhi_qing_qiu !== qing_qiu) return
        const ben_di_yuan_shu_ju = ben_di_yuan_shu_ju_yuan_shi && ben_di_yuan_shu_ju_yuan_shi.quality === mu_biao_yin_zhi
          ? ben_di_yuan_shu_ju_yuan_shi
          : null
        const hou_xuan_huan_cun_jian = ben_di_yuan_shu_ju?.cacheKey ??
          buildAudioCacheKey(dang_qian_api_id, yuan_shi_xin_xi.source, yuan_shi_xin_xi.id, mu_biao_yin_zhi)
        const huan_cun_zhuang_tai = await withPlaybackTimeout(getCacheStatus(hou_xuan_huan_cun_jian), 300).catch(() => null)
        if (!shi_fou_dang_qian() || huo_yue_di_zhi_qing_qiu !== qing_qiu) return
        if (huan_cun_zhuang_tai?.fullyCached) {
          fa_xing()
          setStatusText('')
          shang_ci_cache_only_jian = hou_xuan_huan_cun_jian
          if (typeof markCacheChecked == 'function') markCacheChecked(ge_qu_xin_xi, 'disk_full')
          markUrlResolved(ge_qu_xin_xi, { cache: 'disk_full' })
          if (typeof markNativeSubmitted == 'function') markNativeSubmitted(ge_qu_xin_xi)
          const ben_di_can_kao_di_zhi = ben_di_yuan_shu_ju?.url && /^https?:\/\//i.test(ben_di_yuan_shu_ju.url)
            ? ben_di_yuan_shu_ju.url
            : `https://cache.local/${encodeURIComponent(hou_xuan_huan_cun_jian)}`
          const qing_qiu_tou = typeof buildAudioRequestHeaders == 'function' ? buildAudioRequestHeaders(ben_di_can_kao_di_zhi) : undefined
          setResource(ge_qu_xin_xi, ben_di_can_kao_di_zhi, playerState.progress.nowPlayTime, {
            cacheKey: hou_xuan_huan_cun_jian,
            cacheOnly: true,
            headers: qing_qiu_tou,
          })
          return
        }
        if (huan_cun_zhuang_tai?.hasStart) {
          if (typeof markCacheChecked == 'function') markCacheChecked(ge_qu_xin_xi, 'disk_partial')
          kai_shi_jie_xi_bing_bo_fang('disk_partial')
          return
        }
        if (typeof markCacheChecked == 'function') markCacheChecked(ge_qu_xin_xi)
      } catch {}
      if (!shi_fou_dang_qian() || huo_yue_di_zhi_qing_qiu !== qing_qiu) return
      kai_shi_jie_xi_bing_bo_fang()
    })()
    return
  }

  kai_shi_jie_xi_bing_bo_fang()
}

export const observePlaybackSource = (wei_zhi: number) => {
  if (di_zhi_xuan_ze !== playerState.playMusicInfo || huo_yue_di_zhi_qing_qiu != null || typeof jie_xi_bo_fang_di_zhi != 'function') return
  jie_xi_bo_fang_di_zhi.observe(wei_zhi, playerState.isPlay, global.lx.playerTrackId ?? '', settingState.setting['player.playbackRate'])
}

export const needsPlaybackSourceObservation = () => di_zhi_xuan_ze === playerState.playMusicInfo && huo_yue_di_zhi_qing_qiu == null &&
  typeof jie_xi_bo_fang_di_zhi == 'function' && jie_xi_bo_fang_di_zhi.needsObservation()

export const switchCurrentSource = async(mu_biao: LX.Music.MusicInfoOnline, xuan_ze = playerState.playMusicInfo): Promise<boolean> => {
  const ge_qu_xin_xi = xuan_ze.musicInfo
  if (!ge_qu_xin_xi || playerState.playMusicInfo !== xuan_ze) return false
  const yuan_shi = 'progress' in ge_qu_xin_xi ? ge_qu_xin_xi.metadata.musicInfo : ge_qu_xin_xi
  const wei_zhi = await withPlaybackTimeout(getPosition(), 1000).catch(() => playerState.progress.nowPlayTime)
  if (playerState.playMusicInfo !== xuan_ze || global.lx.isPlayedStop) return false
  yuan_shi.meta.toggleMusicInfo = mu_biao
  if (Number.isFinite(wei_zhi) && wei_zhi >= 0) setNowPlayTime(wei_zhi)
  // An explicit choice starts a new recovery budget, including choosing the
  // same source again. Preserve the playlist entry, ordering and song identity.
  di_zhi_xuan_ze = undefined
  huo_yue_di_zhi_qing_qiu = null
  qing_kong_yan_chi_xia_yi_ge_chao_shi()
  setMusicUrl(ge_qu_xin_xi, true, true)
  await updateListMusics([{ id: yuan_shi.id, musicInfo: yuan_shi }])
  return true
}

// 恢复上次播放的状态
const chu_li_huan_yuan_bo_fang = async(hui_fu_bo_fang_xin_xi: LX.Player.SavedPlayInfo) => {
  const bo_fang_ge_qu_xin_xi = playerState.playMusicInfo
  const ge_qu_xin_xi = bo_fang_ge_qu_xin_xi.musicInfo
  if (!ge_qu_xin_xi) return
  // Restoring cached artwork/lyrics can finish after a new track is selected.
  // A snapshot's own id always matches itself; compare the live selection instead.
  const shi_fou_dang_qian = () => playerState.playMusicInfo === bo_fang_ge_qu_xin_xi

  setTimeout(() => {
    if (!shi_fou_dang_qian()) return
    global.app_event.setProgress(settingState.setting['player.isSavePlayTime'] ? hui_fu_bo_fang_xin_xi.time : 0, hui_fu_bo_fang_xin_xi.maxTime)
  })

  void initTrackInfo(ge_qu_xin_xi, playerState.musicInfo)

  void getPicPath({ musicInfo: ge_qu_xin_xi, listId: bo_fang_ge_qu_xin_xi.listId }).then((di_zhi: string) => {
    if (
      !shi_fou_dang_qian() ||
      playerState.musicInfo.pic == di_zhi ||
      playerState.loadErrorPicUrl == di_zhi
    ) return
    setMusicInfo({ pic: di_zhi })
    global.app_event.picUpdated()
  })

  void getLyricInfo({ musicInfo: ge_qu_xin_xi }).then((ge_ci_xin_xi) => {
    if (!shi_fou_dang_qian()) return
    setMusicInfo({
      lrc: ge_ci_xin_xi.lyric,
      tlrc: ge_ci_xin_xi.tlyric,
      lxlrc: ge_ci_xin_xi.lxlyric,
      rlrc: ge_ci_xin_xi.rlyric,
      rawlrc: ge_ci_xin_xi.rawlrcInfo.lyric,
    })
    global.app_event.lyricUpdated()
  }).catch((cuo_wu) => {
    console.log(cuo_wu)
    if (!shi_fou_dang_qian()) return
    setStatusText(global.i18n.t('lyric__load_error'))
  })

  if (settingState.setting['player.togglePlayMethod'] == 'random' && !bo_fang_ge_qu_xin_xi.isTempPlay) addPlayedList(bo_fang_ge_qu_xin_xi as LX.Player.PlayMusicInfo)
}


const yan_chi_bo_fang_yuan_shu_ju = (ge_qu_xin_xi: LX.Player.PlayMusic, xuan_ze: typeof playerState.playMusicInfo) => {
  const shi_fou_dang_qian = () => playerState.playMusicInfo === xuan_ze
  setMusicUrl(ge_qu_xin_xi)

  const geng_xin_feng_mian = () => {
    void getPicPath({ musicInfo: ge_qu_xin_xi, listId: xuan_ze.listId }).then((di_zhi: string) => {
      if (
        !shi_fou_dang_qian() ||
        playerState.musicInfo.pic == di_zhi ||
        playerState.loadErrorPicUrl == di_zhi) return
      setMusicInfo({ pic: di_zhi })
      global.app_event.picUpdated()
    })
  }

  const geng_xin_ge_ci = () => {
    void getLyricInfo({ musicInfo: ge_qu_xin_xi }).then((ge_ci_xin_xi) => {
      if (!shi_fou_dang_qian()) return
      setMusicInfo({
        lrc: ge_ci_xin_xi.lyric,
        tlrc: ge_ci_xin_xi.tlyric,
        lxlrc: ge_ci_xin_xi.lxlyric,
        rlrc: ge_ci_xin_xi.rlyric,
        rawlrc: ge_ci_xin_xi.rawlrcInfo.lyric,
      })
      global.app_event.lyricUpdated()
    }).catch((cuo_wu) => {
      console.log(cuo_wu)
      if (!shi_fou_dang_qian()) return
      setStatusText(global.i18n.t('lyric__load_error'))
    })
  }

  // 封面与歌词错峰 50ms 拉取，优先将主线程与 RN Bridge 留给音频起播
  setTimeout(() => {
    if (!shi_fou_dang_qian()) return
    geng_xin_feng_mian()
    geng_xin_ge_ci()
  }, 50)
}

const yu_re_huo_yue = new Set<string>()
const yu_re_zui_jin = new Map<string, number>()
export const prefetchMusicUrl = (ge_qu_xin_xi: LX.Music.MusicInfo, onComplete?: () => void) => {
  if (ge_qu_xin_xi.source == 'local' || yu_re_huo_yue.size >= 2) return onComplete?.()
  const yin_zhi = getPlayQuality(settingState.setting['player.playQuality'], ge_qu_xin_xi)
  const jian = `${ge_qu_xin_xi.id}_${yin_zhi}`
  const dang_qian_shi_jian = Date.now()
  if ((yu_re_zui_jin.get(jian) ?? 0) > dang_qian_shi_jian - 30_000) return onComplete?.()
  yu_re_zui_jin.set(jian, dang_qian_shi_jian)
  yu_re_huo_yue.add(jian)
  const yin_yuan_id = settingState.setting['common.apiSource'] ?? ''
  const huan_cun_jian = typeof buildAudioCacheKey == 'function'
    ? buildAudioCacheKey(yin_yuan_id, ge_qu_xin_xi.source, ge_qu_xin_xi.id, yin_zhi)
    : ''
  void (async() => {
    if (huan_cun_jian && typeof getCacheStatus == 'function') {
      const zhuang_tai = await getCacheStatus(huan_cun_jian).catch(() => null)
      if (zhuang_tai?.fullyCached ?? zhuang_tai?.hasStart) return
    }
    const di_zhi = await getMusicUrl({ musicInfo: ge_qu_xin_xi, allowToggleSource: false }).catch(() => '')
    if (!di_zhi || isEncryptedAudioUrl(di_zhi) || !/^https?:\/\//i.test(di_zhi)) return
    if (huan_cun_jian && typeof prefetchToCache == 'function') {
      const qing_qiu_tou = typeof buildAudioRequestHeaders == 'function' ? buildAudioRequestHeaders(di_zhi) : undefined
      const yi_xie_ru = await prefetchToCache(di_zhi, huan_cun_jian, 256 * 1024, qing_qiu_tou)
      if (yi_xie_ru && typeof saveTrackCacheMeta == 'function') {
        saveTrackCacheMeta(`${yin_yuan_id}:${ge_qu_xin_xi.source}:${ge_qu_xin_xi.id}:${yin_zhi}`, {
          cacheKey: huan_cun_jian,
          apiId: yin_yuan_id,
          source: ge_qu_xin_xi.source,
          musicId: ge_qu_xin_xi.id,
          quality: yin_zhi,
          url: di_zhi,
          updatedAt: Date.now(),
        })
      }
    }
  })().catch(() => {}).finally(() => {
    yu_re_huo_yue.delete(jian)
    onComplete?.()
  })
}

// 处理音乐播放
const chu_li_bo_fang = async(chu_fa = 'click') => {
  if (!isInitialized()) {
    void checkNotificationPermission()
    void checkIgnoringBatteryOptimization()
    await playerInitial({
      volume: settingState.setting['player.volume'],
      playRate: settingState.setting['player.playbackRate'],
      cacheSize: settingState.setting['player.cacheSize'] ? parseInt(settingState.setting['player.cacheSize']) : 0,
      isHandleAudioFocus: settingState.setting['player.isHandleAudioFocus'],
      isEnableAudioOffload: settingState.setting['player.isEnableAudioOffload'],
    })
  }

  global.lx.isPlayedStop &&= false
  qie_ge_cao_zuo_xu_hao += 1
  resetRandomNextMusicInfo()

  if (global.lx.restorePlayInfo) {
    void chu_li_huan_yuan_bo_fang(global.lx.restorePlayInfo)
    global.lx.restorePlayInfo = null
    return
  }

  const bo_fang_ge_qu_xin_xi = playerState.playMusicInfo
  const ge_qu_xin_xi = bo_fang_ge_qu_xin_xi.musicInfo

  if (!ge_qu_xin_xi) return

  zhun_bei_qie_huan()
  global.app_event.pause()

  qing_kong_yan_chi_xia_yi_ge_chao_shi()
  qing_kong_jia_zai_chao_shi()


  if (settingState.setting['player.togglePlayMethod'] == 'random' && !bo_fang_ge_qu_xin_xi.isTempPlay) addPlayedList(bo_fang_ge_qu_xin_xi as LX.Player.PlayMusicInfo)

  markPlayStart(ge_qu_xin_xi, chu_fa)
  yan_chi_bo_fang_yuan_shu_ju(ge_qu_xin_xi, bo_fang_ge_qu_xin_xi)
}

/**
 * 播放列表内歌曲
 * @param listId 列表id
 * @param id 歌曲id
 */
export const playListById = async(lie_biao_shi_biao_shi_3: string, biao_shi_biao_shi: string) => {
  const shang_yi_ge_lie_biao_shi_biao_shi_2 = playerState.playInfo.playerListId
  setPlayListId(lie_biao_shi_biao_shi_3)
  const ge_qu_xin_xi = getList(lie_biao_shi_biao_shi_3).find(qu_mu_xiang => qu_mu_xiang.id == biao_shi_biao_shi)
  if (!ge_qu_xin_xi) return
  setPlayMusicInfo(lie_biao_shi_biao_shi_3, ge_qu_xin_xi)
  if (settingState.setting['player.isAutoCleanPlayedList'] || shang_yi_ge_lie_biao_shi_biao_shi_2 != lie_biao_shi_biao_shi_3) clearPlayedList()
  clearTempPlayeList()
  await chu_li_bo_fang('listById')
}

/**
 * 播放列表内歌曲
 * @param listId 列表id
 * @param index 播放的歌曲位置
 */
export const playList = async(lie_biao_shi_biao_shi_2: string, suo_yin: number) => {
  const shang_yi_ge_lie_biao_shi_biao_shi = playerState.playInfo.playerListId
  setPlayListId(lie_biao_shi_biao_shi_2)
  setPlayMusicInfo(lie_biao_shi_biao_shi_2, getList(lie_biao_shi_biao_shi_2)[suo_yin])
  if (settingState.setting['player.isAutoCleanPlayedList'] || shang_yi_ge_lie_biao_shi_biao_shi != lie_biao_shi_biao_shi_2) clearPlayedList()
  clearTempPlayeList()
  await chu_li_bo_fang('list')
}

const chu_li_qie_huan_ting_zhi = async() => {
  await stop()
  setTimeout(() => {
    setPlayMusicInfo(null, null)
  })
}


const sui_ji_xia_yi_ge_ge_qu_xin_xi = {
  info: null as LX.Player.PlayMusicInfo | null,
  // index: -1,
}
export const resetRandomNextMusicInfo = () => {
  if (sui_ji_xia_yi_ge_ge_qu_xin_xi.info) {
    sui_ji_xia_yi_ge_ge_qu_xin_xi.info = null
    // randomNextMusicInfo.index = -1
  }
}

export const getNextPlayMusicInfo = async(): Promise<LX.Player.PlayMusicInfo | null> => {
  if (playerState.tempPlayList.length) { // 如果稍后播放列表存在歌曲则直接播放改列表的歌曲
    const bo_fang_ge_qu_xin_xi = playerState.tempPlayList[0]
    return bo_fang_ge_qu_xin_xi
  }

  if (playerState.playMusicInfo.musicInfo == null) return null

  if (sui_ji_xia_yi_ge_ge_qu_xin_xi.info) return sui_ji_xia_yi_ge_ge_qu_xin_xi.info

  const bo_fang_ge_qu_xin_xi_2 = playerState.playMusicInfo
  const bo_fang_xin_xi = playerState.playInfo
  // console.log(playInfo.playerListId)
  const dang_qian_lie_biao_shi_biao_shi_3 = bo_fang_xin_xi.playerListId
  if (!dang_qian_lie_biao_shi_biao_shi_3) return null
  const dang_qian_lie_biao = getList(dang_qian_lie_biao_shi_biao_shi_3)

  const yi_bo_lie_biao = playerState.playedList
  if (yi_bo_lie_biao.length) { // 移除已播放列表内不存在原列表的歌曲
    let dang_qian_biao_shi_biao_shi_4: string
    if (bo_fang_ge_qu_xin_xi_2.isTempPlay) {
      const ge_qu_xin_xi = dang_qian_lie_biao[bo_fang_xin_xi.playerPlayIndex]
      if (ge_qu_xin_xi) dang_qian_biao_shi_biao_shi_4 = ge_qu_xin_xi.id
    } else {
      dang_qian_biao_shi_biao_shi_4 = bo_fang_ge_qu_xin_xi_2.musicInfo!.id
    }
    // 从已播放列表移除播放列表已删除的歌曲
    let suo_yin
    for (suo_yin = yi_bo_lie_biao.findIndex(qu_mu_xiang => qu_mu_xiang.musicInfo.id === dang_qian_biao_shi_biao_shi_4) + 1; suo_yin < yi_bo_lie_biao.length; suo_yin++) {
      const bo_fang_ge_qu_xin_xi_3 = yi_bo_lie_biao[suo_yin]
      const dang_qian_biao_shi_biao_shi_2_3 = bo_fang_ge_qu_xin_xi_3.musicInfo.id
      if (bo_fang_ge_qu_xin_xi_3.listId == dang_qian_lie_biao_shi_biao_shi_3 && !dang_qian_lie_biao.some(qu_mu_xiang => qu_mu_xiang.id === dang_qian_biao_shi_biao_shi_2_3)) {
        removePlayedList(suo_yin)
        continue
      }
      break
    }

    if (suo_yin < yi_bo_lie_biao.length) return yi_bo_lie_biao[suo_yin]
  }
  // const isCheckFile = findNum > 2 // 针对下载列表，如果超过两次都碰到无效歌曲，则过滤整个列表内的无效歌曲
  let { filteredList: guo_lv_hou_lie_biao, playerIndex: bo_fang_qi_suo_yin } = await filterList({ // 过滤已播放歌曲
    listId: dang_qian_lie_biao_shi_biao_shi_3,
    list: dang_qian_lie_biao,
    playedList: yi_bo_lie_biao,
    playerMusicInfo: dang_qian_lie_biao[bo_fang_xin_xi.playerPlayIndex],
    isNext: true,
  })

  if (!guo_lv_hou_lie_biao.length) return null
  // let currentIndex: number = filteredList.indexOf(currentList[playInfo.playerPlayIndex])
  if (bo_fang_qi_suo_yin == -1 && guo_lv_hou_lie_biao.length) bo_fang_qi_suo_yin = 0
  let xia_yi_ge_suo_yin = bo_fang_qi_suo_yin

  let qie_huan_bo_fang_fang_fa = settingState.setting['player.togglePlayMethod']
  switch (qie_huan_bo_fang_fang_fa) {
    case 'listLoop':
      xia_yi_ge_suo_yin = bo_fang_qi_suo_yin === guo_lv_hou_lie_biao.length - 1 ? 0 : bo_fang_qi_suo_yin + 1
      break
    case 'random':
      xia_yi_ge_suo_yin = getRandom(0, guo_lv_hou_lie_biao.length)
      break
    case 'list':
      xia_yi_ge_suo_yin = bo_fang_qi_suo_yin === guo_lv_hou_lie_biao.length - 1 ? -1 : bo_fang_qi_suo_yin + 1
      break
    case 'singleLoop':
      break
    default:
      return null
  }
  if (xia_yi_ge_suo_yin < 0) return null

  const xia_yi_ge_bo_fang_ge_qu_xin_xi = {
    musicInfo: guo_lv_hou_lie_biao[xia_yi_ge_suo_yin],
    listId: dang_qian_lie_biao_shi_biao_shi_3,
    isTempPlay: false,
  }

  if (qie_huan_bo_fang_fang_fa == 'random') {
    sui_ji_xia_yi_ge_ge_qu_xin_xi.info = xia_yi_ge_bo_fang_ge_qu_xin_xi
    // randomNextMusicInfo.index = nextIndex
  }
  return xia_yi_ge_bo_fang_ge_qu_xin_xi
}

let qie_ge_cao_zuo_xu_hao = 0

const chu_li_bo_fang_xia_yi_ge = async(bo_fang_ge_qu_xin_xi: LX.Player.PlayMusicInfo, chu_fa = 'next') => {
  setPlayMusicInfo(bo_fang_ge_qu_xin_xi.listId, bo_fang_ge_qu_xin_xi.musicInfo, bo_fang_ge_qu_xin_xi.isTempPlay)
  await chu_li_bo_fang(chu_fa)
}

/** Select a queued item without discarding the rest of “play later”. */
export const playQueuedItem = async(lie_biao_shi_biao_shi: string | null, suo_yin: number, shao_hou = false) => {
  qie_ge_cao_zuo_xu_hao += 1
  if (shao_hou) {
    const xiang = playerState.tempPlayList[suo_yin]
    if (!xiang) return
    removeTempPlayList(suo_yin)
    await chu_li_bo_fang_xia_yi_ge(xiang)
  } else if (lie_biao_shi_biao_shi) {
    const ge_qu_xin_xi = getList(lie_biao_shi_biao_shi)[suo_yin]
    if (!ge_qu_xin_xi) return
    setPlayListId(lie_biao_shi_biao_shi)
    await chu_li_bo_fang_xia_yi_ge({ listId: lie_biao_shi_biao_shi, musicInfo: ge_qu_xin_xi, isTempPlay: false })
  }
}
/**
 * 下一曲
 * @param isAutoToggle 是否自动切换
 * @returns
 */
export const playNext = async(shi_fou_zi_dong_qie_huan = false): Promise<void> => {
  const dang_qian_qie_ge_xu_hao = ++qie_ge_cao_zuo_xu_hao
  if (playerState.tempPlayList.length) { // 如果稍后播放列表存在歌曲则直接播放改列表的歌曲
    const bo_fang_ge_qu_xin_xi = playerState.tempPlayList[0]
    removeTempPlayList(0)
    await chu_li_bo_fang_xia_yi_ge(bo_fang_ge_qu_xin_xi)
    return
  }

  const bo_fang_ge_qu_xin_xi_2 = playerState.playMusicInfo
  const bo_fang_xin_xi = playerState.playInfo
  if (bo_fang_ge_qu_xin_xi_2.musicInfo == null) return chu_li_qie_huan_ting_zhi()

  // console.log(playInfo.playerListId)
  const dang_qian_lie_biao_shi_biao_shi_2 = bo_fang_xin_xi.playerListId
  if (!dang_qian_lie_biao_shi_biao_shi_2) return chu_li_qie_huan_ting_zhi()
  const dang_qian_lie_biao = getList(dang_qian_lie_biao_shi_biao_shi_2)

  const yi_bo_lie_biao = playerState.playedList

  if (yi_bo_lie_biao.length) { // 移除已播放列表内不存在原列表的歌曲
    let dang_qian_biao_shi_biao_shi_3: string
    if (bo_fang_ge_qu_xin_xi_2.isTempPlay) {
      const ge_qu_xin_xi = dang_qian_lie_biao[bo_fang_xin_xi.playerPlayIndex]
      if (ge_qu_xin_xi) dang_qian_biao_shi_biao_shi_3 = ge_qu_xin_xi.id
    } else {
      dang_qian_biao_shi_biao_shi_3 = bo_fang_ge_qu_xin_xi_2.musicInfo.id
    }
    // 从已播放列表移除播放列表已删除的歌曲
    let suo_yin
    for (suo_yin = yi_bo_lie_biao.findIndex(qu_mu_xiang => qu_mu_xiang.musicInfo.id === dang_qian_biao_shi_biao_shi_3) + 1; suo_yin < yi_bo_lie_biao.length; suo_yin++) {
      const bo_fang_ge_qu_xin_xi_3 = yi_bo_lie_biao[suo_yin]
      const dang_qian_biao_shi_biao_shi_2_2 = bo_fang_ge_qu_xin_xi_3.musicInfo.id
      if (bo_fang_ge_qu_xin_xi_3.listId == dang_qian_lie_biao_shi_biao_shi_2 && !dang_qian_lie_biao.some(qu_mu_xiang => qu_mu_xiang.id === dang_qian_biao_shi_biao_shi_2_2)) {
        removePlayedList(suo_yin)
        continue
      }
      break
    }

    if (suo_yin < yi_bo_lie_biao.length) {
      await chu_li_bo_fang_xia_yi_ge(yi_bo_lie_biao[suo_yin])
      return
    }
  }
  if (sui_ji_xia_yi_ge_ge_qu_xin_xi.info) {
    await chu_li_bo_fang_xia_yi_ge(sui_ji_xia_yi_ge_ge_qu_xin_xi.info)
    return
  }
  // const isCheckFile = findNum > 2 // 针对下载列表，如果超过两次都碰到无效歌曲，则过滤整个列表内的无效歌曲
  let { filteredList: guo_lv_hou_lie_biao, playerIndex: bo_fang_qi_suo_yin } = await filterList({ // 过滤已播放歌曲
    listId: dang_qian_lie_biao_shi_biao_shi_2,
    list: dang_qian_lie_biao,
    playedList: yi_bo_lie_biao,
    playerMusicInfo: dang_qian_lie_biao[bo_fang_xin_xi.playerPlayIndex],
    isNext: true,
  })
  if (dang_qian_qie_ge_xu_hao !== qie_ge_cao_zuo_xu_hao) return

  if (!guo_lv_hou_lie_biao.length) return chu_li_qie_huan_ting_zhi()
  // let currentIndex: number = filteredList.indexOf(currentList[playInfo.playerPlayIndex])
  if (bo_fang_qi_suo_yin == -1 && guo_lv_hou_lie_biao.length) bo_fang_qi_suo_yin = 0
  let xia_yi_ge_suo_yin = bo_fang_qi_suo_yin

  let qie_huan_bo_fang_fang_fa = settingState.setting['player.togglePlayMethod']
  if (!shi_fou_zi_dong_qie_huan) {
    switch (qie_huan_bo_fang_fang_fa) {
      case 'list':
      case 'singleLoop':
      case 'none':
        qie_huan_bo_fang_fang_fa = 'listLoop'
    }
  }
  switch (qie_huan_bo_fang_fang_fa) {
    case 'listLoop':
      xia_yi_ge_suo_yin = bo_fang_qi_suo_yin === guo_lv_hou_lie_biao.length - 1 ? 0 : bo_fang_qi_suo_yin + 1
      break
    case 'random':
      xia_yi_ge_suo_yin = getRandom(0, guo_lv_hou_lie_biao.length)
      break
    case 'list':
      xia_yi_ge_suo_yin = bo_fang_qi_suo_yin === guo_lv_hou_lie_biao.length - 1 ? -1 : bo_fang_qi_suo_yin + 1
      break
    case 'singleLoop':
      break
    default:
      xia_yi_ge_suo_yin = -1
      return
  }
  if (xia_yi_ge_suo_yin < 0) return

  await chu_li_bo_fang_xia_yi_ge({
    musicInfo: guo_lv_hou_lie_biao[xia_yi_ge_suo_yin],
    listId: dang_qian_lie_biao_shi_biao_shi_2,
    isTempPlay: false,
  })
}

/**
 * 上一曲
 */
export const playPrev = async(shi_fou_zi_dong_qie_huan = false): Promise<void> => {
  const dang_qian_qie_ge_xu_hao = ++qie_ge_cao_zuo_xu_hao
  const bo_fang_ge_qu_xin_xi = playerState.playMusicInfo
  if (bo_fang_ge_qu_xin_xi.musicInfo == null) return chu_li_qie_huan_ting_zhi()
  const bo_fang_xin_xi = playerState.playInfo

  const dang_qian_lie_biao_shi_biao_shi = bo_fang_xin_xi.playerListId
  if (!dang_qian_lie_biao_shi_biao_shi) return chu_li_qie_huan_ting_zhi()
  const dang_qian_lie_biao = getList(dang_qian_lie_biao_shi_biao_shi)

  const yi_bo_lie_biao = playerState.playedList
  if (yi_bo_lie_biao.length) {
    let dang_qian_biao_shi_biao_shi: string
    if (bo_fang_ge_qu_xin_xi.isTempPlay) {
      const ge_qu_xin_xi = dang_qian_lie_biao[bo_fang_xin_xi.playerPlayIndex]
      if (ge_qu_xin_xi) dang_qian_biao_shi_biao_shi = ge_qu_xin_xi.id
    } else {
      dang_qian_biao_shi_biao_shi = bo_fang_ge_qu_xin_xi.musicInfo.id
    }
    // 从已播放列表移除播放列表已删除的歌曲
    let suo_yin
    for (suo_yin = yi_bo_lie_biao.findIndex(qu_mu_xiang => qu_mu_xiang.musicInfo.id === dang_qian_biao_shi_biao_shi) - 1; suo_yin > -1; suo_yin--) {
      const bo_fang_ge_qu_xin_xi_2 = yi_bo_lie_biao[suo_yin]
      const dang_qian_biao_shi_biao_shi_2 = bo_fang_ge_qu_xin_xi_2.musicInfo.id
      if (bo_fang_ge_qu_xin_xi_2.listId == dang_qian_lie_biao_shi_biao_shi && !dang_qian_lie_biao.some(qu_mu_xiang => qu_mu_xiang.id === dang_qian_biao_shi_biao_shi_2)) {
        removePlayedList(suo_yin)
        continue
      }
      break
    }

    if (suo_yin > -1) {
      await chu_li_bo_fang_xia_yi_ge(yi_bo_lie_biao[suo_yin], 'prev')
      return
    }
  }

  // const isCheckFile = findNum > 2
  let { filteredList: guo_lv_hou_lie_biao, playerIndex: bo_fang_qi_suo_yin } = await filterList({ // 过滤已播放歌曲
    listId: dang_qian_lie_biao_shi_biao_shi,
    list: dang_qian_lie_biao,
    playedList: yi_bo_lie_biao,
    playerMusicInfo: dang_qian_lie_biao[bo_fang_xin_xi.playerPlayIndex],
    isNext: false,
  })
  if (dang_qian_qie_ge_xu_hao !== qie_ge_cao_zuo_xu_hao) return
  if (!guo_lv_hou_lie_biao.length) return chu_li_qie_huan_ting_zhi()

  // let currentIndex = filteredList.indexOf(currentList[playInfo.playerPlayIndex])
  if (bo_fang_qi_suo_yin == -1 && guo_lv_hou_lie_biao.length) bo_fang_qi_suo_yin = 0
  let xia_yi_ge_suo_yin = bo_fang_qi_suo_yin
  if (!bo_fang_ge_qu_xin_xi.isTempPlay) {
    let qie_huan_bo_fang_fang_fa = settingState.setting['player.togglePlayMethod']
    if (!shi_fou_zi_dong_qie_huan) {
      switch (qie_huan_bo_fang_fang_fa) {
        case 'list':
        case 'singleLoop':
        case 'none':
          qie_huan_bo_fang_fang_fa = 'listLoop'
      }
    }
    switch (qie_huan_bo_fang_fang_fa) {
      case 'random':
        xia_yi_ge_suo_yin = getRandom(0, guo_lv_hou_lie_biao.length)
        break
      case 'listLoop':
      case 'list':
        xia_yi_ge_suo_yin = bo_fang_qi_suo_yin === 0 ? guo_lv_hou_lie_biao.length - 1 : bo_fang_qi_suo_yin - 1
        break
      case 'singleLoop':
        break
      default:
        xia_yi_ge_suo_yin = -1
        return
    }
    if (xia_yi_ge_suo_yin < 0) return
  }


  await chu_li_bo_fang_xia_yi_ge({
    musicInfo: guo_lv_hou_lie_biao[xia_yi_ge_suo_yin],
    listId: dang_qian_lie_biao_shi_biao_shi,
    isTempPlay: false,
  }, 'prev')
}

/**
 * 恢复播放
 */
export const play = () => {
  if (playerState.playMusicInfo.musicInfo == null) return
  if (isEmpty()) {
    if (chuang_jian_bian_liang_getting_di(playerState.playMusicInfo.musicInfo) != global.lx.gettingUrlId) setMusicUrl(playerState.playMusicInfo.musicInfo)
    return
  }
  void setPlay()
}

/**
 * 暂停播放
 */
export const pause = async() => {
  await setPause()
}

/**
 * 停止播放
 */
export const stop = async() => {
  await setStop()
  setTimeout(() => {
    global.app_event.stop()
  })
}

/**
 * 播放、暂停播放切换
 */
export const togglePlay = () => {
  global.lx.isPlayedStop &&= false
  if (playerState.isPlay) {
    void pause()
  } else {
    play()
  }
}

/**
 * 收藏当前播放的歌曲
 */
export const collectMusic = () => {
  if (!playerState.playMusicInfo.musicInfo) return
  void addListMusics(LIST_IDS.LOVE, [
    'progress' in playerState.playMusicInfo.musicInfo
      ? playerState.playMusicInfo.musicInfo.metadata.musicInfo
      : playerState.playMusicInfo.musicInfo,
  ], settingState.setting['list.addMusicLocationType'])
}

/**
 * 取消收藏当前播放的歌曲
 */
export const uncollectMusic = () => {
  if (!playerState.playMusicInfo.musicInfo) return
  void removeListMusics(LIST_IDS.LOVE, [
    'progress' in playerState.playMusicInfo.musicInfo
      ? playerState.playMusicInfo.musicInfo.metadata.musicInfo.id
      : playerState.playMusicInfo.musicInfo.id,
  ])
}

/**
 * 不喜欢当前播放的歌曲
 */
export const dislikeMusic = async() => {
  if (!playerState.playMusicInfo.musicInfo) return
  const qu_mu_xin_xi = 'progress' in playerState.playMusicInfo.musicInfo ? playerState.playMusicInfo.musicInfo.metadata.musicInfo : playerState.playMusicInfo.musicInfo
  await addDislikeInfo([{ name: qu_mu_xin_xi.name, singer: qu_mu_xin_xi.singer }])
  await playNext(true)
}


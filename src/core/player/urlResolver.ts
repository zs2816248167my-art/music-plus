import { getMusicUrl } from '@/core/music'
import { getOtherSource, getOtherSourceIncremental, getPlayQuality } from '@/core/music/utils'
import { requestMsg } from '@/utils/message'
import BackgroundTimer from 'react-native-background-timer'
import settingState from '@/store/setting/state'
import { playbackSources, rankBuiltinApiIds, getPreferredBuiltinApiOrder } from './sourceReliability'
import { musicVersionScore, rankMusicVersions } from '@/utils/musicVersionMatch'
import { BUILTIN_USER_API_IDS, isBuiltinUserApiId } from '@/config/builtinUserApi'
import { setApiSource } from '@/core/apiSource'

export const isEncryptedAudioUrl = (url: string) =>
  /\.(?:mgg|mflac[01]?|qmc(?:0|3|flac)?|kgma?|vpr|ncm|tm[0236]|kwm)$/i.test(
    url.trim().split(/[?#]/, 1)[0].replace(/^(?:[a-z]+:)?\/\/[^/]*/i, ''),
  )

interface UrlResult { url: string, apiId: string, quality?: LX.Quality }

export interface ResolvedTrackMeta {
  apiId: string
  source: string
  musicId: string
  quality: LX.Quality
}

const chu_fa_hou_tai_yu_re_lai_yuan_li_shi = () => {
  if (typeof playbackSources.isReady == 'function' && playbackSources.isReady()) return
  // 历史记录已在启动期预热；未就绪时仅后台加载，绝不阻塞首播 1 秒
  void playbackSources.ready().catch(() => {})
}

export const withPlaybackTimeout = async<T>(ren_wu: Promise<T>, yan_chi = 12000): Promise<T> => {
  let chao_shi: number | undefined
  try {
    return await Promise.race([
      ren_wu,
      new Promise<never>((resolve, reject) => {
        chao_shi = BackgroundTimer.setTimeout(() => { reject(new Error(requestMsg.timeout)) }, yan_chi)
      }),
    ])
  } finally {
    if (chao_shi !== undefined) BackgroundTimer.clearTimeout(chao_shi)
  }
}

// Keep failures for this playback selection only. A URL API succeeding does not
// mean its returned audio can be loaded by the native player.
export const createPlaybackUrlResolver = (
  ge_qu_xin_xi: LX.Player.PlayMusic,
  shi_fou_dang_qian: () => boolean,
  jian_ting_qie_huan_lai_yuan: () => void,
  qiang_zhi_shou_xuan = false,
  qie_huan_builtin_yin_yuan?: (apiId: string) => Promise<boolean> | boolean,
  jian_ting_zi_dong_qie_huan_yin_yuan?: (apiId: string) => void,
) => {
  const yuan_shi = 'progress' in ge_qu_xin_xi ? ge_qu_xin_xi.metadata.musicInfo : ge_qu_xin_xi
  const shou_xuan = yuan_shi.meta.toggleMusicInfo
  const can_kao = shou_xuan ?? yuan_shi
  let huo_yue_yin_yuan = settingState.setting['common.apiSource'] ?? ''
  const ge_qu_shen_fen = JSON.stringify([yuan_shi.source, yuan_shi.id])
  const qu_mu = JSON.stringify([yuan_shi.source, yuan_shi.id, shou_xuan?.source ?? '', shou_xuan?.id ?? ''])
  const shi_bai_lie_biao_lai_yuan_lie_biao = new Set<string>()
  const yi_shua_xin_lai_yuan_lie_biao = new Set<string>()
  const shi_bai_lie_biao_di_zhi_lie_biao = new Set<string>()
  let dang_qian: LX.Music.MusicInfo | undefined
  let dang_qian_di_zhi = ''
  let dang_qian_yin_yuan = huo_yue_yin_yuan
  let zui_hou_yuan_shu_ju: ResolvedTrackMeta | null = null
  let shang_ci_wei_zhi: { position: number, at: number } | undefined
  let yi_tui_jin = 0
  let yi_que_ren = false

  const jian_cha_dang_qian = () => {
    if (!shi_fou_dang_qian() || (settingState.setting['common.apiSource'] ?? '') != huo_yue_yin_yuan) throw new Error(requestMsg.cancelRequest)
  }
  const shi_bai = (xin_xi: LX.Music.MusicInfo) => {
    jian_cha_dang_qian()
    if (shi_bai_lie_biao_lai_yuan_lie_biao.has(xin_xi.source)) return
    shi_bai_lie_biao_lai_yuan_lie_biao.add(xin_xi.source)
    playbackSources.failure(huo_yue_yin_yuan, qu_mu, xin_xi.source, ge_qu_shen_fen)
  }
  const ji_huo = (xin_xi: LX.Music.MusicInfo, di_zhi: string, shi_ji_yin_yuan = huo_yue_yin_yuan, shi_ji_yin_zhi?: LX.Quality) => {
    dang_qian = xin_xi
    dang_qian_di_zhi = di_zhi
    dang_qian_yin_yuan = shi_ji_yin_yuan
    const zui_zhong_yin_zhi = shi_ji_yin_zhi ?? (
      xin_xi.source != 'local' && typeof getPlayQuality == 'function'
        ? getPlayQuality(settingState.setting['player.playQuality'], xin_xi)
        : '128k'
    )
    zui_hou_yuan_shu_ju = {
      apiId: shi_ji_yin_yuan,
      source: xin_xi.source,
      musicId: xin_xi.id,
      quality: zui_zhong_yin_zhi,
    }
    shang_ci_wei_zhi = undefined
    yi_tui_jin = 0
    yi_que_ren = false
    return di_zhi
  }

  const qing_qiu_dai_re_bei = async(
    xin_xi: LX.Music.MusicInfo,
    shi_fou_shua_xin: boolean,
    candidateCancels?: Set<() => void>,
    limit = 12000,
  ): Promise<UrlResult> => {
    jian_cha_dang_qian()
    const primary = huo_yue_yin_yuan
    const source = xin_xi.source
    const single = global.lx?.standbyUserApi
    const pool = global.lx?.standbyUserApis?.length ? global.lx.standbyUserApis : (single ? [single] : [])
    const available = new Map<string, typeof pool[number]>()
    if (source !== 'local' && isBuiltinUserApiId(primary)) {
      for (const api of pool) {
        const id = api.getApiId()
        if (id && id !== primary && api.supportsMusicUrl(source)) available.set(id, api)
      }
    }
    const preferred = getPreferredBuiltinApiOrder(source)[0]
    const ids = rankBuiltinApiIds(source, [...available.keys()])
    if (available.has(preferred)) ids.sort((a, b) => Number(b === preferred) - Number(a === preferred))
    const backups = ids.slice(0, 2)
    const latency = playbackSources.latencyMs(primary, source) ?? 1500
    const quality = backups.length && xin_xi.source !== 'local'
      ? getPlayQuality(settingState.setting['player.playQuality'], xin_xi)
      : '128k'

    return new Promise<UrlResult>((resolve, reject) => {
      let done = false
      let remaining = 1 + backups.length
      const timers = new Set<number>()
      const cancels = new Map<string, () => void>()
      const waiting = new Map<string, () => void>()
      const finish = (winner?: string) => {
        done = true
        candidateCancels?.delete(cancel)
        for (const timer of timers) BackgroundTimer.clearTimeout(timer)
        for (const [id, stop] of cancels) if (id !== winner) stop()
      }
      const cancel = () => {
        finish()
        reject(new Error(requestMsg.cancelRequest))
      }
      candidateCancels?.add(cancel)
      const failed = (error: unknown) => {
        if (done) return
        if (error instanceof Error && error.message === requestMsg.cancelRequest) {
          cancel()
        } else if (--remaining === 0) {
          finish()
          reject(error)
        } else {
          waiting.values().next().value?.()
        }
      }
      const run = async(id: string) => {
        if (done) return
        const start = Date.now()
        try {
          jian_cha_dang_qian()
          const api = available.get(id)
          let result: UrlResult
          if (api) {
            if (api.getApiId() !== id) throw new Error(requestMsg.fail)
            const qualities = api.getQualityList(source)
            const type = qualities.includes(quality) ? quality : (qualities.includes('320k') ? '320k' : qualities[0] ?? quality)
            const task = api.requestMusicUrl(source, xin_xi, type, 4000)
            if (!task) throw new Error(requestMsg.fail)
            cancels.set(id, task.cancel)
            const response = await task.promise
            result = { url: response.url, apiId: id, quality: response.type }
          } else {
            const url = await getMusicUrl({ musicInfo: xin_xi, isRefresh: shi_fou_shua_xin, allowToggleSource: false })
            result = { url, apiId: id }
          }
          if (done) return
          jian_cha_dang_qian()
          const url = result.url?.trim()
          if (!url || !/^https?:\/\/[^/?#\s]+/i.test(url) || isEncryptedAudioUrl(url) || shi_bai_lie_biao_di_zhi_lie_biao.has(url)) {
            throw new Error(requestMsg.fail)
          }
          finish(id)
          resolve({ ...result, url })
          playbackSources.recordLatency(id, source, Date.now() - start)
        } catch (error) {
          failed(error)
        }
      }
      // 主源截止时两路热备也已超过各自的 4 秒上限，统一收尾，忽略晚到的主源结果。
      timers.add(BackgroundTimer.setTimeout(() => {
        if (done) return
        finish()
        reject(new Error(requestMsg.timeout))
      }, Math.min(limit, backups.length ? 4500 : 12000)))
      let immediateId: string | undefined
      backups.forEach((id, index) => {
        const launch = () => {
          if (waiting.delete(id)) void run(id)
        }
        waiting.set(id, launch)
        const immediate = index === 0 && (id === preferred || playbackSources.blockedSource(primary, source) ||
          (playbackSources.latencyMs(id, source) ?? Infinity) < latency)
        if (immediate) immediateId = id
        else timers.add(BackgroundTimer.setTimeout(launch, index > 0 || latency <= 800 ? 250 : 120))
      })
      void run(primary)
      if (immediateId) waiting.get(immediateId)?.()
    })
  }

  const jie_xi = async(shi_fou_shua_xin = false): Promise<string> => {
    jian_cha_dang_qian()
    chu_fa_hou_tai_yu_re_lai_yuan_li_shi()
    if (yuan_shi.source == 'local' && !yuan_shi.meta.toggleMusicInfo) {
      // Retain local file/tag matching and its existing online fallback.
      const url = await withPlaybackTimeout(getMusicUrl({ musicInfo: ge_qu_xin_xi, isRefresh: shi_fou_shua_xin, onToggleSource: jian_ting_qie_huan_lai_yuan }))
      if (isEncryptedAudioUrl(url)) throw new Error(requestMsg.fail)
      return url
    }

    if (shi_fou_shua_xin && dang_qian) {
      shi_bai_lie_biao_di_zhi_lie_biao.add(dang_qian_di_zhi)
      if (!yi_shua_xin_lai_yuan_lie_biao.has(dang_qian.source)) {
        yi_shua_xin_lai_yuan_lie_biao.add(dang_qian.source)
        try {
          const jie_guo = await qing_qiu_dai_re_bei(dang_qian, true)
          if (jie_guo.url != dang_qian_di_zhi) {
            return ji_huo(dang_qian, jie_guo.url, jie_guo.apiId, jie_guo.quality)
          }
        } catch (cuo_wu) {
          jian_cha_dang_qian()
          if (cuo_wu instanceof Error && cuo_wu.message == requestMsg.cancelRequest) throw cuo_wu
        }
      }
      // Do not send an identical failed URL back to the player, or keep
      // refreshing a platform after its replacement URL also failed.
      shi_bai(dang_qian)
      dang_qian = undefined
    }

    const chang_shi_lai_yuan_lie_biao = async(xin_xi_lie_biao: LX.Music.MusicInfo[], shua_xin: boolean, tan_ce = false, limit = 12000): Promise<string | null> => {
      for (const xin_xi of xin_xi_lie_biao) {
        jian_cha_dang_qian()
        if (shi_bai_lie_biao_lai_yuan_lie_biao.has(xin_xi.source)) continue
        const shou_dong = qiang_zhi_shou_xuan && xin_xi === shou_xuan
        if (!shou_dong && (playbackSources.blockedTrack(huo_yue_yin_yuan, qu_mu, xin_xi.source) || (!tan_ce && playbackSources.blockedSource(huo_yue_yin_yuan, xin_xi.source)))) continue
        if (xin_xi.source != yuan_shi.source) jian_ting_qie_huan_lai_yuan()
        try {
          const jie_guo = await qing_qiu_dai_re_bei(xin_xi, shua_xin, undefined, limit)
          return ji_huo(xin_xi, jie_guo.url, jie_guo.apiId, jie_guo.quality)
        } catch (cuo_wu) {
          jian_cha_dang_qian()
          if (cuo_wu instanceof Error && cuo_wu.message == requestMsg.cancelRequest) throw cuo_wu
          shi_bai(xin_xi)
        }
      }
      return null
    }

    const yi_zhi = playbackSources.remembered(huo_yue_yin_yuan, qu_mu)
    const zui_jin = yi_zhi && musicVersionScore(can_kao, yi_zhi) != null ? yi_zhi : undefined
    const zhu = [
      ...(dang_qian ? [dang_qian] : []),
      ...(shou_xuan ? [shou_xuan] : []),
      ...(zui_jin ? [zui_jin] : []),
      ...(!shou_xuan || musicVersionScore(can_kao, yuan_shi) != null ? [yuan_shi] : []),
    ]
    let bei_xuan_lie_biao: Promise<LX.Music.MusicInfoOnline[]> | undefined
    const cha_zhao_bei_xuan_lie_biao = async() => {
      jian_cha_dang_qian()
      jian_ting_qie_huan_lai_yuan()
      bei_xuan_lie_biao ??= withPlaybackTimeout(getOtherSource(can_kao)).then(xin_xi_lie_biao => rankMusicVersions(can_kao, xin_xi_lie_biao))
      return playbackSources.sort(huo_yue_yin_yuan, qu_mu, await bei_xuan_lie_biao)
    }

    // 流式增量跨源换源：每个平台一返回立刻尝试解析，不等最慢平台搜索屏障
    const chang_shi_zeng_liang_kua_yuan = async(): Promise<{ url: string | null, candidates: LX.Music.MusicInfoOnline[] }> => {
      if (typeof getOtherSourceIncremental != 'function') {
        let hou_xuan: LX.Music.MusicInfoOnline[] = []
        try {
          hou_xuan = await cha_zhao_bei_xuan_lie_biao()
        } catch (cuo_wu_3) {
          jian_cha_dang_qian()
          if (cuo_wu_3 instanceof Error && cuo_wu_3.message == requestMsg.cancelRequest) throw cuo_wu_3
          if (!isBuiltinUserApiId(huo_yue_yin_yuan)) throw cuo_wu_3
        }
        const di_zhi = await chang_shi_lai_yuan_lie_biao(hou_xuan, true)
        return { url: di_zhi, candidates: hou_xuan }
      }

      jian_cha_dang_qian()
      jian_ting_qie_huan_lai_yuan()
      const dai_shi_dui_lie: LX.Music.MusicInfoOnline[] = []
      const yi_ru_dui = new Set<string>()
      const quan_bu_hou_xuan: LX.Music.MusicInfoOnline[] = []
      let sou_suo_wan_cheng = false
      let huan_xing_lie_biao: Array<() => void> = []
      const huan_xing = () => {
        const lie_biao = huan_xing_lie_biao
        huan_xing_lie_biao = []
        for (const fn of lie_biao) fn()
      }

      let stopped = false
      const enqueue = (batch: LX.Music.MusicInfoOnline[]) => {
        if (stopped || sou_suo_wan_cheng) return
        for (const xiang of batch) {
          const jian = `${xiang.source}:${xiang.id}`
          if (yi_ru_dui.has(jian)) continue
          yi_ru_dui.add(jian)
          quan_bu_hou_xuan.push(xiang)
          dai_shi_dui_lie.push(xiang)
        }
        if (dai_shi_dui_lie.length > 1) {
          const pai_xu = playbackSources.sort(huo_yue_yin_yuan, qu_mu, dai_shi_dui_lie)
          dai_shi_dui_lie.splice(0, dai_shi_dui_lie.length, ...pai_xu)
        }
        huan_xing()
      }
      const search = bei_xuan_lie_biao ?? getOtherSourceIncremental(can_kao, batch => {
        enqueue(rankMusicVersions(can_kao, batch))
      })
      void withPlaybackTimeout(search, 4500).then(all => {
        const matches = rankMusicVersions(can_kao, all)
        bei_xuan_lie_biao = Promise.resolve(matches)
        enqueue(matches)
      }).catch(() => {}).finally(() => {
        sou_suo_wan_cheng = true
        huan_xing()
      })

      const cancels = new Set<() => void>()
      const active = new Set<string>()
      const worker = async() => {
        while (!stopped) {
          jian_cha_dang_qian()
          const info = dai_shi_dui_lie.shift()
          if (!info) {
            if (sou_suo_wan_cheng) break
            await new Promise<void>(resolve => huan_xing_lie_biao.push(resolve))
            continue
          }
          if (active.has(info.source) || shi_bai_lie_biao_lai_yuan_lie_biao.has(info.source) ||
            playbackSources.blockedTrack(huo_yue_yin_yuan, qu_mu, info.source) ||
            playbackSources.blockedSource(huo_yue_yin_yuan, info.source)) continue
          active.add(info.source)
          try {
            const result = await qing_qiu_dai_re_bei(info, true, cancels, 4500)
            if (stopped) return null
            jian_cha_dang_qian()
            stopped = true
            return ji_huo(info, result.url, result.apiId, result.quality)
          } catch (error) {
            if (stopped) return null
            if (error instanceof Error && error.message === requestMsg.cancelRequest) throw error
            shi_bai(info)
          }
        }
        return null
      }
      const workers = [worker(), worker()]
      try {
        const first = await Promise.race(workers)
        const url = first ?? (await Promise.all(workers)).find(Boolean) ?? null
        return { url, candidates: playbackSources.sort(huo_yue_yin_yuan, qu_mu, quan_bu_hou_xuan) }
      } finally {
        stopped = true
        huan_xing()
        for (const cancel of cancels) cancel()
      }
    }

    const yi_ji_zhu = playbackSources.preferred(huo_yue_yin_yuan, qu_mu)
    if (!shou_xuan && !zui_jin && yi_ji_zhu && yi_ji_zhu.source != yuan_shi.source && !playbackSources.blockedSource(huo_yue_yin_yuan, yi_ji_zhu.source)) {
      try {
        const pi_pei_lie_biao = (await withPlaybackTimeout(cha_zhao_bei_xuan_lie_biao(), 250)).filter(xin_xi => xin_xi.source == yi_ji_zhu.source)
        const di_zhi_2 = await chang_shi_lai_yuan_lie_biao(pi_pei_lie_biao.slice(0, 1), true, false, 1200)
        if (di_zhi_2) return di_zhi_2
      } catch (cuo_wu_2) {
        jian_cha_dang_qian()
        // 历史查询超时后允许增量搜索独立推进。
        bei_xuan_lie_biao = undefined
        if (cuo_wu_2 instanceof Error && cuo_wu_2.message == requestMsg.cancelRequest) throw cuo_wu_2
      }
    }
    const di_zhi_3 = await chang_shi_lai_yuan_lie_biao(zhu, shi_fou_shua_xin)
    if (di_zhi_3) return di_zhi_3

    const { url: bei_xuan_di_zhi, candidates: hou_xuan_lie_biao } = await chang_shi_zeng_liang_kua_yuan()
    if (bei_xuan_di_zhi) return bei_xuan_di_zhi
    // If every compatible source is cooling down, allow one recovery probe;
    // don't skip an entire playlist solely because the network was briefly down.
    const tan_ce_lie_biao = playbackSources.sort(huo_yue_yin_yuan, qu_mu, [...zhu, ...hou_xuan_lie_biao])
      .filter(xin_xi => !shi_bai_lie_biao_lai_yuan_lie_biao.has(xin_xi.source) && !playbackSources.blockedTrack(huo_yue_yin_yuan, qu_mu, xin_xi.source))
      .sort((qian_xiang, hou_xiang) => playbackSources.cooldownUntil(huo_yue_yin_yuan, qian_xiang.source) - playbackSources.cooldownUntil(huo_yue_yin_yuan, hou_xiang.source))
    if (tan_ce_lie_biao.length) {
      const tan_ce = await chang_shi_lai_yuan_lie_biao(tan_ce_lie_biao.slice(0, 1), true, true)
      if (tan_ce) return tan_ce
    }
    if (isBuiltinUserApiId(huo_yue_yin_yuan)) {
      const yi_chang_shi_yin_yuan_lie_biao = new Set([huo_yue_yin_yuan])
      const qie_huan_yin_yuan = qie_huan_builtin_yin_yuan ?? (async(yin_yuan_biao_shi_biao_shi: string) => {
        setApiSource(yin_yuan_biao_shi_biao_shi)
        return withPlaybackTimeout(global.lx.apiInitPromise[0], 6000).catch(() => false)
      })
      for (const xia_yi_ge_yin_yuan_biao_shi_biao_shi of rankBuiltinApiIds(can_kao.source, BUILTIN_USER_API_IDS)) {
        if (yi_chang_shi_yin_yuan_lie_biao.has(xia_yi_ge_yin_yuan_biao_shi_biao_shi)) continue
        yi_chang_shi_yin_yuan_lie_biao.add(xia_yi_ge_yin_yuan_biao_shi_biao_shi)
        jian_cha_dang_qian()
        huo_yue_yin_yuan = xia_yi_ge_yin_yuan_biao_shi_biao_shi
        jian_ting_zi_dong_qie_huan_yin_yuan?.(xia_yi_ge_yin_yuan_biao_shi_biao_shi)
        let yi_chu_shi_hua = false
        try {
          yi_chu_shi_hua = await qie_huan_yin_yuan(xia_yi_ge_yin_yuan_biao_shi_biao_shi)
        } catch {
          yi_chu_shi_hua = false
        }
        if (!yi_chu_shi_hua) continue
        shi_bai_lie_biao_lai_yuan_lie_biao.clear()
        const xia_yi_ge_yi_zhi = playbackSources.remembered(huo_yue_yin_yuan, qu_mu)
        const xia_yi_ge_zui_jin = xia_yi_ge_yi_zhi && musicVersionScore(can_kao, xia_yi_ge_yi_zhi) != null ? xia_yi_ge_yi_zhi : undefined
        const xia_yi_ge_zhu = [
          ...(shou_xuan ? [shou_xuan] : []),
          ...(xia_yi_ge_zui_jin ? [xia_yi_ge_zui_jin] : []),
          ...(!shou_xuan || musicVersionScore(can_kao, yuan_shi) != null ? [yuan_shi] : []),
        ]
        const xia_yi_ge_zhu_di_zhi = await chang_shi_lai_yuan_lie_biao(xia_yi_ge_zhu, true)
        if (xia_yi_ge_zhu_di_zhi) return xia_yi_ge_zhu_di_zhi
        let xia_yi_ge_hou_xuan_lie_biao: LX.Music.MusicInfoOnline[] = []
        try {
          xia_yi_ge_hou_xuan_lie_biao = await cha_zhao_bei_xuan_lie_biao()
        } catch (cuo_wu_4) {
          jian_cha_dang_qian()
          if (cuo_wu_4 instanceof Error && cuo_wu_4.message == requestMsg.cancelRequest) throw cuo_wu_4
        }
        const xia_yi_ge_hou_xuan_di_zhi = await chang_shi_lai_yuan_lie_biao(xia_yi_ge_hou_xuan_lie_biao, true)
        if (xia_yi_ge_hou_xuan_di_zhi) return xia_yi_ge_hou_xuan_di_zhi
        const xia_yi_ge_tan_ce_lie_biao = playbackSources.sort(huo_yue_yin_yuan, qu_mu, [...xia_yi_ge_zhu, ...xia_yi_ge_hou_xuan_lie_biao])
          .filter(xin_xi => !shi_bai_lie_biao_lai_yuan_lie_biao.has(xin_xi.source) && !playbackSources.blockedTrack(huo_yue_yin_yuan, qu_mu, xin_xi.source))
          .sort((qian_xiang, hou_xiang) => playbackSources.cooldownUntil(huo_yue_yin_yuan, qian_xiang.source) - playbackSources.cooldownUntil(huo_yue_yin_yuan, hou_xiang.source))
        if (xia_yi_ge_tan_ce_lie_biao.length) {
          const xia_yi_ge_tan_ce = await chang_shi_lai_yuan_lie_biao(xia_yi_ge_tan_ce_lie_biao.slice(0, 1), true, true)
          if (xia_yi_ge_tan_ce) return xia_yi_ge_tan_ce
        }
      }
    }
    throw new Error(global.i18n.t('toggle_source_failed'))
  }
  return Object.assign(jie_xi, {
    getLastResolvedMeta: (): ResolvedTrackMeta | null => zui_hou_yuan_shu_ju ? { ...zui_hou_yuan_shu_ju } : null,
    needsObservation: () => shi_fou_dang_qian() && (settingState.setting['common.apiSource'] ?? '') == huo_yue_yin_yuan &&
      dang_qian != null && dang_qian.source != 'local' && !yi_que_ren,
    observe(wei_zhi: number, bo_fang_zhong: boolean, yuan_sheng_qu_mu_biao_shi_biao_shi: string, bei_su = 1) {
      if (!shi_fou_dang_qian() || (settingState.setting['common.apiSource'] ?? '') != huo_yue_yin_yuan || !dang_qian || dang_qian.source == 'local' ||
        !bo_fang_zhong || !Number.isFinite(wei_zhi) || !yuan_sheng_qu_mu_biao_shi_biao_shi.endsWith(`__//${dang_qian_di_zhi}`)) {
        shang_ci_wei_zhi = undefined; yi_tui_jin = 0
        return
      }
      if (yi_que_ren) return
      const shi_jian = Date.now()
      if (shang_ci_wei_zhi) {
        const yi_jing_guo = (shi_jian - shang_ci_wei_zhi.at) / 1000
        const zeng_liang = wei_zhi - shang_ci_wei_zhi.position
        const bo_fang_bei_su = Math.max(0.25, Number.isFinite(bei_su) ? bei_su : 1)
        if (yi_jing_guo > 0 && yi_jing_guo <= Math.max(1.5, 1.5 / bo_fang_bei_su) && zeng_liang > 0 && zeng_liang <= yi_jing_guo * bo_fang_bei_su + 0.5) yi_tui_jin += zeng_liang
        else yi_tui_jin = 0
      }
      shang_ci_wei_zhi = { position: wei_zhi, at: shi_jian }
      if (yi_tui_jin >= 3) {
        yi_que_ren = true
        playbackSources.success(dang_qian_yin_yuan, qu_mu, dang_qian)
      }
    },
  })
}

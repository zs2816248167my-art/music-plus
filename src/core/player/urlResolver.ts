import { getMusicUrl } from '@/core/music'
import { getOtherSource, getOtherSourceIncremental, getPlayQuality } from '@/core/music/utils'
import { requestMsg } from '@/utils/message'
import BackgroundTimer from 'react-native-background-timer'
import settingState from '@/store/setting/state'
import { playbackSources } from './sourceReliability'
import { musicVersionScore, rankMusicVersions } from '@/utils/musicVersionMatch'
import { BUILTIN_USER_API_IDS, isBuiltinUserApiId } from '@/config/builtinUserApi'
import { setApiSource } from '@/core/apiSource'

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

  const qing_qiu_dai_re_bei = async(xin_xi: LX.Music.MusicInfo, shi_fou_shua_xin: boolean): Promise<{ url: string, apiId: string, quality?: LX.Quality }> => {
    jian_cha_dang_qian()
    const qi_shi_shi_jian = Date.now()
    const re_bei = global.lx?.standbyUserApi
    const ke_yong_re_bei =
      xin_xi.source != 'local' &&
      isBuiltinUserApiId(huo_yue_yin_yuan) &&
      re_bei != null &&
      re_bei.getApiId() !== '' &&
      re_bei.getApiId() !== huo_yue_yin_yuan &&
      re_bei.supportsMusicUrl(xin_xi.source)

    if (!ke_yong_re_bei) {
      const di_zhi = await withPlaybackTimeout(getMusicUrl({ musicInfo: xin_xi, isRefresh: shi_fou_shua_xin, allowToggleSource: false }))
      jian_cha_dang_qian()
      if (!di_zhi?.trim()) throw new Error(requestMsg.fail)
      if (shi_bai_lie_biao_di_zhi_lie_biao.has(di_zhi)) throw new Error(requestMsg.fail)
      playbackSources.recordLatency?.(huo_yue_yin_yuan, xin_xi.source, Date.now() - qi_shi_shi_jian)
      return { url: di_zhi, apiId: huo_yue_yin_yuan }
    }

    // 双 QuickJS 热备阶梯竞速：主源慢或超时自动并行触发已预热的 standby QuickJS，谁先出合法 URL 即胜出
    const zhu_yan_chi = playbackSources.latencyMs?.(huo_yue_yin_yuan, xin_xi.source) ?? 0
    const jing_su_yan_chi = playbackSources.blockedSource(huo_yue_yin_yuan, xin_xi.source)
      ? 0
      : (zhu_yan_chi > 800 ? 150 : 350)
    const mu_biao_yin_zhi = typeof getPlayQuality == 'function'
      ? getPlayQuality(settingState.setting['player.playQuality'], xin_xi)
      : '320k'
    const re_bei_yin_zhi_zu = re_bei.getQualityList(xin_xi.source)
    const re_bei_yin_zhi = re_bei_yin_zhi_zu.includes(mu_biao_yin_zhi)
      ? mu_biao_yin_zhi
      : (re_bei_yin_zhi_zu.includes('320k') ? '320k' : (re_bei_yin_zhi_zu[0] ?? mu_biao_yin_zhi))

    return await new Promise<{ url: string, apiId: string, quality?: LX.Quality }>((resolve, reject) => {
      let yi_jie_shu = false
      let re_bei_yi_qi_dong = false
      let zhu_yi_shi_bai = false
      let re_bei_yi_shi_bai = false
      let zui_hou_cuo_wu: unknown = new Error(requestMsg.fail)
      let re_bei_qu_xiao: (() => void) | null = null
      let ding_shi_qi: number | undefined
      let zhu_chao_shi_qi: number | undefined

      const qing_li = () => {
        if (ding_shi_qi !== undefined) {
          BackgroundTimer.clearTimeout(ding_shi_qi)
          ding_shi_qi = undefined
        }
        if (zhu_chao_shi_qi !== undefined) {
          BackgroundTimer.clearTimeout(zhu_chao_shi_qi)
          zhu_chao_shi_qi = undefined
        }
      }

      const sheng_chu = (jie_guo: { url: string, apiId: string, quality?: LX.Quality }, yong_shi: number) => {
        if (yi_jie_shu) return
        yi_jie_shu = true
        qing_li()
        if (jie_guo.apiId === huo_yue_yin_yuan) re_bei_qu_xiao?.()
        playbackSources.recordLatency?.(jie_guo.apiId, xin_xi.source, yong_shi)
        resolve(jie_guo)
      }

      const jian_cha_quan_bai = () => {
        if (yi_jie_shu) return
        if (zhu_yi_shi_bai && re_bei_yi_shi_bai) {
          yi_jie_shu = true
          qing_li()
          reject(zui_hou_cuo_wu instanceof Error ? zui_hou_cuo_wu : new Error(requestMsg.fail))
        }
      }

      const qi_dong_re_bei = () => {
        if (yi_jie_shu || re_bei_yi_qi_dong) return
        re_bei_yi_qi_dong = true
        qing_li()
        const re_bei_qi_shi = Date.now()
        const ren_wu = re_bei.requestMusicUrl(xin_xi.source, xin_xi, re_bei_yin_zhi, 5000)
        if (!ren_wu) {
          re_bei_yi_shi_bai = true
          jian_cha_quan_bai()
          return
        }
        re_bei_qu_xiao = ren_wu.cancel
        ren_wu.promise.then((jie_guo) => {
          if (yi_jie_shu) return
          try { jian_cha_dang_qian() } catch (cuo_wu) {
            yi_jie_shu = true
            reject(cuo_wu)
            return
          }
          const di_zhi = jie_guo?.url?.trim() ?? ''
          if (!di_zhi || !/^https?:\/\//i.test(di_zhi) || shi_bai_lie_biao_di_zhi_lie_biao.has(di_zhi)) {
            re_bei_yi_shi_bai = true
            jian_cha_quan_bai()
            return
          }
          sheng_chu({ url: di_zhi, apiId: jie_guo.apiId, quality: jie_guo.type }, Date.now() - re_bei_qi_shi)
        }).catch((cuo_wu) => {
          zui_hou_cuo_wu = cuo_wu
          re_bei_yi_shi_bai = true
          jian_cha_quan_bai()
        })
      }

      if (jing_su_yan_chi <= 0) qi_dong_re_bei()
      else ding_shi_qi = BackgroundTimer.setTimeout(qi_dong_re_bei, jing_su_yan_chi)

      zhu_chao_shi_qi = BackgroundTimer.setTimeout(() => {
        zhu_chao_shi_qi = undefined
        if (yi_jie_shu) return
        zui_hou_cuo_wu = new Error(requestMsg.timeout)
        zhu_yi_shi_bai = true
        qi_dong_re_bei()
        jian_cha_quan_bai()
      }, 12_000)

      getMusicUrl({ musicInfo: xin_xi, isRefresh: shi_fou_shua_xin, allowToggleSource: false }).then((di_zhi) => {
        if (yi_jie_shu) return
        try { jian_cha_dang_qian() } catch (cuo_wu) {
          yi_jie_shu = true
          qing_li()
          re_bei_qu_xiao?.()
          reject(cuo_wu)
          return
        }
        if (!di_zhi?.trim() || shi_bai_lie_biao_di_zhi_lie_biao.has(di_zhi)) {
          zhu_yi_shi_bai = true
          qi_dong_re_bei()
          jian_cha_quan_bai()
          return
        }
        sheng_chu({ url: di_zhi, apiId: huo_yue_yin_yuan }, Date.now() - qi_shi_shi_jian)
      }).catch((cuo_wu) => {
        if (cuo_wu instanceof Error && cuo_wu.message == requestMsg.cancelRequest) {
          if (!yi_jie_shu) {
            yi_jie_shu = true
            qing_li()
            re_bei_qu_xiao?.()
            reject(cuo_wu)
          }
          return
        }
        zui_hou_cuo_wu = cuo_wu
        zhu_yi_shi_bai = true
        qi_dong_re_bei()
        jian_cha_quan_bai()
      })
    })
  }

  const jie_xi = async(shi_fou_shua_xin = false): Promise<string> => {
    jian_cha_dang_qian()
    chu_fa_hou_tai_yu_re_lai_yuan_li_shi()
    if (yuan_shi.source == 'local' && !yuan_shi.meta.toggleMusicInfo) {
      // Retain local file/tag matching and its existing online fallback.
      return withPlaybackTimeout(getMusicUrl({ musicInfo: ge_qu_xin_xi, isRefresh: shi_fou_shua_xin, onToggleSource: jian_ting_qie_huan_lai_yuan }))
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

    const chang_shi_lai_yuan_lie_biao = async(xin_xi_lie_biao: LX.Music.MusicInfo[], shua_xin: boolean, tan_ce = false): Promise<string | null> => {
      for (const xin_xi of xin_xi_lie_biao) {
        jian_cha_dang_qian()
        if (shi_bai_lie_biao_lai_yuan_lie_biao.has(xin_xi.source)) continue
        const shou_dong = qiang_zhi_shou_xuan && xin_xi === shou_xuan
        if (!shou_dong && (playbackSources.blockedTrack(huo_yue_yin_yuan, qu_mu, xin_xi.source) || (!tan_ce && playbackSources.blockedSource(huo_yue_yin_yuan, xin_xi.source)))) continue
        if (xin_xi.source != yuan_shi.source) jian_ting_qie_huan_lai_yuan()
        try {
          const jie_guo = await qing_qiu_dai_re_bei(xin_xi, shua_xin)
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
      if (typeof getOtherSourceIncremental != 'function' || bei_xuan_lie_biao) {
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

      const sou_suo_ren_wu = getOtherSourceIncremental(can_kao, (pi_ci) => {
        const you_xiao = rankMusicVersions(can_kao, pi_ci)
        for (const xiang of you_xiao) {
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
      }).then((quan_bu) => {
        const pi_pei = rankMusicVersions(can_kao, quan_bu)
        bei_xuan_lie_biao = Promise.resolve(pi_pei)
        for (const xiang of pi_pei) {
          const jian = `${xiang.source}:${xiang.id}`
          if (yi_ru_dui.has(jian)) continue
          yi_ru_dui.add(jian)
          quan_bu_hou_xuan.push(xiang)
          dai_shi_dui_lie.push(xiang)
        }
        return pi_pei
      }).catch(() => [] as LX.Music.MusicInfoOnline[]).finally(() => {
        sou_suo_wan_cheng = true
        huan_xing()
      })
      void sou_suo_ren_wu

      while (true) {
        jian_cha_dang_qian()
        const xia_yi_ge = dai_shi_dui_lie.shift()
        if (!xia_yi_ge) {
          if (sou_suo_wan_cheng) break
          await new Promise<void>(resolve => huan_xing_lie_biao.push(resolve))
          continue
        }
        const di_zhi = await chang_shi_lai_yuan_lie_biao([xia_yi_ge], true)
        if (di_zhi) return { url: di_zhi, candidates: quan_bu_hou_xuan }
      }
      return { url: null, candidates: playbackSources.sort(huo_yue_yin_yuan, qu_mu, quan_bu_hou_xuan) }
    }

    const yi_ji_zhu = playbackSources.preferred(huo_yue_yin_yuan, qu_mu)
    if (!shou_xuan && !zui_jin && yi_ji_zhu && yi_ji_zhu.source != yuan_shi.source && !playbackSources.blockedSource(huo_yue_yin_yuan, yi_ji_zhu.source)) {
      try {
        const pi_pei_lie_biao = (await cha_zhao_bei_xuan_lie_biao()).filter(xin_xi => xin_xi.source == yi_ji_zhu.source)
        const di_zhi_2 = await chang_shi_lai_yuan_lie_biao(pi_pei_lie_biao, true)
        if (di_zhi_2) return di_zhi_2
      } catch (cuo_wu_2) {
        jian_cha_dang_qian()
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
      for (const xia_yi_ge_yin_yuan_biao_shi_biao_shi of BUILTIN_USER_API_IDS) {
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

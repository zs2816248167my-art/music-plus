import { getMusicUrl } from '@/core/music'
import { getOtherSource } from '@/core/music/utils'
import { requestMsg } from '@/utils/message'
import BackgroundTimer from 'react-native-background-timer'
import settingState from '@/store/setting/state'
import { playbackSources } from './sourceReliability'
import { musicVersionScore, rankMusicVersions } from '@/utils/musicVersionMatch'
import { BUILTIN_USER_API_IDS, isBuiltinUserApiId } from '@/config/builtinUserApi'
import { setApiSource } from '@/core/apiSource'

let bo_fang_lai_yuan_lie_biao_jiu_xu = false
let bo_fang_lai_yuan_lie_biao_jiu_xu_cheng_nuo: Promise<void> | null = null
const que_bao_bo_fang_lai_yuan_lie_biao_jiu_xu = async() => {
  if (bo_fang_lai_yuan_lie_biao_jiu_xu) return
  bo_fang_lai_yuan_lie_biao_jiu_xu_cheng_nuo ??= playbackSources.ready().then(() => {
    bo_fang_lai_yuan_lie_biao_jiu_xu = true
  }).catch(() => {})
  await withPlaybackTimeout(bo_fang_lai_yuan_lie_biao_jiu_xu_cheng_nuo, 1000).catch(() => {})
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
  const ji_huo = (xin_xi: LX.Music.MusicInfo, di_zhi: string) => {
    dang_qian = xin_xi
    dang_qian_di_zhi = di_zhi
    shang_ci_wei_zhi = undefined
    yi_tui_jin = 0
    yi_que_ren = false
    return di_zhi
  }
  const qing_qiu = async(xin_xi: LX.Music.MusicInfo, shi_fou_shua_xin: boolean) => {
    jian_cha_dang_qian()
    const di_zhi = await withPlaybackTimeout(getMusicUrl({ musicInfo: xin_xi, isRefresh: shi_fou_shua_xin, allowToggleSource: false }))
    jian_cha_dang_qian()
    if (!di_zhi?.trim()) throw new Error(requestMsg.fail)
    if (shi_bai_lie_biao_di_zhi_lie_biao.has(di_zhi)) throw new Error(requestMsg.fail)
    return di_zhi
  }

  const jie_xi = async(shi_fou_shua_xin = false): Promise<string> => {
    jian_cha_dang_qian()
    // History is an optimization. Slow/unavailable storage cannot block audio.
    await que_bao_bo_fang_lai_yuan_lie_biao_jiu_xu()
    jian_cha_dang_qian()
    if (yuan_shi.source == 'local' && !yuan_shi.meta.toggleMusicInfo) {
      // Retain local file/tag matching and its existing online fallback.
      return withPlaybackTimeout(getMusicUrl({ musicInfo: ge_qu_xin_xi, isRefresh: shi_fou_shua_xin, onToggleSource: jian_ting_qie_huan_lai_yuan }))
    }

    if (shi_fou_shua_xin && dang_qian) {
      shi_bai_lie_biao_di_zhi_lie_biao.add(dang_qian_di_zhi)
      if (!yi_shua_xin_lai_yuan_lie_biao.has(dang_qian.source)) {
        yi_shua_xin_lai_yuan_lie_biao.add(dang_qian.source)
        try {
          const di_zhi = await qing_qiu(dang_qian, true)
          if (di_zhi != dang_qian_di_zhi) {
            return ji_huo(dang_qian, di_zhi)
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
          const di_zhi = await qing_qiu(xin_xi, shua_xin)
          return ji_huo(xin_xi, di_zhi)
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

    let hou_xuan_lie_biao: LX.Music.MusicInfoOnline[] = []
    try {
      hou_xuan_lie_biao = await cha_zhao_bei_xuan_lie_biao()
    } catch (cuo_wu_3) {
      jian_cha_dang_qian()
      if (cuo_wu_3 instanceof Error && cuo_wu_3.message == requestMsg.cancelRequest) throw cuo_wu_3
      if (!isBuiltinUserApiId(huo_yue_yin_yuan)) throw cuo_wu_3
    }
    const bei_xuan_di_zhi = await chang_shi_lai_yuan_lie_biao(hou_xuan_lie_biao, true)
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
        playbackSources.success(huo_yue_yin_yuan, qu_mu, dang_qian)
      }
    },
  })
}

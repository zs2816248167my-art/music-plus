import { getData, saveData } from '@/plugins/storage'

const jian_2 = 'musicplus_playback_sources_v1'
export const SOURCE_HISTORY_MS = 24 * 60 * 60 * 1000
export const SOURCE_COOLDOWN_MS = 2 * 60 * 1000
const qu_mu_bian_liang_cooldown_hao_miao = 15 * 60 * 1000
const bian_liang_failure_chuang_kou_hao_miao = 30 * 60 * 1000
const lai_yuan_lie_biao_2 = new Set(['kw', 'kg', 'tx', 'wy', 'mg'])

interface SourceRecord { api: string, source: string, successAt: number, failures: Array<{ track: string, at: number }>, until: number, latencyEwmaMs?: number }
interface TrackRecord { api: string, track: string, source: string, id: string, successAt: number, failures: Array<{ source: string, until: number }> }
interface History { version: 1, sources: SourceRecord[], tracks: TrackRecord[] }
interface Options { load: () => Promise<unknown>, save: (history: History) => Promise<void>, now?: () => number }
const ji_lu = (zhi: unknown): zhi is Record<string, unknown> => zhi != null && typeof zhi == 'object' && !Array.isArray(zhi)
const jian_wen_ben = (zhi: unknown): zhi is string => typeof zhi == 'string' && zhi.length > 0 && zhi.length <= 512

/** Local, bounded history, isolated by the selected custom API and platform. */
export const createSourceReliability = ({ load: jia_zai, save: bao_cun, now: dang_qian_shi_jian = Date.now }: Options) => {
  let lai_yuan_lie_biao: SourceRecord[] = []
  let qu_mu_lie_biao: TrackRecord[] = []
  const zui_jin_xin_xi = new Map<string, LX.Music.MusicInfoOnline>()
  let jia_zai_zhong: Promise<void> | undefined
  let yi_jiu_xu = false
  let bao_cun_zhong = Promise.resolve()
  let dai_bao_cun = false
  const ying_she_jian = (yin_yuan: string, qu_mu: string) => JSON.stringify([yin_yuan, qu_mu])
  const you_xiao_shi_jian = (zhi: unknown): zhi is number => typeof zhi == 'number' && Number.isFinite(zhi) && zhi >= 0 && zhi <= dang_qian_shi_jian()
  const xiu_jian = () => {
    lai_yuan_lie_biao = lai_yuan_lie_biao.filter(xiang => Math.max(xiang.successAt, ...xiang.failures.map(shi_bai => shi_bai.at)) > dang_qian_shi_jian() - SOURCE_HISTORY_MS).slice(-40)
    for (const xiang of lai_yuan_lie_biao) xiang.failures = xiang.failures.filter(shi_bai => shi_bai.at > dang_qian_shi_jian() - bian_liang_failure_chuang_kou_hao_miao)
    qu_mu_lie_biao = qu_mu_lie_biao.filter(xiang => xiang.successAt > dang_qian_shi_jian() - SOURCE_HISTORY_MS || xiang.failures.some(shi_bai => shi_bai.until > dang_qian_shi_jian())).slice(-128)
    for (const xiang_2 of qu_mu_lie_biao) xiang_2.failures = xiang_2.failures.filter(shi_bai => shi_bai.until > dang_qian_shi_jian())
    const bao_liu = new Set(qu_mu_lie_biao.map(xiang => ying_she_jian(xiang.api, xiang.track)))
    for (const jian of zui_jin_xin_xi.keys()) if (!bao_liu.has(jian)) zui_jin_xin_xi.delete(jian)
  }
  const chi_jiu_hua = () => {
    xiu_jian()
    if (dai_bao_cun) return
    dai_bao_cun = true
    bao_cun_zhong = bao_cun_zhong.then(async() => {
      dai_bao_cun = false
      const kuai_zhao: History = {
        version: 1,
        sources: lai_yuan_lie_biao.map(xiang => ({ ...xiang, failures: xiang.failures.map(f => ({ ...f })) })),
        tracks: qu_mu_lie_biao.map(xiang => ({ ...xiang, failures: xiang.failures.map(f => ({ ...f })) })),
      }
      await bao_cun(kuai_zhao)
    }).catch(cuo_wu => {
      dai_bao_cun = false
      console.warn('Playback source history save failed', cuo_wu)
    })
  }
  const jiu_xu = async() => {
    jia_zai_zhong ??= jia_zai().then(zhi => {
      yi_jiu_xu = true
      if (!ji_lu(zhi) || zhi.version !== 1) return
      if (Array.isArray(zhi.sources)) {
        for (const xiang of zhi.sources.slice(-40)) {
          if (!ji_lu(xiang) || !jian_wen_ben(xiang.api) || typeof xiang.source != 'string' || !lai_yuan_lie_biao_2.has(xiang.source) || !you_xiao_shi_jian(xiang.successAt)) continue
          if (lai_yuan_lie_biao.some(yi_cun => yi_cun.api == xiang.api && yi_cun.source == xiang.source)) continue
          const shi_bai_ji_lu = Array.isArray(xiang.failures) ? xiang.failures.filter((shi_bai): shi_bai is { track: string, at: number } =>
            ji_lu(shi_bai) && jian_wen_ben(shi_bai.track) && you_xiao_shi_jian(shi_bai.at)).slice(-3) : []
          const yan_chi = typeof xiang.latencyEwmaMs == 'number' && Number.isFinite(xiang.latencyEwmaMs) && xiang.latencyEwmaMs > 0 ? xiang.latencyEwmaMs : undefined
          lai_yuan_lie_biao.push({
            api: xiang.api,
            source: xiang.source,
            successAt: xiang.successAt,
            failures: shi_bai_ji_lu,
            until: typeof xiang.until == 'number' && Number.isFinite(xiang.until) && xiang.until <= dang_qian_shi_jian() + SOURCE_COOLDOWN_MS ? Math.max(0, xiang.until) : 0,
            ...(yan_chi != null ? { latencyEwmaMs: yan_chi } : {}),
          })
        }
      }
      if (Array.isArray(zhi.tracks)) {
        for (const xiang_2 of zhi.tracks.slice(-128)) {
          if (!ji_lu(xiang_2) || !jian_wen_ben(xiang_2.api) || !jian_wen_ben(xiang_2.track) || typeof xiang_2.source != 'string' ||
          (xiang_2.source !== '' && !lai_yuan_lie_biao_2.has(xiang_2.source)) || typeof xiang_2.id != 'string' || xiang_2.id.length > 512 || !you_xiao_shi_jian(xiang_2.successAt)) continue
          if (qu_mu_lie_biao.some(yi_cun => yi_cun.api == xiang_2.api && yi_cun.track == xiang_2.track)) continue
          const shi_bai_ji_lu_2 = Array.isArray(xiang_2.failures) ? xiang_2.failures.filter((shi_bai): shi_bai is { source: string, until: number } =>
            ji_lu(shi_bai) && typeof shi_bai.source == 'string' && lai_yuan_lie_biao_2.has(shi_bai.source) && typeof shi_bai.until == 'number' &&
          Number.isFinite(shi_bai.until) && shi_bai.until > dang_qian_shi_jian() && shi_bai.until <= dang_qian_shi_jian() + qu_mu_bian_liang_cooldown_hao_miao).slice(-5) : []
          qu_mu_lie_biao.push({ api: xiang_2.api, track: xiang_2.track, source: xiang_2.source, id: xiang_2.id, successAt: xiang_2.successAt, failures: shi_bai_ji_lu_2 })
        }
      }
      xiu_jian()
    }).catch(cuo_wu => {
      yi_jiu_xu = true
      console.warn('Playback source history load failed', cuo_wu)
    })
    await jia_zai_zhong
  }
  const lai_yuan_ji_lu = (yin_yuan: string, lai_yuan: string) => lai_yuan_lie_biao.find(xiang => xiang.api == yin_yuan && xiang.source == lai_yuan)
  const qu_mu_ji_lu = (yin_yuan: string, qu_mu: string) => qu_mu_lie_biao.find(xiang => xiang.api == yin_yuan && xiang.track == qu_mu)
  const yi_lan_jie_qu_mu = (yin_yuan: string, qu_mu: string, lai_yuan: string) =>
    qu_mu_ji_lu(yin_yuan, qu_mu)?.failures.some(shi_bai => shi_bai.source == lai_yuan && shi_bai.until > dang_qian_shi_jian()) ?? false
  const yi_lan_jie_lai_yuan = (yin_yuan: string, lai_yuan: string) => (lai_yuan_ji_lu(yin_yuan, lai_yuan)?.until ?? 0) > dang_qian_shi_jian()
  const shou_xuan = (yin_yuan: string, qu_mu: string) => {
    const xiang = qu_mu_ji_lu(yin_yuan, qu_mu)
    return xiang && xiang.successAt > dang_qian_shi_jian() - SOURCE_HISTORY_MS && xiang.source ? xiang : undefined
  }
  const pai_xu = <T extends LX.Music.MusicInfo>(yin_yuan: string, qu_mu: string, hou_xuan_lie_biao: T[]): T[] => {
    const yi_ji_zhu = shou_xuan(yin_yuan, qu_mu)
    return hou_xuan_lie_biao.map((xin_xi, suo_yin) => {
      const ji_lu_xiang = lai_yuan_ji_lu(yin_yuan, xin_xi.source)
      return {
        info: xin_xi,
        index: suo_yin,
        recent: yi_ji_zhu?.source == xin_xi.source && yi_ji_zhu.id == xin_xi.id,
        success: ji_lu_xiang?.successAt ?? 0,
        latency: ji_lu_xiang?.latencyEwmaMs ?? 1500,
      }
    })
      .sort((qian_xiang, hou_xiang) => Number(hou_xiang.recent) - Number(qian_xiang.recent) ||
        Number(hou_xiang.success > dang_qian_shi_jian() - SOURCE_HISTORY_MS) - Number(qian_xiang.success > dang_qian_shi_jian() - SOURCE_HISTORY_MS) ||
        (qian_xiang.latency - hou_xiang.latency) ||
        hou_xiang.success - qian_xiang.success || qian_xiang.index - hou_xiang.index)
      .map(xiang => xiang.info)
  }
  return {
    ready: jiu_xu,
    isReady: () => yi_jiu_xu,
    blockedTrack: yi_lan_jie_qu_mu,
    blockedSource: yi_lan_jie_lai_yuan,
    preferred: shou_xuan,
    sort: pai_xu,
    latencyMs: (yin_yuan: string, lai_yuan: string) => lai_yuan_ji_lu(yin_yuan, lai_yuan)?.latencyEwmaMs,
    recordLatency(yin_yuan: string, lai_yuan: string, hao_miao: number) {
      if (!lai_yuan_lie_biao_2.has(lai_yuan) || !Number.isFinite(hao_miao) || hao_miao <= 0) return
      const qian_zhi_hao_miao = Math.max(1, Math.min(15_000, Math.round(hao_miao)))
      let xiang = lai_yuan_ji_lu(yin_yuan, lai_yuan)
      if (!xiang) {
        xiang = { api: yin_yuan, source: lai_yuan, successAt: dang_qian_shi_jian(), failures: [], until: 0, latencyEwmaMs: qian_zhi_hao_miao }
        lai_yuan_lie_biao.push(xiang)
      } else {
        xiang.latencyEwmaMs = xiang.latencyEwmaMs == null ? qian_zhi_hao_miao : Math.round(xiang.latencyEwmaMs * 0.75 + qian_zhi_hao_miao * 0.25)
      }
      chi_jiu_hua()
    },
    remembered: (yin_yuan: string, qu_mu: string) => shou_xuan(yin_yuan, qu_mu) ? zui_jin_xin_xi.get(ying_she_jian(yin_yuan, qu_mu)) : undefined,
    cooldownUntil: (yin_yuan: string, lai_yuan: string) => lai_yuan_ji_lu(yin_yuan, lai_yuan)?.until ?? 0,
    failure(yin_yuan: string, qu_mu: string, lai_yuan: string, ge_qu_shen_fen = qu_mu) {
      if (!lai_yuan_lie_biao_2.has(lai_yuan)) return
      xiu_jian()
      let xiang = lai_yuan_ji_lu(yin_yuan, lai_yuan)
      if (!xiang) { xiang = { api: yin_yuan, source: lai_yuan, successAt: 0, failures: [], until: 0 }; lai_yuan_lie_biao.push(xiang) }
      // Refreshing one bad song repeatedly cannot quarantine a whole platform.
      if (!xiang.failures.some(shi_bai => shi_bai.track == ge_qu_shen_fen)) xiang.failures.push({ track: ge_qu_shen_fen, at: dang_qian_shi_jian() })
      xiang.failures = xiang.failures.slice(-3)
      if (xiang.failures.length >= 3) xiang.until = dang_qian_shi_jian() + SOURCE_COOLDOWN_MS
      let tiao_mu = qu_mu_ji_lu(yin_yuan, qu_mu)
      if (!tiao_mu) { tiao_mu = { api: yin_yuan, track: qu_mu, source: '', id: '', successAt: 0, failures: [] }; qu_mu_lie_biao.push(tiao_mu) }
      tiao_mu.failures = [...tiao_mu.failures.filter(shi_bai => shi_bai.source != lai_yuan), { source: lai_yuan, until: dang_qian_shi_jian() + qu_mu_bian_liang_cooldown_hao_miao }]
      chi_jiu_hua()
    },
    success(yin_yuan: string, qu_mu: string, xin_xi: LX.Music.MusicInfoOnline) {
      xiu_jian()
      const jiu_yan_chi = lai_yuan_ji_lu(yin_yuan, xin_xi.source)?.latencyEwmaMs
      lai_yuan_lie_biao = lai_yuan_lie_biao.filter(xiang => xiang.api != yin_yuan || xiang.source != xin_xi.source)
      lai_yuan_lie_biao.push({ api: yin_yuan, source: xin_xi.source, successAt: dang_qian_shi_jian(), failures: [], until: 0, ...(jiu_yan_chi != null ? { latencyEwmaMs: jiu_yan_chi } : {}) })
      const shang_yi_ge = qu_mu_ji_lu(yin_yuan, qu_mu)
      qu_mu_lie_biao = qu_mu_lie_biao.filter(xiang => xiang.api != yin_yuan || xiang.track != qu_mu)
      qu_mu_lie_biao.push({
        api: yin_yuan,
        track: qu_mu,
        source: xin_xi.source,
        id: xin_xi.id,
        successAt: dang_qian_shi_jian(),
        failures: shang_yi_ge?.failures.filter(shi_bai => shi_bai.source != xin_xi.source) ?? [],
      })
      zui_jin_xin_xi.set(ying_she_jian(yin_yuan, qu_mu), xin_xi)
      chi_jiu_hua()
    },
    flush: async() => bao_cun_zhong,
  }
}

export const playbackSources = createSourceReliability({ load: async() => getData(jian_2), save: async li_shi => saveData(jian_2, li_shi) })

const builtinOrders: Record<string, string[]> = {
  wy: ['stellarwave', 'molan', 'fish', 'sixinone', 'helloworld', 'dialen'],
  tx: ['sixinone', 'fish', 'molan', 'stellarwave', 'dialen', 'helloworld'],
  kw: ['helloworld', 'molan', 'dialen', 'sixinone', 'fish', 'stellarwave'],
  kg: ['fish', 'molan', 'sixinone', 'dialen', 'helloworld', 'stellarwave'],
  mg: ['molan', 'fish', 'sixinone', 'dialen', 'helloworld', 'stellarwave'],
}

export const getPreferredBuiltinApiOrder = (source: string) =>
  (builtinOrders[source] ?? []).map(name => `user_api_builtin_${name}`)

export const rankBuiltinApiIds = (source: string, ids: readonly string[]) => {
  const order = getPreferredBuiltinApiOrder(source)
  const score = (id: string) => {
    const rank = order.indexOf(id)
    return playbackSources.latencyMs(id, source) ?? (1500 + (rank < 0 ? order.length : rank))
  }
  return [...ids].sort((a, b) => score(a) - score(b))
}

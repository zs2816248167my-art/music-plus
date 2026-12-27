import type { ListeningEvent, ListeningReport, ListeningReportPeriod, Track, TrackListeningSummary } from '../shared/ipcTypes'

const qing_li_kong_bai = (yuan_shi_zhi: unknown): string => String(yuan_shi_zhi ?? '').trim()

const ti_qu_ge_qu_wen_ben = (
  ge_qu_xin_xi: Pick<Track, 'name' | 'singer' | 'albumName'> & { meta?: { albumName?: string } },
): string => [ge_qu_xin_xi.name, ge_qu_xin_xi.singer, ge_qu_xin_xi.albumName, ge_qu_xin_xi.meta?.albumName].map(qing_li_kong_bai).join(' ')

export function inferTrackLanguage(ge_qu_xin_xi: Pick<Track, 'name' | 'singer' | 'albumName'>): string {
  const ge_qu_wen_ben = ti_qu_ge_qu_wen_ben(ge_qu_xin_xi)
  if (!ge_qu_wen_ben) return ''
  if (/粤语|粵語|广东歌|廣東歌|cantopop/i.test(ge_qu_wen_ben)) return 'yue'
  if (/[\u3040-\u30ff]|日语|日語|j-?pop|动漫|動漫/i.test(ge_qu_wen_ben)) return 'ja'
  if (/[\uac00-\ud7af]|韩语|韓語|k-?pop/i.test(ge_qu_wen_ben)) return 'ko'
  if (/[\u4e00-\u9fff]|华语|華語|国语|國語|中文/i.test(ge_qu_wen_ben)) return 'zh'
  if (/[\u0400-\u04ff]/.test(ge_qu_wen_ben)) return 'ru'
  if (/[a-z]/i.test(ge_qu_wen_ben)) return 'en'
  return 'other'
}

const qu_feng_gui_ze_lie_biao: Array<[string, RegExp]> = [
  ['rock', /摇滚|摇滾|rock|metal|punk|alternative/i],
  ['hiphop', /说唱|說唱|嘻哈|rap|hip.?hop|trap/i],
  ['electronic', /电子|電子|electro|edm|house|techno|dance/i],
  ['folk', /民谣|民謠|folk|country|乡村|鄉村/i],
  ['classical', /古典|classical|symphony|交响|交響/i],
  ['jazz', /爵士|jazz|blues/i],
  ['rnb', /r&b|rnb|灵魂|靈魂|soul/i],
  ['ost', /原声|原聲|soundtrack|ost|影视|影視|动画|動畫|动漫|動漫/i],
  ['pop', /流行|pop|热门|熱門/i],
]

export function inferTrackStyles(ge_qu_xin_xi: Pick<Track, 'name' | 'singer' | 'albumName'>): string[] {
  const ge_qu_wen_ben = ti_qu_ge_qu_wen_ben(ge_qu_xin_xi)
  const ming_zhong_qu_feng = qu_feng_gui_ze_lie_biao
    .filter(([, pi_pei_gui_ze]) => pi_pei_gui_ze.test(ge_qu_wen_ben))
    .map(([qu_feng_biao_shi_2]) => qu_feng_biao_shi_2)
  return ming_zhong_qu_feng.length ? ming_zhong_qu_feng : ['pop']
}

const huo_qu_dang_ri_ling_dian = (shi_jian_chuo: number): number => {
  const ri_qi_dui_xiang = new Date(shi_jian_chuo)
  ri_qi_dui_xiang.setHours(0, 0, 0, 0)
  return ri_qi_dui_xiang.getTime()
}

const zeng_jia_tian_shu = (shi_jian_chuo: number, tian_shu_pian_yi: number): number => {
  const ri_qi_dui_xiang = new Date(shi_jian_chuo)
  ri_qi_dui_xiang.setDate(ri_qi_dui_xiang.getDate() + tian_shu_pian_yi)
  return ri_qi_dui_xiang.getTime()
}

const ji_suan_tong_ji_shi_jian_fan_wei = (
  tong_ji_zhou_qi: ListeningReportPeriod,
  dang_qian_shi_jian: number,
): { kai_shi_shi_jian: number; jie_shu_shi_jian: number } => {
  const dang_qian_ri_qi = new Date(dang_qian_shi_jian)
  if (tong_ji_zhou_qi === 'day') {
    const kai_shi_shi_jian = huo_qu_dang_ri_ling_dian(dang_qian_shi_jian)
    return { kai_shi_shi_jian, jie_shu_shi_jian: zeng_jia_tian_shu(kai_shi_shi_jian, 1) }
  }
  if (tong_ji_zhou_qi === 'week') {
    const jin_ri_ling_dian = huo_qu_dang_ri_ling_dian(dang_qian_shi_jian)
    const zhou_yi_pian_yi = (new Date(jin_ri_ling_dian).getDay() + 6) % 7
    const kai_shi_shi_jian = zeng_jia_tian_shu(jin_ri_ling_dian, -zhou_yi_pian_yi)
    return { kai_shi_shi_jian, jie_shu_shi_jian: zeng_jia_tian_shu(kai_shi_shi_jian, 7) }
  }
  if (tong_ji_zhou_qi === 'month') {
    return {
      kai_shi_shi_jian: new Date(dang_qian_ri_qi.getFullYear(), dang_qian_ri_qi.getMonth(), 1).getTime(),
      jie_shu_shi_jian: new Date(dang_qian_ri_qi.getFullYear(), dang_qian_ri_qi.getMonth() + 1, 1).getTime(),
    }
  }
  return {
    kai_shi_shi_jian: new Date(dang_qian_ri_qi.getFullYear(), 0, 1).getTime(),
    jie_shu_shi_jian: new Date(dang_qian_ri_qi.getFullYear() + 1, 0, 1).getTime(),
  }
}

const sheng_cheng_ri_qi_jian = (shi_jian_chuo: number): string => {
  const ri_qi_dui_xiang = new Date(shi_jian_chuo)
  const bu_qi_liang_wei = (shu_zhi: number): string => String(shu_zhi).padStart(2, '0')
  return `${ri_qi_dui_xiang.getFullYear()}-${bu_qi_liang_wei(ri_qi_dui_xiang.getMonth() + 1)}-${bu_qi_liang_wei(ri_qi_dui_xiang.getDate())}`
}

const chai_fen_ge_shou_ming_cheng = (ge_shou_zi_fu_chuan: string): string[] =>
  ge_shou_zi_fu_chuan
    .split(/[、&;；/,，|]/g)
    .map(ge_shou_ming => ge_shou_ming.trim())
    .filter(Boolean)

const qian_kao_bei_ting_ge_shi_jian = (ting_ge_shi_jian: ListeningEvent): ListeningEvent => ({ ...ting_ge_shi_jian })

const huo_qu_you_xiao_ting_ge_miao_shu = (ting_ge_shi_jian: ListeningEvent): number =>
  Math.max(0, Number.isFinite(ting_ge_shi_jian.durationSec) ? ting_ge_shi_jian.durationSec : 0)

export function computeTrackSummary(shi_jian_lie_biao: ListeningEvent[], ge_qu_biao_shi: string): TrackListeningSummary {
  const pi_pei_shi_jian_lie_biao = shi_jian_lie_biao.filter(ting_ge_shi_jian => ting_ge_shi_jian.trackId === ge_qu_biao_shi)
  return {
    firstPlayedAt: pi_pei_shi_jian_lie_biao.length
      ? Math.min(...pi_pei_shi_jian_lie_biao.map(ting_ge_shi_jian => ting_ge_shi_jian.playedAt).filter(Number.isFinite))
      : null,
    playCount: pi_pei_shi_jian_lie_biao.length,
    listenedSeconds: pi_pei_shi_jian_lie_biao.reduce(
      (lei_ji_miao_shu, ting_ge_shi_jian) => lei_ji_miao_shu + huo_qu_you_xiao_ting_ge_miao_shu(ting_ge_shi_jian),
      0,
    ),
  }
}

export function computeListeningReport(
  shi_jian_lie_biao: ListeningEvent[],
  tong_ji_zhou_qi: ListeningReportPeriod,
  dang_qian_shi_jian = Date.now(),
): ListeningReport {
  const { kai_shi_shi_jian, jie_shu_shi_jian } = ji_suan_tong_ji_shi_jian_fan_wei(tong_ji_zhou_qi, dang_qian_shi_jian)
  const fan_wei_nei_shi_jian = shi_jian_lie_biao.filter(
    ting_ge_shi_jian =>
      Number.isFinite(ting_ge_shi_jian.playedAt) &&
      ting_ge_shi_jian.playedAt >= kai_shi_shi_jian &&
      ting_ge_shi_jian.playedAt < jie_shu_shi_jian,
  )
  const ge_qu_tong_ji_ying_she = new Map<string, { track: ListeningEvent; playCount: number; listenedSeconds: number }>()
  const ge_shou_tong_ji_ying_she = new Map<string, { playCount: number; listenedSeconds: number }>()
  const yu_zhong_ji_shu_ying_she = new Map<string, number>()
  const qu_feng_ji_shu_ying_she = new Map<string, number>()
  const xiao_shi_fen_bu = Array.from({ length: 24 }, () => 0)
  const mei_ri_tong_ji_ying_she = new Map<
    string,
    { bo_fang_ci_shu: number; shou_ting_miao_shu: number; ge_qu_ji_shu: Map<string, number> }
  >()

  for (const ting_ge_shi_jian of fan_wei_nei_shi_jian) {
    const ben_ci_miao_shu = huo_qu_you_xiao_ting_ge_miao_shu(ting_ge_shi_jian)
    const ge_qu_lei_ji = ge_qu_tong_ji_ying_she.get(ting_ge_shi_jian.trackId) ?? {
      track: qian_kao_bei_ting_ge_shi_jian(ting_ge_shi_jian),
      playCount: 0,
      listenedSeconds: 0,
    }
    ge_qu_lei_ji.playCount += 1
    ge_qu_lei_ji.listenedSeconds += ben_ci_miao_shu
    ge_qu_tong_ji_ying_she.set(ting_ge_shi_jian.trackId, ge_qu_lei_ji)

    const bo_fang_xiao_shi = new Date(ting_ge_shi_jian.playedAt).getHours()
    xiao_shi_fen_bu[bo_fang_xiao_shi] += 1

    for (const ge_shou_ming of chai_fen_ge_shou_ming_cheng(ting_ge_shi_jian.singer)) {
      const ge_shou_lei_ji = ge_shou_tong_ji_ying_she.get(ge_shou_ming) ?? { playCount: 0, listenedSeconds: 0 }
      ge_shou_lei_ji.playCount += 1
      ge_shou_lei_ji.listenedSeconds += ben_ci_miao_shu
      ge_shou_tong_ji_ying_she.set(ge_shou_ming, ge_shou_lei_ji)
    }

    const ge_qu_jian_yao = {
      name: ting_ge_shi_jian.name,
      singer: ting_ge_shi_jian.singer,
      albumName: ting_ge_shi_jian.albumName,
    }
    const tui_duan_yu_zhong = inferTrackLanguage(ge_qu_jian_yao)
    yu_zhong_ji_shu_ying_she.set(tui_duan_yu_zhong, (yu_zhong_ji_shu_ying_she.get(tui_duan_yu_zhong) ?? 0) + 1)
    for (const qu_feng_biao_shi of inferTrackStyles(ge_qu_jian_yao)) {
      qu_feng_ji_shu_ying_she.set(qu_feng_biao_shi, (qu_feng_ji_shu_ying_she.get(qu_feng_biao_shi) ?? 0) + 1)
    }

    const ri_qi_jian = sheng_cheng_ri_qi_jian(ting_ge_shi_jian.playedAt)
    const dang_ri_hang = mei_ri_tong_ji_ying_she.get(ri_qi_jian) ?? {
      bo_fang_ci_shu: 0,
      shou_ting_miao_shu: 0,
      ge_qu_ji_shu: new Map<string, number>(),
    }
    dang_ri_hang.bo_fang_ci_shu += 1
    dang_ri_hang.shou_ting_miao_shu += ben_ci_miao_shu
    dang_ri_hang.ge_qu_ji_shu.set(
      ting_ge_shi_jian.trackId,
      (dang_ri_hang.ge_qu_ji_shu.get(ting_ge_shi_jian.trackId) ?? 0) + 1,
    )
    mei_ri_tong_ji_ying_she.set(ri_qi_jian, dang_ri_hang)
  }

  const bang_shou_ge_qu =
    [...ge_qu_tong_ji_ying_she.values()].sort(
      (qian_xiang, hou_xiang) =>
        hou_xiang.playCount - qian_xiang.playCount || hou_xiang.listenedSeconds - qian_xiang.listenedSeconds,
    )[0] ?? null
  const bang_shou_ge_shou_tiao_mu = [...ge_shou_tong_ji_ying_she.entries()].sort(
    (qian_xiang, hou_xiang) =>
      hou_xiang[1].playCount - qian_xiang[1].playCount || hou_xiang[1].listenedSeconds - qian_xiang[1].listenedSeconds,
  )[0]
  const bang_shou_yu_zhong_tiao_mu = [...yu_zhong_ji_shu_ying_she.entries()]
    .filter(([yu_zhong_biao_shi]) => yu_zhong_biao_shi)
    .sort((qian_xiang, hou_xiang) => hou_xiang[1] - qian_xiang[1])[0]
  const bang_shou_qu_feng_tiao_mu = [...qu_feng_ji_shu_ying_she.entries()].sort(
    (qian_xiang, hou_xiang) => hou_xiang[1] - qian_xiang[1],
  )[0]

  const qu_shi_lie_biao: ListeningReport['trend'] = []
  for (
    let ri_qi_you_biao = huo_qu_dang_ri_ling_dian(kai_shi_shi_jian);
    ri_qi_you_biao < jie_shu_shi_jian;
    ri_qi_you_biao = zeng_jia_tian_shu(ri_qi_you_biao, 1)
  ) {
    const ri_qi_jian = sheng_cheng_ri_qi_jian(ri_qi_you_biao)
    const dang_ri_hang = mei_ri_tong_ji_ying_she.get(ri_qi_jian)
    const dang_ri_zui_bian_liang_ai_biao_shi = dang_ri_hang
      ? [...dang_ri_hang.ge_qu_ji_shu.entries()].sort((qian_xiang, hou_xiang) => hou_xiang[1] - qian_xiang[1])[0]?.[0]
      : undefined
    const dang_ri_zui_ai_ge_ming = dang_ri_zui_bian_liang_ai_biao_shi
      ? fan_wei_nei_shi_jian.find(
          ting_ge_shi_jian =>
            ting_ge_shi_jian.trackId === dang_ri_zui_bian_liang_ai_biao_shi && sheng_cheng_ri_qi_jian(ting_ge_shi_jian.playedAt) === ri_qi_jian,
        )?.name ?? ''
      : ''
    qu_shi_lie_biao.push({
      date: ri_qi_jian,
      playCount: dang_ri_hang?.bo_fang_ci_shu ?? 0,
      listenedSeconds: dang_ri_hang?.shou_ting_miao_shu ?? 0,
      favoriteSong: dang_ri_zui_ai_ge_ming,
    })
  }

  return {
    period: tong_ji_zhou_qi,
    startAt: kai_shi_shi_jian,
    endAt: jie_shu_shi_jian,
    hasEvents: fan_wei_nei_shi_jian.length > 0,
    listenedSeconds: fan_wei_nei_shi_jian.reduce(
      (lei_ji_miao_shu, ting_ge_shi_jian) => lei_ji_miao_shu + huo_qu_you_xiao_ting_ge_miao_shu(ting_ge_shi_jian),
      0,
    ),
    playCount: fan_wei_nei_shi_jian.length,
    uniqueSongCount: new Set(fan_wei_nei_shi_jian.map(ting_ge_shi_jian => ting_ge_shi_jian.trackId)).size,
    topArtist: bang_shou_ge_shou_tiao_mu
      ? {
          name: bang_shou_ge_shou_tiao_mu[0],
          playCount: bang_shou_ge_shou_tiao_mu[1].playCount,
          listenedSeconds: bang_shou_ge_shou_tiao_mu[1].listenedSeconds,
        }
      : null,
    topSong: bang_shou_ge_qu,
    topLanguage: bang_shou_yu_zhong_tiao_mu ? { id: bang_shou_yu_zhong_tiao_mu[0], count: bang_shou_yu_zhong_tiao_mu[1] } : null,
    topStyle: bang_shou_qu_feng_tiao_mu ? { id: bang_shou_qu_feng_tiao_mu[0], count: bang_shou_qu_feng_tiao_mu[1] } : null,
    hourDistribution: xiao_shi_fen_bu,
    trend: qu_shi_lie_biao,
  }
}

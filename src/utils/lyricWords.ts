export interface LyricWordTiming {
  start: number
  end: number
  startTime: number
  endTime: number
}

/** LX's providers already normalize QRC/KRC/YRC to <relativeMs,durationMs>. */
export const matchLyricWords = (hang_lie_biao: ReadonlyArray<{ time: number, text: string }>, ge_ci = ''): LyricWordTiming[][] => {
  const bian_liang_timed = new Map<number, { text: string, words: LyricWordTiming[] }>()
  const pian_yi = Number(/\[offset:\s*(-?\d+)\]/i.exec(ge_ci)?.[1] ?? 0)
  for (const yuan_shi of ge_ci.split(/\r?\n/)) {
    const shi_jian_chuo = /^\[(\d+):(\d+(?:\.\d+)?)\]/.exec(yuan_shi.trim())
    if (!shi_jian_chuo) continue
    const shi_jian = Math.round((Number(shi_jian_chuo[1]) * 60 + Number(shi_jian_chuo[2])) * 1000)
    const zheng_wen = yuan_shi.trim().slice(shi_jian_chuo[0].length)
    const ling_pai_zu = [...zheng_wen.matchAll(/<(\d+),(\d+)>/g)]
    if (!ling_pai_zu.length) continue
    let wen_ben = zheng_wen.slice(0, ling_pai_zu[0].index)
    const ci_lie_biao: LyricWordTiming[] = []
    for (let suo_yin_2 = 0; suo_yin_2 < ling_pai_zu.length; suo_yin_2++) {
      const ling_pai = ling_pai_zu[suo_yin_2]
      const ci_4 = zheng_wen.slice(ling_pai.index + ling_pai[0].length, ling_pai_zu[suo_yin_2 + 1]?.index ?? zheng_wen.length)
      const qi_shi = wen_ben.length
      wen_ben += ci_4
      const qi_shi_jian = shi_jian + Number(ling_pai[1]) - pian_yi
      const jie_shu_shi_jian = qi_shi_jian + Number(ling_pai[2])
      if (ci_4 && Number.isFinite(jie_shu_shi_jian) && jie_shu_shi_jian > qi_shi_jian) ci_lie_biao.push({ start: qi_shi, end: wen_ben.length, startTime: qi_shi_jian, endTime: jie_shu_shi_jian })
    }
    // lrc-file-parser trims each displayed sentence. Keep UTF-16 offsets, as
    // Compose TextLayoutResult uses the same indexing (including emoji).
    const bian_liang_leading = wen_ben.length - wen_ben.trimStart().length
    const bian_liang_trimmed = wen_ben.trim()
    const bian_liang_adjusted = ci_lie_biao.map(ci_3 => ({ ...ci_3, start: Math.max(0, ci_3.start - bian_liang_leading), end: Math.min(bian_liang_trimmed.length, ci_3.end - bian_liang_leading) }))
      .filter(ci_2 => ci_2.end > ci_2.start)
    if (bian_liang_adjusted.some((ci, suo_yin) => suo_yin > 0 && ci.startTime < bian_liang_adjusted[suo_yin - 1].endTime)) continue
    bian_liang_timed.set(shi_jian, { text: bian_liang_trimmed, words: bian_liang_adjusted })
  }
  return hang_lie_biao.map(hang => {
    const pi_pei = bian_liang_timed.get(Math.round(hang.time))
    // Never attach another version's timing to text that merely looks similar.
    return pi_pei?.text === hang.text ? pi_pei.words : []
  })
}

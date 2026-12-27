interface MatchingMusic {
  name?: unknown
  singer?: unknown
  interval?: unknown
  albumName?: unknown
  meta?: { albumName?: unknown }
}

const wen_ben = (shu_zhi_4: unknown) => {
  if (typeof shu_zhi_4 != 'string') return ''
  // Older Android JS engines may omit Unicode normalization. Full-width ASCII
  // still needs to match, especially the brackets around version qualifiers.
  const bian_liang_normalized = typeof shu_zhi_4.normalize == 'function' ? shu_zhi_4.normalize('NFKC')
    : shu_zhi_4.replace(/[\uFF01-\uFF5E]/g, bian_liang_char => String.fromCharCode(bian_liang_char.charCodeAt(0) - 0xFEE0)).replace(/\u3000/g, ' ')
  return bian_liang_normalized.toLowerCase().trim()
}
const bian_liang_compact = (shu_zhi_3: string) => shu_zhi_3.replace(/[\s'’"“”,，、.。!！?？:：;；_\-/&|()[\]{}<>《》【】]/g, '')
const biao_zhi_zu = [
  ['live', /\blive\b|现场|現場|演唱[会會]|音乐[会會]|音樂[会會]|巡演|演奏会|演奏會/i],
  ['cover', /\bcover(?:ed)?\b|翻唱|翻弹|翻彈/i],
  ['remix', /remix|混音|慢摇|慢搖|串烧|串燒|蹦迪|舞曲|\bdj\b|dj版/i],
  ['instrumental', /instrumental|karaoke|伴奏|纯音乐|純音樂|无人声|無人聲/i],
  ['acoustic', /acoustic|不插电|不插電|unplugged/i],
  ['slowed', /slowed|slow(?:ed)?\s*(?:version|ver\.?|版)|降速|慢速/i],
  ['sped', /sped\s*up|speed\s*up|nightcore|加速/i],
  ['demo', /\bdemo\b|小样|小樣/i],
  ['rerecorded', /taylor'?s\s+version|重录|重錄|re-record/i],
  ['radio', /radio\s*edit|电台版|電台版/i],
  ['extended', /extended|加长版|加長版/i],
] as const
const bian_liang_generic_ban_ben = /\b(?:live|version|ver|original|studio|album|single|remix|mix|cover|covered|by|dj)\b|现场|現場|翻唱|混音|原唱|原版|原声|原聲|录音室|錄音室|完整版|正式版|版/gi
const bian_liang_neutral_ban_ben = /^(?:(?:original|studio|album|single|full)\s*(?:version|ver\.?)?|原唱版?|原版|原声版?|原聲版?|录音室版?|錄音室版?|完整版|正式版|hq|sq|无损|無損)$/i

const bian_liang_identity = (yin_yue_2: MatchingMusic) => {
  const biao_ti = wen_ben(yin_yue_2.name)
  const zhuan_ji = wen_ben(yin_yue_2.meta?.albumName ?? yin_yue_2.albumName)
  const bian_liang_qualifiers: string[] = []
  const ji_chu = biao_ti.replace(/[([【]([^)[\]】]*)[)\]】]/g, (bian_liang_whole, nei_rong: string) => {
    if (bian_liang_neutral_ban_ben.test(nei_rong.trim()) || biao_zhi_zu.some(([, mo_shi_3]) => mo_shi_3.test(nei_rong))) {
      bian_liang_qualifiers.push(nei_rong)
      return ''
    }
    // A feature credit is not a new recording version; the artist set still
    // has to match exactly. Unknown qualifiers (Part 1, language, etc.) remain.
    return /^(?:feat\.?|ft\.?|featuring)\s/i.test(nei_rong) ? '' : bian_liang_whole
  }).replace(/\s*[-–—]\s*(live\b.*|.*remix.*|.*混音.*|.*现场.*|.*現場.*)$/i, (_, ban_ben: string) => {
    bian_liang_qualifiers.push(ban_ben)
    return ''
  })
  const ban_ben_wen_ben = bian_liang_qualifiers.join(' ')
  const bian_liang_direct_bian_liang_markers = biao_ti.match(/现场|現場|演唱[会會]|巡演|翻唱|混音|慢摇|慢搖|串烧|串燒|dj版|伴奏|纯音乐|純音樂|不插电|不插電|降速|慢速|加速|重录|重錄|电台版|電台版|加长版|加長版/g)?.join(' ') ?? ''
  const biao_ti_biao_zhi_zu = biao_zhi_zu.filter(([, mo_shi_2]) => mo_shi_2.test(ban_ben_wen_ben + ' ' + bian_liang_direct_bian_liang_markers)).map(([ming_cheng_2]) => ming_cheng_2)
  // Album titles are useful evidence for a concert/cover/remix collection.
  // Do not interpret an artist named "DJ Snake" as a DJ recording version.
  const zhuan_ji_ban_ben = /^(?:live|remix|covers?)$|\blive\s+(?:at|from|in)\b|concert|演唱[会會]|音乐[会會]|音樂[会會]|现场|現場|翻唱|混音|dj版|remix/i.test(zhuan_ji) ? zhuan_ji : ''
  const zhuan_ji_biao_zhi_zu = biao_zhi_zu.filter(([, mo_shi]) => mo_shi.test(zhuan_ji_ban_ben)).map(([ming_cheng]) => ming_cheng)
  const lei_xing_zu = [...new Set([...biao_ti_biao_zhi_zu, ...zhuan_ji_biao_zhi_zu])].sort().join(',')
  const xiang_qing = bian_liang_qualifiers.map(shu_zhi_2 => bian_liang_compact(shu_zhi_2.replace(bian_liang_generic_ban_ben, ''))).filter(Boolean).sort().join('|')
  const ge_shou = wen_ben(yin_yue_2.singer).replace(/[(（][^()（）]*(?:原唱|original\s+artist)[^()（）]*[)）]/gi, '')
  const ge_shou_lie_biao = [...new Set(ge_shou.split(/、|,|，|;|；|\||&|\s+\/\s+|\s+(?:feat\.?|ft\.?|featuring|with)\s+/i)
    .map(bian_liang_compact).filter(Boolean))].sort().join('|')
  return { title: bian_liang_compact(ji_chu), artists: ge_shou_lie_biao, types: lei_xing_zu, detail: xiang_qing, album: bian_liang_compact(zhuan_ji) }
}

// Search uses the same recording markers as playback matching, without changing
// the strict rules used when automatically substituting a playable track.
export const getMusicIdentity = bian_liang_identity
export const musicVersionPatterns = biao_zhi_zu

const shi_chang = (shu_zhi: unknown): number | null => {
  if (typeof shu_zhi != 'string' || !/^\d+(?::\d{1,2}){1,2}(?:\.\d+)?$/.test(shu_zhi.trim())) return null
  const pian_duan_zu = shu_zhi.trim().split(':').map(Number)
  if (pian_duan_zu.slice(1).some(pian_duan_2 => pian_duan_2 >= 60)) return null
  const jie_guo = pian_duan_zu.reduce((zong_shu, pian_duan) => zong_shu * 60 + pian_duan, 0)
  return jie_guo > 0 && Number.isFinite(jie_guo) ? jie_guo : null
}

/** Metadata evidence only: reject uncertain automatic substitutions. */
export const musicVersionScore = (bian_liang_reference_2: MatchingMusic, hou_xuan: MatchingMusic): number | null => {
  const bian_liang_expected = bian_liang_identity(bian_liang_reference_2)
  const bian_liang_actual = bian_liang_identity(hou_xuan)
  if (!bian_liang_expected.title || !bian_liang_expected.artists || bian_liang_expected.title != bian_liang_actual.title || bian_liang_expected.artists != bian_liang_actual.artists || bian_liang_expected.types != bian_liang_actual.types) return null
  // A named concert or remixer cannot be replaced by a different/unspecified
  // one merely because both titles contain Live or Remix.
  if (bian_liang_expected.detail != bian_liang_actual.detail) return null
  const lai_zi = shi_chang(bian_liang_reference_2.interval)
  const mu_biao = shi_chang(hou_xuan.interval)
  if (lai_zi != null && mu_biao != null && Math.abs(lai_zi - mu_biao) > 5) return null
  return 100 + (bian_liang_expected.album && bian_liang_expected.album == bian_liang_actual.album ? 20 : 0) +
    (lai_zi != null && mu_biao != null ? 10 - Math.abs(lai_zi - mu_biao) : 0)
}

export const rankMusicVersions = <T extends MatchingMusic>(bian_liang_reference: MatchingMusic, hou_xuan_zu: readonly T[]): T[] =>
  hou_xuan_zu.map((yin_yue, suo_yin) => ({ music: yin_yue, index: suo_yin, score: musicVersionScore(bian_liang_reference, yin_yue) }))
    .filter((tiao_mu_2): tiao_mu_2 is { music: T, index: number, score: number } => tiao_mu_2.score != null)
    .sort((jia, yi) => yi.score - jia.score || jia.index - yi.index).map(tiao_mu => tiao_mu.music)

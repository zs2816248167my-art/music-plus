import { tranditionalize } from '@/utils/simplify-chinese-main'
import { getMusicIdentity, musicVersionPatterns } from '@/utils/musicVersionMatch'

interface Song { id: string, source: string, name: string, singer: string, meta?: { albumName?: string } }
export interface RankedSong { music: Song, sourceRank?: number }
interface ArtistMatch { artist: { name: string }, aliases?: string[] }
export const normalizeSearchText = (zhi: string) => tranditionalize(typeof zhi.normalize == 'function' ? zhi.normalize('NFKC') : zhi).toLowerCase().replace(/[\s\p{P}\p{S}]/gu, '')
const yan_chang_zhe = (ge_qu: Song) => ge_qu.singer.split(/、|,|，|;|；|\||\s+\/\s+|\s+(?:feat\.?|ft\.?|featuring|with)\s+/i).map(normalizeSearchText).filter(Boolean)
const shi_fou_you_ge_shou = (ge_qu: Song, ming_cheng_lie_biao: string[]) => ming_cheng_lie_biao.includes(normalizeSearchText(ge_qu.singer)) || yan_chang_zhe(ge_qu).some(ming_cheng => ming_cheng_lie_biao.includes(ming_cheng))

/** Metadata evidence, not a guarantee that an unlabelled recording is a studio master. */
export const recordingQuality = (ge_qu: Song, ge_shou_ming_cheng: string) => {
  if (!shi_fou_you_ge_shou(ge_qu, [normalizeSearchText(ge_shou_ming_cheng)])) return 0
  const lei_xing_lie_biao = getMusicIdentity(ge_qu).types
  if (lei_xing_lie_biao) return 0
  return normalizeSearchText(ge_qu.singer) == normalizeSearchText(ge_shou_ming_cheng) ? 1 : 0.65
}

/** Relevance first, recording intent second, source-local retrieval rank last.
 * Retain separate platform IDs/versions so every result remains playable/selectable.
 */
export const rankSearchSongs = <T extends RankedSong>(lie_biao: T[], guan_jian_ci: string, ge_shou_lie_biao: ArtistMatch[] = []): T[] => {
  const wan_zheng_cha_xun = normalizeSearchText(guan_jian_ci)
  const zi_mian_liang = ge_shou_lie_biao.some(xiang => [xiang.artist.name, ...xiang.aliases ?? []].some(ming_cheng => normalizeSearchText(ming_cheng) == wan_zheng_cha_xun)) || lie_biao.some(({ music: ge_qu }) => normalizeSearchText(ge_qu.singer) == wan_zheng_cha_xun || (normalizeSearchText(ge_qu.name) == wan_zheng_cha_xun && !getMusicIdentity(ge_qu).types))
  const yi_qing_qiu = zi_mian_liang ? [] : musicVersionPatterns.filter(([, mo_shi]) => mo_shi.test(guan_jian_ci)).map(([lei_xing]) => lei_xing)
  let he_xin = guan_jian_ci
  for (const [lei_xing, mo_shi] of musicVersionPatterns) if (yi_qing_qiu.includes(lei_xing)) he_xin = he_xin.replace(mo_shi, ' ')
  // Collaboration is a preference only for a bare artist query.
  const xi_wang_he_zuo = /合唱|合作|对唱|對唱|duet|feat\.?|featuring/i.test(he_xin)
  if (xi_wang_he_zuo) he_xin = he_xin.replace(/合唱|合作|对唱|對唱|duet|feat\.?|featuring/gi, ' ')
  const cha_xun = normalizeSearchText(he_xin)
  const ming_cheng_lie_biao = ge_shou_lie_biao.filter(xiang => [xiang.artist.name, ...xiang.aliases ?? []].some(ming_cheng => normalizeSearchText(ming_cheng) == cha_xun)).map(xiang => normalizeSearchText(xiang.artist.name))
  if (!ming_cheng_lie_biao.length) ming_cheng_lie_biao.push(cha_xun)
  const ge_shou_cha_xun = !!cha_xun && (ge_shou_lie_biao.some(xiang => [xiang.artist.name, ...xiang.aliases ?? []].some(ming_cheng => normalizeSearchText(ming_cheng) == cha_xun)) || lie_biao.some(xiang => shi_fou_you_ge_shou(xiang.music, ming_cheng_lie_biao)))
  const fen_ci_lie_biao = he_xin.trim().split(/\s+/).map(normalizeSearchText).filter(Boolean)
  const pai_ming_biao = new Map<string, number>()
  const tiao_mu_lie_biao = lie_biao.map(xiang => {
    const { music: ge_qu } = xiang
    const pai_xu = pai_ming_biao.get(ge_qu.source) ?? 0
    pai_ming_biao.set(ge_qu.source, pai_xu + 1)
    const biao_ti = normalizeSearchText(ge_qu.name)
    const ge_shou = normalizeSearchText(ge_qu.singer)
    const shen_fen = getMusicIdentity(ge_qu)
    const ji_chu = normalizeSearchText(shen_fen.title)
    const wan_zheng = biao_ti + ge_shou
    let xiang_guan_du = 0
    if (cha_xun) {
      if (ge_shou_cha_xun) xiang_guan_du = shi_fou_you_ge_shou(ge_qu, ming_cheng_lie_biao) ? 6 : ge_shou.includes(cha_xun) ? 2 : biao_ti.includes(cha_xun) ? 1 : 0
      else if (wan_zheng == cha_xun || ge_shou + biao_ti == cha_xun) xiang_guan_du = 8
      else if (biao_ti == cha_xun || ji_chu == cha_xun) xiang_guan_du = 7
      else if (fen_ci_lie_biao.length > 1 && fen_ci_lie_biao.every(fen_ci => wan_zheng.includes(fen_ci))) xiang_guan_du = 6
      else if (biao_ti.startsWith(cha_xun)) xiang_guan_du = 4
      else if (biao_ti.includes(cha_xun)) xiang_guan_du = 3
      else if (wan_zheng.includes(cha_xun)) xiang_guan_du = 2
    }
    const lei_xing_lie_biao = shen_fen.types ? shen_fen.types.split(',') : []
    const ban_ben = yi_qing_qiu.length
      ? yi_qing_qiu.filter(lei_xing => lei_xing_lie_biao.includes(lei_xing)).length * 4 - lei_xing_lie_biao.filter(lei_xing => !yi_qing_qiu.includes(lei_xing as typeof yi_qing_qiu[number])).length
      : -lei_xing_lie_biao.reduce((zong_he, lei_xing) => zong_he + (lei_xing == 'cover' || lei_xing == 'remix' ? 3 : lei_xing == 'live' ? 2 : 1), 0)
    const he_zuo = ge_shou_cha_xun ? Number(xi_wang_he_zuo ? yan_chang_zhe(ge_qu).length > 1 : ming_cheng_lie_biao.includes(ge_shou)) : 0
    // Rank is not heat. A small reciprocal contribution preserves provider order
    // without letting one response's arrival time dominate equal matches.
    return { item: xiang, relevance: xiang_guan_du, version: ban_ben, collaboration: he_zuo, retrieval: 1 / (60 + (xiang.sourceRank ?? pai_xu) + 1) }
  })
  return tiao_mu_lie_biao.sort((qian_xiang, hou_xiang) => hou_xiang.relevance - qian_xiang.relevance || hou_xiang.version - qian_xiang.version || hou_xiang.collaboration - qian_xiang.collaboration || hou_xiang.retrieval - qian_xiang.retrieval || qian_xiang.item.music.source.localeCompare(hou_xiang.item.music.source) || qian_xiang.item.music.id.localeCompare(hou_xiang.item.music.id)).map(tiao_mu => tiao_mu.item)
}

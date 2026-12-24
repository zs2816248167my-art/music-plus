import { getData, removeData, saveData } from '@/plugins/storage'
import { normalizeSearchText, recordingQuality } from '@/core/search/ranking'
import { getMusicIdentity } from '@/utils/musicVersionMatch'
import { getArtistProfile, searchArtist, type Artist, type ArtistProfile, type ArtistSource } from './artist'

export interface ArtistSourceOption { artist: Artist, profile?: ArtistProfile }
export interface ArtistSources { options: ArtistSourceOption[], recommended: ArtistSource, preferred?: ArtistSource }
const pian_hao_jian = (ge_shou: Artist) => `musicplus_artist_source_${ge_shou.source}_${ge_shou.id}`

const mu_lu_ping_fen = (xuan_xiang: ArtistSourceOption) => {
  const hua_xiang = xuan_xiang.profile
  if (!hua_xiang) return -1
  const lie_biao = [...new Map(hua_xiang.songs.list.map(ge_qu => {
    const shen_fen = getMusicIdentity(ge_qu)
    return [`${shen_fen.title}|${shen_fen.artists}|${shen_fen.types}|${shen_fen.detail}`, ge_qu] as const
  })).values()]
  if (!lie_biao.length) return 0
  const yin_zhi = lie_biao.reduce((zong_he, ge_qu, suo_yin) => zong_he + recordingQuality(ge_qu, xuan_xiang.artist.name) / (1 + suo_yin / 10), 0)
  const quan_zhong = lie_biao.reduce((zong_he, _, suo_yin) => zong_he + 1 / (1 + suo_yin / 10), 0)
  // Compare actual sampled recordings first. Catalog counts alone include live,
  // compilations and duplicates and cannot establish recording availability.
  return 1 + yin_zhi / quan_zhong * 8 + Math.log1p(yin_zhi)
}
export const recommendArtistSource = (xuan_xiang: ArtistSourceOption[], hou_bei: ArtistSource): ArtistSource => [...xuan_xiang]
  .sort((qian_xiang, hou_xiang) => mu_lu_ping_fen(hou_xiang) - mu_lu_ping_fen(qian_xiang) || Number(hou_xiang.artist.source == hou_bei) - Number(qian_xiang.artist.source == hou_bei))[0]?.artist.source ?? hou_bei

export const loadArtistSources = async(ge_shou: Artist): Promise<ArtistSources> => {
  const qi_ta_lai_yuan = ge_shou.source == 'wy' ? 'tx' : 'wy'
  const [qi_ta_xuan_xiang, zhong_zi_hua_xiang, pian_hao] = await Promise.all([
    searchArtist(ge_shou.name, qi_ta_lai_yuan).catch(() => null).then(async pi_pei => {
      // Substring matches (fan accounts, tribute artists) are never treated as
      // the same person. IDs always come from the target service.
      if (!pi_pei || ![pi_pei.artist.name, ...pi_pei.aliases].some(zhi => normalizeSearchText(zhi) == normalizeSearchText(ge_shou.name))) return undefined
      return { artist: pi_pei.artist, profile: await getArtistProfile(pi_pei.artist).catch(() => undefined) }
    }),
    getArtistProfile(ge_shou).catch(() => undefined),
    getData<ArtistSource>(pian_hao_jian(ge_shou)).catch(() => null),
  ])
  const xuan_xiang: ArtistSourceOption[] = [{ artist: ge_shou, profile: zhong_zi_hua_xiang }, ...qi_ta_xuan_xiang ? [qi_ta_xuan_xiang] : []]
  const yi_ji_zhu = pian_hao ?? (qi_ta_xuan_xiang ? await getData<ArtistSource>(pian_hao_jian(qi_ta_xuan_xiang.artist)).catch(() => null) : null)
  return { options: xuan_xiang, recommended: recommendArtistSource(xuan_xiang, ge_shou.source), preferred: xuan_xiang.some(xuan_xiang => xuan_xiang.artist.source == yi_ji_zhu && xuan_xiang.profile) ? yi_ji_zhu ?? undefined : undefined }
}

export const saveArtistSource = async(xuan_xiang: ArtistSourceOption[], lai_yuan?: ArtistSource) => {
  await Promise.all(xuan_xiang.map(async({ artist: ge_shou }) => lai_yuan ? saveData(pian_hao_jian(ge_shou), lai_yuan) : removeData(pian_hao_jian(ge_shou))))
}

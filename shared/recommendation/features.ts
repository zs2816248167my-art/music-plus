import type { CanonicalPlaylist, CanonicalTrack, RecommendationMode, TimeBucket, TrackFeatureSet, VersionFlag } from './types'

// 歌手分隔符与语种、风格、情绪、版本识别正则表
const ge_shou_fen_ge_fu = /、|&|;|；|\/|,|，|\||feat\.?|ft\.?/gi
const yu_zhong_gui_ze_lie_biao: Array<[string, RegExp]> = [
  ['yue', /粤语|广东歌|cantopop|港乐/i],
  ['ja', /日语|日本語|j[ -]?pop|动漫歌曲|anime/i],
  ['ko', /韩语|한국어|k[ -]?pop/i],
  ['ru', /俄语|русский/i],
  ['en', /欧美|英文|英语|western|english|pop music/i],
  ['zh', /国语|华语|中文|普通话|mandopop/i],
]
const feng_ge_gui_ze_lie_biao: Array<[string, RegExp]> = [
  ['rnb', /r\s*&\s*b|rnb|soul|rhythm\s+and\s+blues|节奏布鲁斯|灵魂乐/i],
  ['rap', /hip[ -]?hop|rap|说唱|嘻哈/i],
  ['rock', /rock|摇滚|后摇|朋克|英伦/i],
  ['electronic', /electronic|edm|techno|house|电子|电音|舞曲|future bass/i],
  ['folk', /folk|民谣|民歌|木吉他/i],
  ['jazz', /jazz|爵士|蓝调|blues|bossa/i],
  ['classical', /classical|古典|交响|协奏曲/i],
  ['anime', /anime|acg|动漫|动画原声|二次元/i],
  ['instrumental', /instrumental|纯音乐|轻音乐|器乐|钢琴曲|无歌词|伴奏/i],
  ['ost', /ost|原声|影视|电影|电视剧|soundtrack/i],
  ['guofeng', /国风|古风|汉乐府|戏腔|古筝|琵琶/i],
  ['metal', /metal|金属乐|重金属/i],
  ['country', /country|乡村音乐/i],
  ['pop', /pop|流行乐|流行歌曲|流行/i],
]
const qing_xu_gui_ze_lie_biao: Array<[string, RegExp]> = [
  ['chill', /chill|lofi|轻松|慵懒|治愈|舒缓|安静|下午茶|清晨/i],
  ['sad', /sad|伤感|悲伤|难过|失恋|泪|感动|孤独|思念/i],
  ['energetic', /热血|燃|energy|运动|派对|dance|舞曲|驾车|兴奋/i],
  ['night', /夜|深夜|夜晚|晚安|moon|midnight|夜曲/i],
  ['nostalgic', /怀旧|回忆|老歌|经典|童年|校园|青春/i],
  ['focus', /专注|学习|工作|focus|study|ambient/i],
  ['romantic', /情歌|浪漫|爱|恋|甜|romantic/i],
]
const ban_ben_gui_ze_lie_biao: Array<[VersionFlag, RegExp]> = [
  ['live', /现场|live|演唱会|巡演/i],
  ['dj', /dj|remix dj|club mix/i],
  ['instrumental', /instrumental|伴奏|纯音乐|无歌词/i],
  ['cover', /翻唱|cover|翻录/i],
  ['remix', /remix|混音|mix|重混/i],
  ['speedup', /speed\s*up|加速版|变速|超快/i],
]

const ge_shou_he_ji_guan_jian_ci = /全集|合集|最全|全部|所有歌曲|歌单合集|单曲集|专辑合集|精选集|精选\d*首|必听\d*首|专场|演唱会|金曲\d*首|歌曲合集|全收录|all\s+songs|complete|collection|best\s+of|top\s*\d+/i

// 模式策略配置
export interface RecommendationModePolicy {
  mode: RecommendationMode
  seedArtistMaxRatio: number
  minArtistGap: number
  maxSameArtist: number
  explorationRate: number
  fmMaxSeedArtistPer15: number
  fmArtistCooldown: number
  fmMaxSameArtist: number
  dailyRatios: {
    similar: number
    scene: number
    exploration: number
    seedArtist: number
  }
}

export function normalizeRecommendationMode(mo_shi: unknown): RecommendationMode {
  return mo_shi === 'taste' || mo_shi === 'discovery' || mo_shi === 'balanced' ? mo_shi : 'balanced'
}

export function getModePolicy(mo_shi: RecommendationMode = 'balanced', shi_fou_shao_li_shi = false): RecommendationModePolicy {
  const gui_fan_mo_shi = normalizeRecommendationMode(mo_shi)
  if (gui_fan_mo_shi === 'taste') {
    return {
      mode: 'taste',
      seedArtistMaxRatio: shi_fou_shao_li_shi ? 0.11 : 0.235,
      minArtistGap: 2,
      maxSameArtist: 2,
      explorationRate: 0.14,
      fmMaxSeedArtistPer15: shi_fou_shao_li_shi ? 2 : 3,
      fmArtistCooldown: 4,
      fmMaxSameArtist: 2,
      dailyRatios: { similar: 0.43, scene: 0.2, exploration: 0.14, seedArtist: 0.23 },
    }
  }
  if (gui_fan_mo_shi === 'discovery') {
    return {
      mode: 'discovery',
      seedArtistMaxRatio: shi_fou_shao_li_shi ? 0.04 : 0.105,
      minArtistGap: 4,
      maxSameArtist: 1,
      explorationRate: 0.28,
      fmMaxSeedArtistPer15: shi_fou_shao_li_shi ? 1 : 2,
      fmArtistCooldown: 6,
      fmMaxSameArtist: 1,
      dailyRatios: { similar: 0.4, scene: 0.23, exploration: 0.27, seedArtist: 0.1 },
    }
  }
  return {
    mode: 'balanced',
    seedArtistMaxRatio: shi_fou_shao_li_shi ? 0.075 : 0.205,
    minArtistGap: 3,
    maxSameArtist: 2,
    explorationRate: 0.18,
    fmMaxSeedArtistPer15: shi_fou_shao_li_shi ? 2 : 3,
    fmArtistCooldown: 5,
    fmMaxSameArtist: 2,
    dailyRatios: { similar: 0.4, scene: 0.23, exploration: 0.17, seedArtist: 0.2 },
  }
}

// 归一化文本用于去重与匹配
export function normalizeText(shu_ru_zhi: unknown): string {
  return String(shu_ru_zhi ?? '').toLocaleLowerCase().normalize('NFKC').replace(/[\s.'’`()（）[\]【】《》“”"'_-]+/g, '')
}

// 拆分多歌手字符串
export function splitArtists(ge_shou_zi_fu_chuan: string | undefined): string[] {
  return String(ge_shou_zi_fu_chuan ?? '').split(ge_shou_fen_ge_fu).map(ge_shou_ming => ge_shou_ming.trim()).filter(Boolean)
}

// 解析带中文或英文单位的播放量数值
export function parsePlayCount(bo_fang_liang_yuan_zhi: unknown): number | undefined {
  if (typeof bo_fang_liang_yuan_zhi === 'number') {
    return Number.isFinite(bo_fang_liang_yuan_zhi) && bo_fang_liang_yuan_zhi >= 0 ? bo_fang_liang_yuan_zhi : undefined
  }
  const yuan_shi_wen_ben = String(bo_fang_liang_yuan_zhi ?? '').trim().replace(/,/g, '')
  if (!yuan_shi_wen_ben) return undefined
  const pi_pei_jie_guo = yuan_shi_wen_ben.match(/^([\d.]+)\s*(亿|万|w|k)?/i)
  if (!pi_pei_jie_guo) return undefined
  const shu_zhi = Number(pi_pei_jie_guo[1])
  if (!Number.isFinite(shu_zhi) || shu_zhi < 0) return undefined
  const dan_wei = (pi_pei_jie_guo[2] ?? '').toLowerCase()
  const bei_lv = dan_wei === '亿' ? 100_000_000 : (dan_wei === '万' || dan_wei === 'w') ? 10_000 : dan_wei === 'k' ? 1_000 : 1
  return Math.round(shu_zhi * bei_lv)
}

// 将歌曲时长解析为秒数
export function parseDurationSec(shi_chang_yuan_zhi: string | number | undefined): number {
  if (typeof shi_chang_yuan_zhi === 'number') return Number.isFinite(shi_chang_yuan_zhi) && shi_chang_yuan_zhi > 0 ? shi_chang_yuan_zhi : 0
  const shi_chang_wen_ben = String(shi_chang_yuan_zhi ?? '').trim()
  if (!shi_chang_wen_ben) return 0
  const shi_jian_fen_duan = shi_chang_wen_ben.split(':').map(Number)
  if (shi_jian_fen_duan.some(fen_duan => !Number.isFinite(fen_duan) || fen_duan < 0)) return 0
  if (shi_jian_fen_duan.length === 1) return shi_jian_fen_duan[0]
  return shi_jian_fen_duan.reduce((zong_miao_shu, fen_duan) => zong_miao_shu * 60 + fen_duan, 0)
}

// 提取中英文词元与中文双字切分
export function extractTokens(yuan_shi_wen_ben: string | undefined): string[] {
  const ci_duan_lie_biao = String(yuan_shi_wen_ben ?? '').toLocaleLowerCase().normalize('NFKC').match(/[a-z0-9]+|[\u3400-\u9fff]+/gi) ?? []
  const ci_yuan_lie_biao: string[] = []
  for (const ci_duan of ci_duan_lie_biao) {
    if (/^[\u3400-\u9fff]+$/.test(ci_duan)) {
      for (const dan_zi of ci_duan) ci_yuan_lie_biao.push(dan_zi)
      for (let xia_biao = 0; xia_biao < ci_duan.length - 1; xia_biao++) {
        ci_yuan_lie_biao.push(ci_duan.slice(xia_biao, xia_biao + 2))
      }
    } else if (ci_duan.length > 1) {
      ci_yuan_lie_biao.push(ci_duan)
    }
  }
  return [...new Set(ci_yuan_lie_biao)]
}

// 推断歌曲或文本所属语种
export function inferLanguage(ge_qu_huo_wen_ben: CanonicalTrack | string): string {
  const ping_jie_wen_ben = typeof ge_qu_huo_wen_ben === 'string'
    ? ge_qu_huo_wen_ben
    : `${ge_qu_huo_wen_ben.name} ${ge_qu_huo_wen_ben.singer} ${ge_qu_huo_wen_ben.albumName ?? ''}`
  for (const [yu_zhong_biao_shi_2, gui_ze_zheng_ze] of yu_zhong_gui_ze_lie_biao) {
    if (gui_ze_zheng_ze.test(ping_jie_wen_ben)) return yu_zhong_biao_shi_2
  }
  if (/[\u3040-\u30ff]/.test(ping_jie_wen_ben)) return 'ja'
  if (/[\uac00-\ud7af]/.test(ping_jie_wen_ben)) return 'ko'
  if (/[\u0400-\u04ff]/.test(ping_jie_wen_ben)) return 'ru'
  if (/[\u3400-\u9fff]/.test(ping_jie_wen_ben)) return 'zh'
  if (/[a-z]/i.test(ping_jie_wen_ben)) return 'en'
  return ''
}

// 推断歌曲或文本匹配的音乐风格列表
export function inferStyles(ge_qu_huo_wen_ben: CanonicalTrack | string): string[] {
  const ping_jie_wen_ben = typeof ge_qu_huo_wen_ben === 'string'
    ? ge_qu_huo_wen_ben
    : `${ge_qu_huo_wen_ben.name} ${ge_qu_huo_wen_ben.singer} ${ge_qu_huo_wen_ben.albumName ?? ''}`
  return feng_ge_gui_ze_lie_biao.filter(([, gui_ze_zheng_ze]) => gui_ze_zheng_ze.test(ping_jie_wen_ben)).map(([feng_ge_biao_shi_2]) => feng_ge_biao_shi_2)
}

// 推断歌曲或文本匹配的情绪标签列表
export function inferMoods(ge_qu_huo_wen_ben: CanonicalTrack | string): string[] {
  const ping_jie_wen_ben = typeof ge_qu_huo_wen_ben === 'string'
    ? ge_qu_huo_wen_ben
    : `${ge_qu_huo_wen_ben.name} ${ge_qu_huo_wen_ben.singer} ${ge_qu_huo_wen_ben.albumName ?? ''}`
  return qing_xu_gui_ze_lie_biao.filter(([, gui_ze_zheng_ze]) => gui_ze_zheng_ze.test(ping_jie_wen_ben)).map(([qing_xu_biao_shi_2]) => qing_xu_biao_shi_2)
}

// 将平台官方歌单标签（如 华语/R&B/Soul/怀旧/夜晚/校园）映射为结构化特征
export function mapOfficialTagsToFeatures(biao_qian_lie_biao: string[] | undefined): {
  styles: string[]
  moods: string[]
  languages: string[]
  labels: string[]
} {
  const feng_ge_ji_he = new Set<string>()
  const qing_xu_ji_he = new Set<string>()
  const yu_zhong_ji_he = new Set<string>()
  const yuan_shi_biao_qian: string[] = []
  for (const yuan_shi_zhi of biao_qian_lie_biao ?? []) {
    const biao_qian = String(yuan_shi_zhi ?? '').trim()
    if (!biao_qian) continue
    yuan_shi_biao_qian.push(biao_qian)
    for (const [yu_zhong_biao_shi, zheng_ze] of yu_zhong_gui_ze_lie_biao) {
      if (zheng_ze.test(biao_qian)) yu_zhong_ji_he.add(yu_zhong_biao_shi)
    }
    for (const [feng_ge_biao_shi, zheng_ze] of feng_ge_gui_ze_lie_biao) {
      if (zheng_ze.test(biao_qian)) feng_ge_ji_he.add(feng_ge_biao_shi)
    }
    for (const [qing_xu_biao_shi, zheng_ze] of qing_xu_gui_ze_lie_biao) {
      if (zheng_ze.test(biao_qian)) qing_xu_ji_he.add(qing_xu_biao_shi)
    }
  }
  return {
    styles: [...feng_ge_ji_he],
    moods: [...qing_xu_ji_he],
    languages: [...yu_zhong_ji_he],
    labels: [...new Set(yuan_shi_biao_qian)],
  }
}

// 判断歌单是否属于“单歌手个人合集 / 全集”歌单（跨歌手共现必须排除）
export function isArtistCollectionPlaylist(ge_dan: CanonicalPlaylist, zhong_zi_ge_shou_ming_lie_biao: string[] = []): boolean {
  const biao_ti = String(ge_dan?.name ?? '').trim()
  if (!biao_ti) return true
  const gui_yi_biao_ti = normalizeText(biao_ti)
  const zhong_zi_ge_shou_jian = zhong_zi_ge_shou_ming_lie_biao.map(normalizeText).filter(jian => jian.length >= 2)
  const ming_zhong_ge_shou = zhong_zi_ge_shou_jian.filter(jian => gui_yi_biao_ti.includes(jian))
  if (!ming_zhong_ge_shou.length) return false
  // 标题同时包含多个不同歌手时通常是“林俊杰/周杰伦/陈奕迅”类多歌手合辑，允许保留
  if (ming_zhong_ge_shou.length >= 2) return false
  if (/[/|｜、&+]/.test(biao_ti) && /经典|华语|怀旧|热歌|串烧|合辑|神仙/.test(biao_ti)) return false
  if (ge_shou_he_ji_guan_jian_ci.test(biao_ti)) return true
  // 标题极短且基本就是歌手名（如“周杰伦”、“孙燕姿的歌”）
  if (gui_yi_biao_ti.length <= ming_zhong_ge_shou[0].length + 4) return true
  return false
}

// 检测歌单实际曲目是否由单一歌手主导（>45% 视为歌手个人合集，排除出跨歌手共现）
export function isSingleArtistDominatedTracks(ge_qu_lie_biao: CanonicalTrack[], yu_zhi = 0.45): boolean {
  if (!Array.isArray(ge_qu_lie_biao) || ge_qu_lie_biao.length < 4) return false
  const ge_shou_ji_shu = new Map<string, number>()
  let you_xiao_qu_shu = 0
  for (const ge_qu of ge_qu_lie_biao) {
    const zhu_ge_shou = normalizeText(splitArtists(ge_qu?.singer)[0])
    if (!zhu_ge_shou) continue
    you_xiao_qu_shu += 1
    ge_shou_ji_shu.set(zhu_ge_shou, (ge_shou_ji_shu.get(zhu_ge_shou) ?? 0) + 1)
  }
  if (you_xiao_qu_shu < 4) return false
  const zui_duo_ci_shu = Math.max(...ge_shou_ji_shu.values(), 0)
  return zui_duo_ci_shu / you_xiao_qu_shu > yu_zhi
}

// 检测歌曲版本形态标签
export function detectVersionFlags(ge_qu: CanonicalTrack): VersionFlag[] {
  const ping_jie_wen_ben = `${ge_qu.name} ${ge_qu.singer} ${ge_qu.albumName ?? ''}`
  const ming_zhong_biao_qian = ban_ben_gui_ze_lie_biao
    .filter(([, gui_ze_zheng_ze]) => gui_ze_zheng_ze.test(ping_jie_wen_ben))
    .map(([ban_ben_biao_qian]) => ban_ben_biao_qian)
  return ming_zhong_biao_qian.length ? [...new Set(ming_zhong_biao_qian)] : ['original']
}

// 根据时间戳划分一天中的听歌时段桶
export function getTimeBucket(shi_jian_chuo: number): TimeBucket {
  const xiao_shi = new Date(shi_jian_chuo).getHours()
  if (xiao_shi >= 6 && xiao_shi < 10) return 'morning'
  if (xiao_shi >= 10 && xiao_shi < 18) return 'daytime'
  if (xiao_shi >= 18 && xiao_shi < 22) return 'evening'
  return 'late_night'
}

// 提取单首歌曲的完整推荐特征集
export function extractTrackFeatures(ge_qu: CanonicalTrack): TrackFeatureSet {
  const ge_shou_lie_biao = splitArtists(ge_qu.singer).map(normalizeText).filter(Boolean)
  const zhuan_ji_ming = normalizeText(ge_qu.albumName)
  const ping_jie_wen_ben = `${ge_qu.name} ${ge_qu.singer} ${ge_qu.albumName ?? ''}`
  return {
    artists: ge_shou_lie_biao,
    primaryArtist: ge_shou_lie_biao[0] ?? '',
    album: zhuan_ji_ming,
    language: inferLanguage(ge_qu),
    styles: inferStyles(ge_qu),
    moods: inferMoods(ge_qu),
    tokens: extractTokens(ping_jie_wen_ben),
    versionFlags: detectVersionFlags(ge_qu),
    durationSec: parseDurationSec(ge_qu.interval),
  }
}

// 计算两个字符串列表的 Jaccard 重叠度
function ji_suan_ji_he_chong_die_du(zuo_lie_biao: string[], you_lie_biao: string[]): number {
  if (!zuo_lie_biao.length || !you_lie_biao.length) return 0
  const you_ji_he = new Set(you_lie_biao)
  const jiao_ji_shu_liang = zuo_lie_biao.filter(yuan_su => you_ji_he.has(yuan_su)).length
  return jiao_ji_shu_liang / Math.max(1, new Set([...zuo_lie_biao, ...you_lie_biao]).size)
}

// 计算两首歌曲的综合特征相似度
export function computeTrackSimilarity(ge_qu_jia: CanonicalTrack, ge_qu_yi: CanonicalTrack): number {
  const te_zheng_jia = extractTrackFeatures(ge_qu_jia)
  const te_zheng_yi = extractTrackFeatures(ge_qu_yi)
  const ge_shou_xiang_si_du = ji_suan_ji_he_chong_die_du(te_zheng_jia.artists, te_zheng_yi.artists)
  const feng_ge_xiang_si_du = ji_suan_ji_he_chong_die_du(te_zheng_jia.styles, te_zheng_yi.styles)
  const qing_xu_xiang_si_du = ji_suan_ji_he_chong_die_du(te_zheng_jia.moods, te_zheng_yi.moods)
  const ci_yuan_xiang_si_du = ji_suan_ji_he_chong_die_du(te_zheng_jia.tokens, te_zheng_yi.tokens)
  const zhuan_ji_xiang_si_du = te_zheng_jia.album && te_zheng_jia.album === te_zheng_yi.album ? 1 : 0
  const yu_zhong_xiang_si_du = te_zheng_jia.language && te_zheng_jia.language === te_zheng_yi.language ? 1 : 0
  const shi_chang_xiang_si_du = te_zheng_jia.durationSec && te_zheng_yi.durationSec
    ? Math.max(0, 1 - Math.abs(te_zheng_jia.durationSec - te_zheng_yi.durationSec) / Math.max(te_zheng_jia.durationSec, te_zheng_yi.durationSec))
    : 0
  return (
    ge_shou_xiang_si_du * 0.25 +
    feng_ge_xiang_si_du * 0.2 +
    qing_xu_xiang_si_du * 0.12 +
    ci_yuan_xiang_si_du * 0.18 +
    zhuan_ji_xiang_si_du * 0.1 +
    yu_zhong_xiang_si_du * 0.1 +
    shi_chang_xiang_si_du * 0.05
  )
}

// 生成歌曲跨音源标准去重键（曲名 + 主歌手）
export function getTrackDedupeKey(ge_qu: CanonicalTrack): string {
  const zhu_ge_shou = splitArtists(ge_qu.singer)[0] ?? ''
  return `${normalizeText(ge_qu.name)}::${normalizeText(zhu_ge_shou)}`
}

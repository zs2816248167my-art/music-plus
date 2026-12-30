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

// 仅当包含需要 NFKC 变换的字符（如全角字母数字/标点、组合变音符、半角片假名等）时才调用 normalize('NFKC')；
// 白名单内全部字符在 Unicode NFKC 下严格恒等，避免普通中英日韩文本反复触发昂贵的 ICU 规范化
function xu_yao_nfkc(wen_ben: string): boolean {
  for (let i = 0; i < wen_ben.length; i++) {
    const bian_ma = wen_ben.charCodeAt(i)
    if (bian_ma <= 0x7f) continue
    if (bian_ma >= 0x4e00 && bian_ma <= 0x9fff) continue
    if (bian_ma >= 0x3400 && bian_ma <= 0x4dbf) continue
    if (bian_ma >= 0x3041 && bian_ma <= 0x3096) continue
    if (bian_ma >= 0x30a1 && bian_ma <= 0x30fa) continue
    if (bian_ma >= 0xac00 && bian_ma <= 0xd7af) continue
    if (
      bian_ma === 0x3001 || bian_ma === 0x3002 || bian_ma === 0x300a || bian_ma === 0x300b ||
      bian_ma === 0x3010 || bian_ma === 0x3011 || bian_ma === 0x2018 || bian_ma === 0x2019 ||
      bian_ma === 0x201c || bian_ma === 0x201d
    ) continue
    return true
  }
  return false
}

function kuai_su_nfkc(wen_ben: string): string {
  if (!wen_ben) return ''
  return xu_yao_nfkc(wen_ben) ? wen_ben.normalize('NFKC') : wen_ben
}

// 归一化文本用于去重与匹配（使用标准 toLowerCase + 条件 NFKC，避免 Android Hermes ICU 热路径阻塞）
export function normalizeText(shu_ru_zhi: unknown): string {
  const yuan_shi = String(shu_ru_zhi ?? '')
  if (!yuan_shi) return ''
  return kuai_su_nfkc(yuan_shi).toLowerCase().replace(/[\s.'’`()（）[\]【】《》“”"'_-]+/g, '')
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
  const yuan_shi = String(yuan_shi_wen_ben ?? '')
  if (!yuan_shi) return []
  const ci_duan_lie_biao = kuai_su_nfkc(yuan_shi).toLowerCase().match(/[a-z0-9]+|[\u3400-\u9fff]+/gi) ?? []
  const ci_yuan_ji_he = new Set<string>()
  for (const ci_duan of ci_duan_lie_biao) {
    if (/^[\u3400-\u9fff]+$/.test(ci_duan)) {
      for (let xia_biao = 0; xia_biao < ci_duan.length; xia_biao++) {
        ci_yuan_ji_he.add(ci_duan[xia_biao])
        if (xia_biao < ci_duan.length - 1) {
          ci_yuan_ji_he.add(ci_duan.slice(xia_biao, xia_biao + 2))
        }
      }
    } else if (ci_duan.length > 1) {
      ci_yuan_ji_he.add(ci_duan)
    }
  }
  return [...ci_yuan_ji_he]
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

export interface CachedTrackFeatures extends TrackFeatureSet {
  artistSet: Set<string>
  styleSet: Set<string>
  moodSet: Set<string>
  tokenSet: Set<string>
  dedupeKey: string
}

const qu_mu_te_zheng_huan_cun = new WeakMap<CanonicalTrack, { qian_ming: string, te_zheng: CachedTrackFeatures }>()

function sheng_cheng_te_zheng_qian_ming(ge_qu: CanonicalTrack): string {
  return `${ge_qu.name ?? ''}\u0000${ge_qu.singer ?? ''}\u0000${ge_qu.albumName ?? ''}\u0000${ge_qu.interval ?? ''}`
}

// 获取并缓存单首歌曲的完整推荐特征集及 Set 索引（同一曲目对象零重复正则与分词）
export function getCachedTrackFeatures(ge_qu: CanonicalTrack): CachedTrackFeatures {
  const qian_ming = sheng_cheng_te_zheng_qian_ming(ge_qu)
  const yi_huan_cun = qu_mu_te_zheng_huan_cun.get(ge_qu)
  if (yi_huan_cun && yi_huan_cun.qian_ming === qian_ming) return yi_huan_cun.te_zheng

  const yuan_shi_ge_shou = splitArtists(ge_qu.singer)
  const ge_shou_lie_biao = yuan_shi_ge_shou.map(normalizeText).filter(Boolean)
  const zhuan_ji_ming = normalizeText(ge_qu.albumName)
  const ping_jie_wen_ben = `${ge_qu.name} ${ge_qu.singer} ${ge_qu.albumName ?? ''}`
  const feng_ge_lie_biao = inferStyles(ping_jie_wen_ben)
  const qing_xu_lie_biao = inferMoods(ping_jie_wen_ben)
  const ci_yuan_lie_biao = extractTokens(ping_jie_wen_ben)
  const zhu_ge_shou = ge_shou_lie_biao[0] ?? ''
  const te_zheng: CachedTrackFeatures = {
    artists: ge_shou_lie_biao,
    primaryArtist: zhu_ge_shou,
    album: zhuan_ji_ming,
    language: inferLanguage(ping_jie_wen_ben),
    styles: feng_ge_lie_biao,
    moods: qing_xu_lie_biao,
    tokens: ci_yuan_lie_biao,
    versionFlags: detectVersionFlags(ge_qu),
    durationSec: parseDurationSec(ge_qu.interval),
    artistSet: new Set(ge_shou_lie_biao),
    styleSet: new Set(feng_ge_lie_biao),
    moodSet: new Set(qing_xu_lie_biao),
    tokenSet: new Set(ci_yuan_lie_biao),
    dedupeKey: `${normalizeText(ge_qu.name)}::${zhu_ge_shou}`,
  }
  qu_mu_te_zheng_huan_cun.set(ge_qu, { qian_ming, te_zheng })
  return te_zheng
}

// 提取单首歌曲的完整推荐特征集
export function extractTrackFeatures(ge_qu: CanonicalTrack): TrackFeatureSet {
  const huan_cun = getCachedTrackFeatures(ge_qu)
  return {
    artists: huan_cun.artists,
    primaryArtist: huan_cun.primaryArtist,
    album: huan_cun.album,
    language: huan_cun.language,
    styles: huan_cun.styles,
    moods: huan_cun.moods,
    tokens: huan_cun.tokens,
    versionFlags: huan_cun.versionFlags,
    durationSec: huan_cun.durationSec,
  }
}

// 零堆分配计算两个 Set 的 Jaccard 重叠度
function ji_suan_ji_he_set_chong_die_du(zuo_ji_he: Set<string>, you_ji_he: Set<string>): number {
  const zuo_da_xiao = zuo_ji_he.size
  const you_da_xiao = you_ji_he.size
  if (!zuo_da_xiao || !you_da_xiao) return 0
  const xiao_ji_he = zuo_da_xiao <= you_da_xiao ? zuo_ji_he : you_ji_he
  const da_ji_he = zuo_da_xiao <= you_da_xiao ? you_ji_he : zuo_ji_he
  let jiao_ji = 0
  for (const yuan_su of xiao_ji_he) {
    if (da_ji_he.has(yuan_su)) jiao_ji += 1
  }
  if (!jiao_ji) return 0
  return jiao_ji / Math.max(1, zuo_da_xiao + you_da_xiao - jiao_ji)
}

// 基于已缓存特征对象零重复计算两首歌曲的综合特征相似度
export function computeCachedTrackSimilarity(te_zheng_jia: CachedTrackFeatures, te_zheng_yi: CachedTrackFeatures): number {
  const ge_shou_xiang_si_du = ji_suan_ji_he_set_chong_die_du(te_zheng_jia.artistSet, te_zheng_yi.artistSet)
  const feng_ge_xiang_si_du = ji_suan_ji_he_set_chong_die_du(te_zheng_jia.styleSet, te_zheng_yi.styleSet)
  const qing_xu_xiang_si_du = ji_suan_ji_he_set_chong_die_du(te_zheng_jia.moodSet, te_zheng_yi.moodSet)
  const ci_yuan_xiang_si_du = ji_suan_ji_he_set_chong_die_du(te_zheng_jia.tokenSet, te_zheng_yi.tokenSet)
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

// 计算两首歌曲的综合特征相似度
export function computeTrackSimilarity(ge_qu_jia: CanonicalTrack, ge_qu_yi: CanonicalTrack): number {
  return computeCachedTrackSimilarity(getCachedTrackFeatures(ge_qu_jia), getCachedTrackFeatures(ge_qu_yi))
}

// 生成歌曲跨音源标准去重键（曲名 + 主歌手）
export function getTrackDedupeKey(ge_qu: CanonicalTrack): string {
  return getCachedTrackFeatures(ge_qu).dedupeKey
}

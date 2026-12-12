import type { CanonicalTrack, TimeBucket, TrackFeatureSet, VersionFlag } from './types'

const artistSeparators = /、|&|;|；|\/|,|，|\||feat\.?|ft\.?/gi
const languagePatterns: Array<[string, RegExp]> = [
  ['yue', /粤语|广东歌|cantopop/i],
  ['ja', /日语|日本語|j[ -]?pop|动漫歌曲|anime/i],
  ['ko', /韩语|한국어|k[ -]?pop/i],
  ['ru', /俄语|русский/i],
  ['en', /欧美|英文|英语|western|english|pop music/i],
  ['zh', /国语|华语|中文|普通话|mandopop/i],
]
const stylePatterns: Array<[string, RegExp]> = [
  ['rnb', /r\s*&\s*b|rnb|rhythm\s+and\s+blues|节奏布鲁斯/i],
  ['rap', /hip[ -]?hop|rap|说唱|嘻哈/i],
  ['rock', /rock|摇滚|后摇|朋克/i],
  ['electronic', /electronic|edm|techno|house|电子|电音|舞曲|future bass/i],
  ['folk', /folk|民谣|民歌|治愈|木吉他/i],
  ['jazz', /jazz|爵士|蓝调|blues/i],
  ['classical', /classical|古典|交响|协奏曲/i],
  ['anime', /anime|acg|动漫|动画原声|二次元/i],
  ['instrumental', /instrumental|纯音乐|轻音乐|器乐|钢琴曲|无歌词|伴奏/i],
  ['ost', /ost|原声|影视|电影|电视剧|soundtrack/i],
  ['guofeng', /国风|古风|汉乐府|戏腔|古筝|琵琶/i],
  ['metal', /metal|金属乐|重金属/i],
  ['country', /country|乡村音乐/i],
  ['pop', /pop|流行乐|流行歌曲|热门/i],
]
const moodPatterns: Array<[string, RegExp]> = [
  ['chill', /chill|lofi|轻松|慵懒|治愈|舒缓/i],
  ['sad', /sad|伤感|悲伤|难过|失恋|泪/i],
  ['energetic', /热血|燃|energy|运动|派对|dance|舞曲/i],
  ['night', /夜|深夜|晚安|moon|midnight|夜曲/i],
  ['nostalgic', /怀旧|回忆|老歌|经典|童年/i],
  ['focus', /专注|学习|工作|focus|study|ambient/i],
  ['romantic', /情歌|浪漫|爱|恋|甜|romantic/i],
]
const versionPatterns: Array<[VersionFlag, RegExp]> = [
  ['live', /现场|live|演唱会|巡演/i],
  ['dj', /dj|remix dj|club mix/i],
  ['instrumental', /instrumental|伴奏|纯音乐|无歌词/i],
  ['cover', /翻唱|cover|翻录/i],
  ['remix', /remix|混音|mix|重混/i],
  ['speedup', /speed\s*up|加速版|变速|超快/i],
]

export function normalizeText(value: unknown): string {
  return String(value ?? '').toLocaleLowerCase().normalize('NFKC').replace(/[\s.'’`()（）[\]【】《》“”"'_-]+/g, '')
}

export function splitArtists(value: string | undefined): string[] {
  return String(value ?? '').split(artistSeparators).map(item => item.trim()).filter(Boolean)
}

export function parsePlayCount(value: unknown): number | undefined {
  if (typeof value === 'number') return Number.isFinite(value) && value >= 0 ? value : undefined
  const raw = String(value ?? '').trim().replace(/,/g, '')
  if (!raw) return undefined
  const match = raw.match(/^([\d.]+)\s*(亿|万|w|k)?/i)
  if (!match) return undefined
  const num = Number(match[1])
  if (!Number.isFinite(num) || num < 0) return undefined
  const unit = (match[2] ?? '').toLowerCase()
  const multiplier = unit === '亿' ? 100_000_000 : (unit === '万' || unit === 'w') ? 10_000 : unit === 'k' ? 1_000 : 1
  return Math.round(num * multiplier)
}

export function parseDurationSec(value: string | number | undefined): number {
  if (typeof value === 'number') return Number.isFinite(value) && value > 0 ? value : 0
  const text = String(value ?? '').trim()
  if (!text) return 0
  const parts = text.split(':').map(Number)
  if (parts.some(part => !Number.isFinite(part) || part < 0)) return 0
  if (parts.length === 1) return parts[0]
  return parts.reduce((total, part) => total * 60 + part, 0)
}

export function extractTokens(value: string | undefined): string[] {
  const parts = String(value ?? '').toLocaleLowerCase().normalize('NFKC').match(/[a-z0-9]+|[\u3400-\u9fff]+/gi) ?? []
  const tokens: string[] = []
  for (const part of parts) {
    if (/^[\u3400-\u9fff]+$/.test(part)) {
      for (const char of part) tokens.push(char)
      for (let index = 0; index < part.length - 1; index++) tokens.push(part.slice(index, index + 2))
    } else if (part.length > 1) tokens.push(part)
  }
  return [...new Set(tokens)]
}

export function inferLanguage(trackOrText: CanonicalTrack | string): string {
  const text = typeof trackOrText === 'string' ? trackOrText : `${trackOrText.name} ${trackOrText.singer} ${trackOrText.albumName ?? ''}`
  for (const [language, pattern] of languagePatterns) if (pattern.test(text)) return language
  if (/[\u3040-\u30ff]/.test(text)) return 'ja'
  if (/[\uac00-\ud7af]/.test(text)) return 'ko'
  if (/[\u0400-\u04ff]/.test(text)) return 'ru'
  if (/[\u3400-\u9fff]/.test(text)) return 'zh'
  if (/[a-z]/i.test(text)) return 'en'
  return ''
}

export function inferStyles(trackOrText: CanonicalTrack | string): string[] {
  const text = typeof trackOrText === 'string' ? trackOrText : `${trackOrText.name} ${trackOrText.singer} ${trackOrText.albumName ?? ''}`
  return stylePatterns.filter(([, pattern]) => pattern.test(text)).map(([style]) => style)
}

export function inferMoods(trackOrText: CanonicalTrack | string): string[] {
  const text = typeof trackOrText === 'string' ? trackOrText : `${trackOrText.name} ${trackOrText.singer} ${trackOrText.albumName ?? ''}`
  return moodPatterns.filter(([, pattern]) => pattern.test(text)).map(([mood]) => mood)
}

export function detectVersionFlags(track: CanonicalTrack): VersionFlag[] {
  const text = `${track.name} ${track.singer} ${track.albumName ?? ''}`
  const flags = versionPatterns.filter(([, pattern]) => pattern.test(text)).map(([flag]) => flag)
  return flags.length ? [...new Set(flags)] : ['original']
}

export function getTimeBucket(timestamp: number): TimeBucket {
  const hour = new Date(timestamp).getHours()
  if (hour >= 6 && hour < 10) return 'morning'
  if (hour >= 10 && hour < 18) return 'daytime'
  if (hour >= 18 && hour < 22) return 'evening'
  return 'late_night'
}

export function extractTrackFeatures(track: CanonicalTrack): TrackFeatureSet {
  const artists = splitArtists(track.singer).map(normalizeText).filter(Boolean)
  const album = normalizeText(track.albumName)
  const text = `${track.name} ${track.singer} ${track.albumName ?? ''}`
  return {
    artists,
    primaryArtist: artists[0] ?? '',
    album,
    language: inferLanguage(track),
    styles: inferStyles(track),
    moods: inferMoods(track),
    tokens: extractTokens(text),
    versionFlags: detectVersionFlags(track),
    durationSec: parseDurationSec(track.interval),
  }
}

function overlap(left: string[], right: string[]): number {
  if (!left.length || !right.length) return 0
  const rightSet = new Set(right)
  const intersection = left.filter(value => rightSet.has(value)).length
  return intersection / Math.max(1, new Set([...left, ...right]).size)
}

export function computeTrackSimilarity(a: CanonicalTrack, b: CanonicalTrack): number {
  const left = extractTrackFeatures(a)
  const right = extractTrackFeatures(b)
  const artist = overlap(left.artists, right.artists)
  const style = overlap(left.styles, right.styles)
  const mood = overlap(left.moods, right.moods)
  const token = overlap(left.tokens, right.tokens)
  const album = left.album && left.album === right.album ? 1 : 0
  const language = left.language && left.language === right.language ? 1 : 0
  const duration = left.durationSec && right.durationSec ? Math.max(0, 1 - Math.abs(left.durationSec - right.durationSec) / Math.max(left.durationSec, right.durationSec)) : 0
  return artist * 0.25 + style * 0.2 + mood * 0.12 + token * 0.18 + album * 0.1 + language * 0.1 + duration * 0.05
}

export function getTrackDedupeKey(track: CanonicalTrack): string {
  const artist = splitArtists(track.singer)[0] ?? ''
  return `${normalizeText(track.name)}::${normalizeText(artist)}`
}


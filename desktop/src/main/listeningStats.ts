import type { ListeningEvent, ListeningReport, ListeningReportPeriod, Track, TrackListeningSummary } from '../shared/ipcTypes'

const compact = (value: unknown): string => String(value ?? '').trim()
const textOf = (track: Pick<Track, 'name' | 'singer' | 'albumName'> & { meta?: { albumName?: string } }): string => [track.name, track.singer, track.albumName, track.meta?.albumName].map(compact).join(' ')

export function inferTrackLanguage(track: Pick<Track, 'name' | 'singer' | 'albumName'>): string {
  const text = textOf(track)
  if (!text) return ''
  if (/粤语|粵語|广东歌|廣東歌|cantopop/i.test(text)) return 'yue'
  if (/[\u3040-\u30ff]|日语|日語|j-?pop|动漫|動漫/i.test(text)) return 'ja'
  if (/[\uac00-\ud7af]|韩语|韓語|k-?pop/i.test(text)) return 'ko'
  if (/[\u4e00-\u9fff]|华语|華語|国语|國語|中文/i.test(text)) return 'zh'
  if (/[\u0400-\u04ff]/.test(text)) return 'ru'
  if (/[a-z]/i.test(text)) return 'en'
  return 'other'
}

const styleRules: Array<[string, RegExp]> = [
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

export function inferTrackStyles(track: Pick<Track, 'name' | 'singer' | 'albumName'>): string[] {
  const text = textOf(track)
  const styles = styleRules.filter(([, rule]) => rule.test(text)).map(([id]) => id)
  return styles.length ? styles : ['pop']
}

const dayStart = (timestamp: number): number => {
  const date = new Date(timestamp)
  date.setHours(0, 0, 0, 0)
  return date.getTime()
}

const addDays = (timestamp: number, days: number): number => {
  const date = new Date(timestamp)
  date.setDate(date.getDate() + days)
  return date.getTime()
}

const rangeFor = (period: ListeningReportPeriod, now: number): { startAt: number; endAt: number } => {
  const current = new Date(now)
  if (period === 'day') {
    const startAt = dayStart(now)
    return { startAt, endAt: addDays(startAt, 1) }
  }
  if (period === 'week') {
    const today = dayStart(now)
    const mondayOffset = (new Date(today).getDay() + 6) % 7
    const startAt = addDays(today, -mondayOffset)
    return { startAt, endAt: addDays(startAt, 7) }
  }
  if (period === 'month') {
    return {
      startAt: new Date(current.getFullYear(), current.getMonth(), 1).getTime(),
      endAt: new Date(current.getFullYear(), current.getMonth() + 1, 1).getTime(),
    }
  }
  return {
    startAt: new Date(current.getFullYear(), 0, 1).getTime(),
    endAt: new Date(current.getFullYear() + 1, 0, 1).getTime(),
  }
}

const dateKey = (timestamp: number): string => {
  const date = new Date(timestamp)
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

const artistNames = (singer: string): string[] => singer.split(/[、&;；/,，|]/g).map(value => value.trim()).filter(Boolean)
const eventTrack = (event: ListeningEvent): ListeningEvent => ({ ...event })
const eventSeconds = (event: ListeningEvent): number => Math.max(0, Number.isFinite(event.durationSec) ? event.durationSec : 0)

export function computeTrackSummary(events: ListeningEvent[], trackId: string): TrackListeningSummary {
  const matched = events.filter(event => event.trackId === trackId)
  return {
    firstPlayedAt: matched.length ? Math.min(...matched.map(event => event.playedAt).filter(Number.isFinite)) : null,
    playCount: matched.length,
    listenedSeconds: matched.reduce((total, event) => total + eventSeconds(event), 0),
  }
}

export function computeListeningReport(events: ListeningEvent[], period: ListeningReportPeriod, now = Date.now()): ListeningReport {
  const { startAt, endAt } = rangeFor(period, now)
  const inRange = events.filter(event => Number.isFinite(event.playedAt) && event.playedAt >= startAt && event.playedAt < endAt)
  const tracks = new Map<string, { track: ListeningEvent; playCount: number; listenedSeconds: number }>()
  const artists = new Map<string, { playCount: number; listenedSeconds: number }>()
  const languages = new Map<string, number>()
  const styles = new Map<string, number>()
  const hours = Array.from({ length: 24 }, () => 0)
  const dayRows = new Map<string, { playCount: number; listenedSeconds: number; songs: Map<string, number> }>()

  for (const event of inRange) {
    const seconds = eventSeconds(event)
    const current = tracks.get(event.trackId) ?? { track: eventTrack(event), playCount: 0, listenedSeconds: 0 }
    current.playCount += 1
    current.listenedSeconds += seconds
    tracks.set(event.trackId, current)
    const hour = new Date(event.playedAt).getHours()
    hours[hour] += 1
    for (const artist of artistNames(event.singer)) {
      const value = artists.get(artist) ?? { playCount: 0, listenedSeconds: 0 }
      value.playCount += 1
      value.listenedSeconds += seconds
      artists.set(artist, value)
    }
    const track = { name: event.name, singer: event.singer, albumName: event.albumName }
    languages.set(inferTrackLanguage(track), (languages.get(inferTrackLanguage(track)) ?? 0) + 1)
    for (const style of inferTrackStyles(track)) styles.set(style, (styles.get(style) ?? 0) + 1)
    const key = dateKey(event.playedAt)
    const row = dayRows.get(key) ?? { playCount: 0, listenedSeconds: 0, songs: new Map<string, number>() }
    row.playCount += 1
    row.listenedSeconds += seconds
    row.songs.set(event.trackId, (row.songs.get(event.trackId) ?? 0) + 1)
    dayRows.set(key, row)
  }

  const topSong = [...tracks.values()].sort((a, b) => b.playCount - a.playCount || b.listenedSeconds - a.listenedSeconds)[0] ?? null
  const topArtistEntry = [...artists.entries()].sort((a, b) => b[1].playCount - a[1].playCount || b[1].listenedSeconds - a[1].listenedSeconds)[0]
  const topLanguageEntry = [...languages.entries()].filter(([id]) => id).sort((a, b) => b[1] - a[1])[0]
  const topStyleEntry = [...styles.entries()].sort((a, b) => b[1] - a[1])[0]
  const trend: ListeningReport['trend'] = []
  for (let cursor = dayStart(startAt); cursor < endAt; cursor = addDays(cursor, 1)) {
    const key = dateKey(cursor)
    const row = dayRows.get(key)
    const favoriteId = row ? [...row.songs.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] : undefined
    const favorite = favoriteId ? inRange.find(event => event.trackId === favoriteId && dateKey(event.playedAt) === key)?.name ?? '' : ''
    trend.push({ date: key, playCount: row?.playCount ?? 0, listenedSeconds: row?.listenedSeconds ?? 0, favoriteSong: favorite })
  }
  return {
    period,
    startAt,
    endAt,
    hasEvents: inRange.length > 0,
    listenedSeconds: inRange.reduce((total, event) => total + eventSeconds(event), 0),
    playCount: inRange.length,
    uniqueSongCount: new Set(inRange.map(event => event.trackId)).size,
    topArtist: topArtistEntry ? { name: topArtistEntry[0], playCount: topArtistEntry[1].playCount, listenedSeconds: topArtistEntry[1].listenedSeconds } : null,
    topSong,
    topLanguage: topLanguageEntry ? { id: topLanguageEntry[0], count: topLanguageEntry[1] } : null,
    topStyle: topStyleEntry ? { id: topStyleEntry[0], count: topStyleEntry[1] } : null,
    hourDistribution: hours,
    trend,
  }
}

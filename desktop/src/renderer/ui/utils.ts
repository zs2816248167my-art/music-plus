import type { LyricResult, OnlineMusicSource, Track } from '../../shared/ipcTypes'

export const sources: Array<{ id: OnlineMusicSource; name: string }> = [
  { id: 'kw', name: '酷我' },
  { id: 'kg', name: '酷狗' },
  { id: 'tx', name: 'QQ 音乐' },
  { id: 'wy', name: '网易云' },
  { id: 'mg', name: '咪咕' },
]

export const sourceName = (source?: string) => sources.find((item) => item.id === source)?.name ?? source ?? '未知音源'

export const qualityNames = (qualitys?: string[]) => (qualitys?.length ? qualitys.join(' / ') : '未声明音质')

export const cleanError = (error: unknown) => {
  const raw = error instanceof Error ? error.message : String(error ?? '未知错误')
  return raw
    .replace(/^Error invoking remote method '[^']+':\s*Error:\s*/i, '')
    .replace(/^Error:\s*/i, '')
    .trim() || '操作失败，请稍后重试'
}

export const fmt = (seconds: number | null | undefined) => {
  const value = Number(seconds)
  if (!Number.isFinite(value) || value < 0) return '0:00'
  const minutes = Math.floor(value / 60)
  const rest = Math.floor(value % 60)
  return `${minutes}:${String(rest).padStart(2, '0')}`
}

export interface ParsedLyricLine {
  time: number
  text: string
  translation?: string
}

const parseLyricLines = (text?: string) => {
  if (!text) return [] as Array<{ time: number; text: string }>
  return text
    .split(/\r?\n/)
    .flatMap((line) => {
      const matches = [...line.matchAll(/\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\](.*)/g)]
      return matches.map((match) => ({
        time: Number(match[1]) * 60 + Number(match[2]) + Number(`0.${match[3] ?? '0'}`),
        text: match[4].trim(),
      }))
    })
    .filter((line) => line.text.length > 0)
    .sort((a, b) => a.time - b.time)
}

export const mergeLyrics = (result: LyricResult | null | undefined): ParsedLyricLine[] => {
  const main = parseLyricLines(result?.lyric)
  const translations = parseLyricLines(result?.tlyric)
  return main.map((line) => ({
    ...line,
    translation: translations.find((item) => Math.abs(item.time - line.time) < 0.35)?.text,
  }))
}

export const activeLyricIndex = (lines: ParsedLyricLine[], time: number) => {
  let index = -1
  for (let i = 0; i < lines.length; i += 1) {
    if (lines[i].time <= time) index = i
    else break
  }
  return index
}

export const trackKey = (track: Track) => `${track.source}:${track.id}`

export const dayKey = () => new Date().toISOString().slice(0, 10)

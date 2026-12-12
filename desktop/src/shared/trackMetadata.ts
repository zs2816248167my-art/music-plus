import type { Track } from './ipcTypes'

type TrackMetadata = Pick<Track, 'name' | 'singer' | 'albumName' | 'albumId' | 'img' | 'interval'> & { picUrl?: string }

const asRecord = (value: unknown): Record<string, unknown> | undefined =>
  value !== null && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : undefined

const isText = (value: unknown): value is string =>
  typeof value === 'string' && value.trim() !== '' && value.trim() !== '[object Object]'

const firstText = (...values: unknown[]): string | undefined => values.find(isText)

const isId = (value: unknown): value is string | number => isText(value) || (typeof value === 'number' && Number.isFinite(value))

const singerNames = (value: unknown): string | undefined => Array.isArray(value)
  ? value.map(item => firstText(item, asRecord(item)?.name)).filter(Boolean).join('、') || undefined
  : firstText(asRecord(value)?.name)

const durationText = (value: unknown): string | undefined => typeof value === 'number' && Number.isFinite(value) ? String(value) : firstText(value)

const milliseconds = (value: string | undefined): number | undefined => {
  if (!value || !/^\d+(?:\.\d+)?$/.test(value.trim())) return undefined
  const number = Number(value)
  return Number.isFinite(number) ? number : undefined
}

const formatMilliseconds = (ms: number): string => {
  const seconds = Math.round(ms / 1000)
  if (seconds <= 0) return '--/--'
  return `${String(Math.trunc(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`
}

export function readTrackMetadata(track: Record<string, unknown>, source: string): TrackMetadata {
  const meta = asRecord(track.meta)
  const modernAlbum = asRecord(track.al)
  const legacyAlbum = asRecord(track.album)
  const storedAlbum = asRecord(track.albumName) ?? asRecord(meta?.albumName)
  const albumArt = firstText(modernAlbum?.picUrl, legacyAlbum?.picUrl, storedAlbum?.picUrl)
  const duration = durationText(track.duration)
  const interval = durationText(track.interval)
  // 网易云旧详情的 duration 是毫秒；旧版桌面端曾原样存进 interval。
  const legacyMs = source === 'wy' ? milliseconds(duration) : undefined
  const modernMs = milliseconds(durationText(track.dt))
  const isCopiedLegacyMs = legacyMs !== undefined && milliseconds(interval) === legacyMs
  return {
    name: firstText(track.name, track.songname, track.SONGNAME, meta?.name) ?? '',
    singer: firstText(track.singer, track.artist, track.singername, track.ARTIST, meta?.singer)
      ?? singerNames(track.ar) ?? singerNames(track.artists) ?? singerNames(track.artist) ?? '',
    albumName: firstText(track.albumName, track.album, track.albumname, meta?.albumName, modernAlbum?.name, legacyAlbum?.name, storedAlbum?.name),
    albumId: [track.albumId, meta?.albumId, modernAlbum?.id, legacyAlbum?.id, storedAlbum?.id].find(isId),
    img: firstText(track.img, track.pic, track.picUrl, track.albumpic, albumArt, meta?.picUrl),
    picUrl: firstText(track.picUrl, meta?.picUrl, track.img, track.pic, track.albumpic, albumArt),
    interval: (isCopiedLegacyMs ? undefined : interval) ?? (legacyMs !== undefined
      ? formatMilliseconds(legacyMs)
      : duration ?? (modernMs === undefined ? undefined : formatMilliseconds(modernMs))),
  }
}

// 只在渲染端读取旧歌单时修正资料，不改 ID、原始播放字段或数组顺序。
function repairSavedTrack(track: Track): Track {
  if (track?.source !== 'wy' || (
    track.album == null && track.al == null && track.artists == null && track.ar == null && track.duration == null && track.dt == null &&
    (track.albumName == null || isText(track.albumName)) && (track.meta?.albumName == null || isText(track.meta.albumName))
  )) return track

  const { picUrl, ...fields } = readTrackMetadata(track, track.source)
  const meta = track.meta && (track.meta.albumName !== fields.albumName || track.meta.albumId !== fields.albumId || track.meta.picUrl !== picUrl)
    ? { ...track.meta, albumName: fields.albumName, albumId: fields.albumId, picUrl }
    : track.meta
  return Object.entries(fields).some(([key, value]) => track[key] !== value) || meta !== track.meta
    ? { ...track, ...fields, meta }
    : track
}

export function repairSavedPlaylistTracks(lists: Record<string, Track[]>): Record<string, Track[]> {
  return Object.fromEntries(Object.entries(lists).map(([id, tracks]) => [id, Array.isArray(tracks) ? tracks.map(repairSavedTrack) : tracks]))
}

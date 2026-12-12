import { deduplicationList, toNewMusicInfo } from '@/utils'
import musicSdk from '@/utils/musicSdk'
import { type PlaylistImportSource } from './songlistImportInput'

export { resolvePlaylistImport } from './songlistImportInput'

const NETEASE_HOST = 'https://music.163.com'
const NETEASE_PREVIEW_LIMIT = 200
const NETEASE_BATCH_SIZE = 100
const NETEASE_ERROR = '暂时无法读取网易云歌单，请检查网络后重试'
const PLAYLIST_UNAVAILABLE = '歌单不存在、未公开或暂时不可访问'

interface NetEaseEntry { id: number | string }
interface NetEaseResponse {
  code?: number
  playlist?: { name?: string, trackCount?: number, trackIds?: unknown[], tracks?: NetEaseEntry[] }
  songs?: NetEaseEntry[]
  privileges?: NetEaseEntry[]
}

const requireActive = (signal: AbortSignal) => {
  if (signal.aborted) throw new Error('已取消导入')
}

const isUnavailable = (code?: number) => code == 401 || code == 403 || code == 404

const readNetEase = async(path: string, signal: AbortSignal): Promise<NetEaseResponse> => {
  requireActive(signal)
  let response: Response
  let body: NetEaseResponse | undefined
  try {
    response = await fetch(`${NETEASE_HOST}${path}`, {
      signal,
      credentials: 'omit',
      headers: { 'User-Agent': 'Mozilla/5.0', Referer: `${NETEASE_HOST}/`, Accept: 'application/json' },
    })
    if (response.ok) body = await response.json() as NetEaseResponse
  } catch {
    requireActive(signal)
    throw new Error(NETEASE_ERROR)
  }
  requireActive(signal)
  if (isUnavailable(response.status) || isUnavailable(body?.code)) throw new Error(PLAYLIST_UNAVAILABLE)
  if (body?.code != 200) throw new Error(NETEASE_ERROR)
  return body
}

const readId = (entry: unknown): string => {
  const id = entry && typeof entry == 'object' && 'id' in entry ? entry.id : entry
  if (typeof id == 'number' && Number.isSafeInteger(id) && id > 0) return String(id)
  return typeof id == 'string' && /^[1-9]\d*$/.test(id) ? id : ''
}

const indexEntries = (items: NetEaseEntry[] | undefined, index: Map<string, NetEaseEntry>) => {
  if (!Array.isArray(items)) return
  for (const item of items) {
    const id = readId(item)
    if (id && typeof item == 'object' && !index.has(id)) index.set(id, item)
  }
}

const loadNetEase = async(id: string, signal: AbortSignal) => {
  // 旧 Linux 转发接口可能拦截匿名请求；公开歌单使用网页详情接口。
  const body = await readNetEase(`/api/v6/playlist/detail?id=${id}&n=${NETEASE_PREVIEW_LIMIT}`, signal)
  const playlist = body.playlist
  if (!playlist || (!Array.isArray(playlist.trackIds) && !Array.isArray(playlist.tracks))) throw new Error(NETEASE_ERROR)

  const tracks = new Map<string, NetEaseEntry>()
  const privileges = new Map<string, NetEaseEntry>()
  indexEntries(playlist.tracks, tracks)
  indexEntries(body.privileges, privileges)

  // 详情可能只返回前几首曲目的资料，trackIds 才记录了完整顺序。
  const ids = Array.isArray(playlist.trackIds) ? playlist.trackIds.map(readId).filter(Boolean) : []
  const order = [...new Set([...ids, ...tracks.keys()])]
  if (typeof playlist.trackCount == 'number' && playlist.trackCount > Math.max(ids.length, order.length)) throw new Error(NETEASE_ERROR)
  const missing = order.filter(songId => !tracks.has(songId))
  for (let start = 0; start < missing.length; start += NETEASE_BATCH_SIZE) {
    const batch = missing.slice(start, start + NETEASE_BATCH_SIZE).map(songId => ({ id: songId }))
    const detail = await readNetEase(`/api/v3/song/detail?c=${encodeURIComponent(JSON.stringify(batch))}`, signal)
    if (!Array.isArray(detail.songs)) throw new Error(NETEASE_ERROR)
    indexEntries(detail.songs, tracks)
    indexEntries(detail.privileges, privileges)
  }

  const orderedTracks = order.flatMap(songId => tracks.get(songId) ?? [])
  return {
    name: playlist.name,
    list: musicSdk.wy.songList.filterListDetail({
      playlist: { tracks: orderedTracks },
      privileges: orderedTracks.map(track => ({ ...privileges.get(readId(track)), id: track.id })),
    }),
  }
}

const loadQQ = async(id: string, signal: AbortSignal) => {
  try {
    const detail = await musicSdk.tx.songList.getListDetail(id, 0, signal)
    return { name: detail.info.name, list: detail.list }
  } catch {
    requireActive(signal)
    throw new Error('暂时无法读取 QQ 音乐歌单，请确认歌单已公开后重试')
  }
}

export const loadPlaylistImport = async(source: PlaylistImportSource, id: string, signal: AbortSignal) => {
  requireActive(signal)
  if (!/^\d+$/.test(id)) throw new Error('无法识别歌单 ID')
  const detail = source == 'wy' ? await loadNetEase(id, signal) : await loadQQ(id, signal)
  requireActive(signal)
  const songs = deduplicationList(detail.list.map(toNewMusicInfo) as LX.Music.MusicInfoOnline[])
  if (!songs.length) throw new Error('该歌单为空，或没有可导入的歌曲')
  const name = typeof detail.name == 'string' ? detail.name.trim() : ''
  return { name: name || `导入歌单 ${id}`, songs }
}

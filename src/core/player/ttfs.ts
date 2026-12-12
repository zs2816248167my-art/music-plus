type TtfsCacheState = 'hit' | 'miss' | 'unknown'

interface TtfsSession {
  key: string
  name: string
  trigger: string
  startedAt: number
  urlResolvedAt: number | null
  firstSoundAt: number | null
  cache: TtfsCacheState
  logged: boolean
}

const sessions = new Map<string, TtfsSession>()
let lastSessionKey = ''

const getMusicKey = (musicInfo: LX.Player.PlayMusic) => {
  const info = 'progress' in musicInfo ? musicInfo.metadata.musicInfo : musicInfo
  return `${info.source}:${info.id}`
}

const getMusicName = (musicInfo: LX.Player.PlayMusic) => {
  const info = 'progress' in musicInfo ? musicInfo.metadata.musicInfo : musicInfo
  return info.name || info.id
}

const getSession = (musicInfo: LX.Player.PlayMusic) => {
  const key = getMusicKey(musicInfo)
  return sessions.get(key) ?? null
}

export const formatTtfs = (session: TtfsSession) => {
  const firstSoundAt = session.firstSoundAt ?? Date.now()
  const total = Math.max(0, firstSoundAt - session.startedAt)
  const url = session.urlResolvedAt == null ? 0 : Math.max(0, session.urlResolvedAt - session.startedAt)
  const native = session.urlResolvedAt == null ? total : Math.max(0, firstSoundAt - session.urlResolvedAt)
  return `[TTFS] ${session.name} | total=${total}ms (url=${url}ms, native=${native}ms, cache=${session.cache})`
}

export const markPlayStart = (musicInfo: LX.Player.PlayMusic, trigger: string) => {
  const key = getMusicKey(musicInfo)
  const session: TtfsSession = {
    key,
    name: getMusicName(musicInfo),
    trigger,
    startedAt: Date.now(),
    urlResolvedAt: null,
    firstSoundAt: null,
    cache: 'unknown',
    logged: false,
  }
  sessions.set(key, session)
  lastSessionKey = key
  return session
}

export const markUrlResolved = (musicInfo: LX.Player.PlayMusic, info?: { cache?: TtfsCacheState }) => {
  const session = getSession(musicInfo)
  if (!session || session.firstSoundAt != null) return
  session.urlResolvedAt = Date.now()
  if (info?.cache) session.cache = info.cache
}

export const markFirstSound = (musicInfo: LX.Player.PlayMusic) => {
  const session = getSession(musicInfo)
  if (!session || session.logged) return
  session.firstSoundAt = Date.now()
  session.logged = true
  console.info(formatTtfs(session))
}

export const getTtfsStats = () => Array.from(sessions.values()).map(session => ({ ...session }))

export const clearTtfs = () => {
  sessions.clear()
  lastSessionKey = ''
}

export const getCurrentTtfsKey = () => lastSessionKey

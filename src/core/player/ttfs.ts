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

const hui_hua_lie_biao = new Map<string, TtfsSession>()
let shang_ci_hui_hua_jian = ''

const huo_qu_ge_qu_jian = (ge_qu_xin_xi: LX.Player.PlayMusic) => {
  const xin_xi = 'progress' in ge_qu_xin_xi ? ge_qu_xin_xi.metadata.musicInfo : ge_qu_xin_xi
  return `${xin_xi.source}:${xin_xi.id}`
}

const huo_qu_ge_qu_ming_cheng = (ge_qu_xin_xi: LX.Player.PlayMusic) => {
  const xin_xi = 'progress' in ge_qu_xin_xi ? ge_qu_xin_xi.metadata.musicInfo : ge_qu_xin_xi
  return xin_xi.name || xin_xi.id
}

const huo_qu_hui_hua = (ge_qu_xin_xi: LX.Player.PlayMusic) => {
  const jian = huo_qu_ge_qu_jian(ge_qu_xin_xi)
  return hui_hua_lie_biao.get(jian) ?? null
}

export const formatTtfs = (hui_hua: TtfsSession) => {
  const shou_ci_sheng_yin_shi_jian = hui_hua.firstSoundAt ?? Date.now()
  const zong_shu = Math.max(0, shou_ci_sheng_yin_shi_jian - hui_hua.startedAt)
  const di_zhi = hui_hua.urlResolvedAt == null ? 0 : Math.max(0, hui_hua.urlResolvedAt - hui_hua.startedAt)
  const yuan_sheng = hui_hua.urlResolvedAt == null ? zong_shu : Math.max(0, shou_ci_sheng_yin_shi_jian - hui_hua.urlResolvedAt)
  return `[TTFS] ${hui_hua.name} | total=${zong_shu}ms (url=${di_zhi}ms, native=${yuan_sheng}ms, cache=${hui_hua.cache})`
}

export const markPlayStart = (ge_qu_xin_xi: LX.Player.PlayMusic, chu_fa: string) => {
  const jian = huo_qu_ge_qu_jian(ge_qu_xin_xi)
  const hui_hua: TtfsSession = {
    key: jian,
    name: huo_qu_ge_qu_ming_cheng(ge_qu_xin_xi),
    trigger: chu_fa,
    startedAt: Date.now(),
    urlResolvedAt: null,
    firstSoundAt: null,
    cache: 'unknown',
    logged: false,
  }
  hui_hua_lie_biao.set(jian, hui_hua)
  shang_ci_hui_hua_jian = jian
  return hui_hua
}

export const markUrlResolved = (ge_qu_xin_xi: LX.Player.PlayMusic, xin_xi?: { cache?: TtfsCacheState }) => {
  const hui_hua = huo_qu_hui_hua(ge_qu_xin_xi)
  if (!hui_hua || hui_hua.firstSoundAt != null) return
  hui_hua.urlResolvedAt = Date.now()
  if (xin_xi?.cache) hui_hua.cache = xin_xi.cache
}

export const markFirstSound = (ge_qu_xin_xi: LX.Player.PlayMusic) => {
  const hui_hua = huo_qu_hui_hua(ge_qu_xin_xi)
  if (!hui_hua || hui_hua.logged) return
  hui_hua.firstSoundAt = Date.now()
  hui_hua.logged = true
  console.info(formatTtfs(hui_hua))
}

export const getTtfsStats = () => Array.from(hui_hua_lie_biao.values()).map(hui_hua => ({ ...hui_hua }))

export const clearTtfs = () => {
  hui_hua_lie_biao.clear()
  shang_ci_hui_hua_jian = ''
}

export const getCurrentTtfsKey = () => shang_ci_hui_hua_jian

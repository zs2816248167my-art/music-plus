export type TtfsCacheState = 'hit' | 'miss' | 'unknown' | 'disk_full' | 'disk_partial' | 'url_hit'

interface TtfsSession {
  playId: number
  key: string
  name: string
  trigger: string
  startedAt: number
  cacheCheckedAt: number | null
  urlResolvedAt: number | null
  nativeSubmittedAt: number | null
  firstSoundAt: number | null
  cache: TtfsCacheState
  logged: boolean
}

const hui_hua_lie_biao = new Map<string, TtfsSession>()
let shang_ci_hui_hua_jian = ''
let bo_fang_hui_hua_xu_hao = 0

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
  if (hui_hua.cacheCheckedAt == null && hui_hua.nativeSubmittedAt == null) {
    return `[TTFS] ${hui_hua.name} | total=${zong_shu}ms (url=${di_zhi}ms, native=${yuan_sheng}ms, cache=${hui_hua.cache})`
  }
  const huan_cun_cha_xun = hui_hua.cacheCheckedAt == null ? 0 : Math.max(0, hui_hua.cacheCheckedAt - hui_hua.startedAt)
  return `[TTFS] ${hui_hua.name} | total=${zong_shu}ms (cacheCheck=${huan_cun_cha_xun}ms, url=${di_zhi}ms, native=${yuan_sheng}ms, cache=${hui_hua.cache}, trigger=${hui_hua.trigger})`
}

export const markPlayStart = (ge_qu_xin_xi: LX.Player.PlayMusic, chu_fa: string, qi_shi_shi_jian = Date.now()) => {
  const jian = huo_qu_ge_qu_jian(ge_qu_xin_xi)
  const hui_hua: TtfsSession = {
    playId: ++bo_fang_hui_hua_xu_hao,
    key: jian,
    name: huo_qu_ge_qu_ming_cheng(ge_qu_xin_xi),
    trigger: chu_fa,
    startedAt: qi_shi_shi_jian,
    cacheCheckedAt: null,
    urlResolvedAt: null,
    nativeSubmittedAt: null,
    firstSoundAt: null,
    cache: 'unknown',
    logged: false,
  }
  hui_hua_lie_biao.set(jian, hui_hua)
  shang_ci_hui_hua_jian = jian
  return hui_hua
}

export const markCacheChecked = (ge_qu_xin_xi: LX.Player.PlayMusic, zhuang_tai?: TtfsCacheState) => {
  const hui_hua = huo_qu_hui_hua(ge_qu_xin_xi)
  if (!hui_hua || hui_hua.firstSoundAt != null) return
  hui_hua.cacheCheckedAt = Date.now()
  if (zhuang_tai) hui_hua.cache = zhuang_tai
}

export const markUrlResolved = (ge_qu_xin_xi: LX.Player.PlayMusic, xin_xi?: { cache?: TtfsCacheState }) => {
  const hui_hua = huo_qu_hui_hua(ge_qu_xin_xi)
  if (!hui_hua || hui_hua.firstSoundAt != null) return
  hui_hua.urlResolvedAt = Date.now()
  if (xin_xi?.cache) hui_hua.cache = xin_xi.cache
}

export const markNativeSubmitted = (ge_qu_xin_xi: LX.Player.PlayMusic) => {
  const hui_hua = huo_qu_hui_hua(ge_qu_xin_xi)
  if (!hui_hua || hui_hua.firstSoundAt != null) return
  hui_hua.nativeSubmittedAt = Date.now()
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
  bo_fang_hui_hua_xu_hao = 0
}

export const getCurrentTtfsKey = () => shang_ci_hui_hua_jian

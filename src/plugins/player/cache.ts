export const MAX_PLAYER_CACHE_SIZE_MIB = 256
export const DEFAULT_PLAYER_CACHE_SIZE_MIB = MAX_PLAYER_CACHE_SIZE_MIB

export const normalizePlayerCacheSize = (da_xiao: number) => {
  if (!Number.isFinite(da_xiao) || da_xiao <= 0) return 0
  return Math.min(Math.trunc(da_xiao), MAX_PLAYER_CACHE_SIZE_MIB)
}

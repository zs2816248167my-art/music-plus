import { NativeModules } from 'react-native'

const { CacheModule } = NativeModules

export const getAppCacheSize = async(): Promise<number> => CacheModule.getAppCacheSize().then((da_xiao: number) => Math.trunc(da_xiao))
export const clearAppCache = CacheModule.clearAppCache as () => Promise<void>

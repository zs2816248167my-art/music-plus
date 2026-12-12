import hotSearchState, { type Source } from '@/store/hotSearch/state'
import hotSearchActions, { type Lists } from '@/store/hotSearch/action'
import musicSdk from '@/utils/musicSdk'
import { MemoryLru } from '@/utils/memoryLru'

const HOT_SEARCH_CACHE_TTL = 180_000
const sourceHotSearchCache = new MemoryLru<Lists[number]>(80, HOT_SEARCH_CACHE_TTL)
const allHotSearchCache = new MemoryLru<Lists>(80, HOT_SEARCH_CACHE_TTL)

const loadSource = async(source: LX.OnlineSource): Promise<Lists[number]> => {
  const cached = hotSearchState.sourceList[source]
  if (cached?.length) return Promise.resolve({ source, list: cached })
  const cacheKey = `hot:${source}`
  return sourceHotSearchCache.getOrLoad(cacheKey, async() => {
    const getList = musicSdk[source]?.hotSearch?.getList
    if (!getList) return { source, list: [] }
    try {
      const res = await getList.call(musicSdk[source].hotSearch)
      return { source, list: Array.isArray(res?.list) ? res.list : [] }
    } catch (error) {
      console.log(error)
      return { source, list: [] }
    }
  })
}

export const getList = async(source: Source): Promise<string[]> => {
  if (source == 'all') {
    const cacheKey = `hot:all:${hotSearchState.sources.filter(item => item != 'all').join(',')}`
    const results = await allHotSearchCache.getOrLoad(cacheKey, async() => Promise.all(
      hotSearchState.sources
        .filter((item): item is LX.OnlineSource => item != 'all')
        .map(loadSource),
    ))
    return hotSearchActions.setList(source, results)
  }
  const cached = hotSearchState.sourceList[source]
  if (cached?.length) return cached
  const result = await loadSource(source)
  return hotSearchActions.setList(source, result.list)
}


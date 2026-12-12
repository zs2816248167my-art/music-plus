import searchSonglistState, { type Source, type ListInfoItem } from '@/store/search/songlist/state'
import searchSonglistActions, { type SearchResult } from '@/store/search/songlist/action'
import musicSdk from '@/utils/musicSdk'
import { MemoryLru } from '@/utils/memoryLru'

const SEARCH_CACHE_TTL = 180_000
const SEARCH_SOURCE_TIMEOUT = 2_500
const searchCache = new MemoryLru<SearchResult | SearchResult[]>(80, SEARCH_CACHE_TTL)

export const setSource: typeof searchSonglistActions['setSource'] = (source) => {
  searchSonglistActions.setSource(source)
}
export const setSearchText: typeof searchSonglistActions['setSearchText'] = (text) => {
  searchSonglistActions.setSearchText(text)
}
const setListInfo: typeof searchSonglistActions['setListInfo'] = (result, page, text) => {
  return searchSonglistActions.setListInfo(result, page, text)
}

export const clearListInfo: typeof searchSonglistActions['clearListInfo'] = (source) => {
  searchSonglistActions.clearListInfo(source)
}

const emptyResult = (source: LX.OnlineSource, limit: number): SearchResult => ({
  list: [],
  total: 0,
  limit,
  source,
})

const loadSource = async(source: LX.OnlineSource, text: string, page: number, limit: number, swallowError = false) => {
  const request = (musicSdk[source]?.songList.search(text, page, limit) as Promise<SearchResult>) ?? Promise.reject(new Error('source not found: ' + source))
  return swallowError
    ? request.catch((error: unknown) => {
      console.log(error)
      return emptyResult(source, limit)
    })
    : request
}

const withSoftTimeout = async <T>(request: Promise<T>, timeout: number, fallback: T) => new Promise<T>(resolve => {
  let settled = false
  const timer = setTimeout(() => {
    if (settled) return
    settled = true
    resolve(fallback)
  }, timeout)
  request.then(value => {
    if (settled) return
    settled = true
    clearTimeout(timer)
    resolve(value)
  }).catch(() => {
    if (settled) return
    settled = true
    clearTimeout(timer)
    resolve(fallback)
  })
})

export const search = async(text: string, page: number, sourceId: Source): Promise<ListInfoItem[]> => {
  const listInfo = searchSonglistState.listInfos[sourceId]!
  const key = `${page}__${sourceId}__${text}`
  if (listInfo.key == key && listInfo.list.length) return listInfo.list
  if (sourceId == 'all') {
    listInfo.key = key
    const limit = searchSonglistState.listInfos.all.limit
    const cacheKey = `songlist:all:${page}:${text}:${limit}`
    const results = await searchCache.getOrLoad(cacheKey, async() => {
      const received = new Map<LX.OnlineSource, SearchResult>()
      const sources = searchSonglistState.sources.filter((source): source is LX.OnlineSource => source != 'all' && !(page > 1 && page > (searchSonglistState.maxPages[source] ?? 0)))
      const updateVisibleList = () => {
        if (key != listInfo.key || !received.size) return
        setSearchText(text)
        setSource(sourceId)
        setListInfo([...received.values()], page, text)
      }
      const tasks = sources.map(async source => withSoftTimeout(
        loadSource(source, text, page, limit, true),
        SEARCH_SOURCE_TIMEOUT,
        emptyResult(source, limit),
      ).then(result => {
        if (key == listInfo.key) {
          received.set(source, result)
          updateVisibleList()
        }
        return result
      }))
      return Promise.all(tasks)
    })
    if (key != listInfo.key) return []
    setSearchText(text)
    setSource(sourceId)
    return setListInfo(results as SearchResult[], page, text)
  } else {
    listInfo.key = key
    const cacheKey = `songlist:${sourceId}:${page}:${text}:${listInfo.limit}`
    return searchCache.getOrLoad(cacheKey, async() => loadSource(sourceId, text, page, listInfo.limit)).then(data => {
      if (key != listInfo.key) return []
      return setListInfo(data as SearchResult, page, text)
    }).catch((err: unknown) => {
      if (listInfo.list.length && page == 1) clearListInfo(sourceId)
      throw err
    })
  }
}


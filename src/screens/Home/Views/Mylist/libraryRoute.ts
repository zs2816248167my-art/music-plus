import { DeviceEventEmitter } from 'react-native'

export const LIBRARY_ROUTE_EVENT = 'LXLibraryRoute'
type LibraryRoute = 'recent'
let deng_dai_zhong_bian_liang_route: LibraryRoute | null = null

export const requestLibraryRoute = (bian_liang_route_2: LibraryRoute) => {
  deng_dai_zhong_bian_liang_route = bian_liang_route_2
  DeviceEventEmitter.emit(LIBRARY_ROUTE_EVENT)
}

export const consumeLibraryRoute = () => {
  const bian_liang_route = deng_dai_zhong_bian_liang_route
  deng_dai_zhong_bian_liang_route = null
  return bian_liang_route
}

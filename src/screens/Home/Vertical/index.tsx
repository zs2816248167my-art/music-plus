import Content from './Content'
import PlayerBar from '@/components/player/PlayerBar'
import BottomNav from './BottomNav'
import { useEffect } from 'react'
import { AppState, DeviceEventEmitter, NativeModules } from 'react-native'
import { setNavActiveId } from '@/core/common'
import commonState from '@/store/common/state'
import { pop } from '@/navigation'
import { requestLibraryRoute } from '../Views/Mylist/libraryRoute'

interface VinylNavigationBridge { consumeRoute: () => Promise<string | null> }

export default () => {
  useEffect(() => {
    const bian_liang_bridge = NativeModules.LXVinylNavigation as VinylNavigationBridge | undefined
    let yi_gua_zai = true
    const bian_liang_consume = () => {
      void bian_liang_bridge?.consumeRoute().then(bian_liang_route => {
        if (!yi_gua_zai || !bian_liang_route) return
        if (bian_liang_route == 'nav_love_recent') {
          requestLibraryRoute('recent')
          setNavActiveId('nav_love')
        } else if (bian_liang_route == 'nav_search' || bian_liang_route == 'nav_songlist' || bian_liang_route == 'nav_report' || bian_liang_route == 'nav_love' || bian_liang_route == 'nav_setting') {
          setNavActiveId(bian_liang_route)
        }
        const xiang_qing_biao_shi = commonState.componentIds.playDetail
        if (xiang_qing_biao_shi) void pop(xiang_qing_biao_shi)
      })
    }
    const qing_qiu = DeviceEventEmitter.addListener('LXVinylNavigate', bian_liang_consume)
    const bian_liang_lifecycle = AppState.addEventListener('change', zhuang_tai => { if (zhuang_tai == 'active') bian_liang_consume() })
    bian_liang_consume()
    return () => { yi_gua_zai = false; qing_qiu.remove(); bian_liang_lifecycle.remove() }
  }, [])
  return (
    <>
      <Content />
      <PlayerBar isHome />
      <BottomNav />
    </>
  )
}

import { useEffect, useMemo, useState } from 'react'
import Search from '../Views/Search'
import SongList from '../Views/SongList'
import Mylist from '../Views/Mylist'
import Leaderboard from '../Views/Leaderboard'
import Setting from '../Views/Setting'
import Report from '../Views/Report'
import commonState, { type InitState as CommonState } from '@/store/common/state'
import SceneTransition from '@/components/common/SceneTransition'


const Main = () => {
  const [biao_shi_2, ji_he_biao_shi] = useState(commonState.navActiveId)

  useEffect(() => {
    global.lx.homePagerIdle = true
    const chu_li_geng_xin = (biao_shi: CommonState['navActiveId']) => {
      requestAnimationFrame(() => {
        ji_he_biao_shi(biao_shi)
      })
    }
    global.state_event.on('navActiveIdUpdated', chu_li_geng_xin)
    return () => {
      global.state_event.off('navActiveIdUpdated', chu_li_geng_xin)
    }
  }, [])

  const zu_jian = useMemo(() => {
    switch (biao_shi_2) {
      case 'nav_songlist': return <SongList />
      case 'nav_top': return <Leaderboard />
      case 'nav_report': return <Report />
      case 'nav_love': return <Mylist />
      case 'nav_setting': return <Setting />
      case 'nav_search':
      default: return <Search />
    }
  }, [biao_shi_2])

  return <SceneTransition sceneKey={biao_shi_2} direction="fade">{zu_jian}</SceneTransition>
}


export default Main


import { forwardRef, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from 'react'

import Basic from './settings/Basic'
import Player from './settings/Player'
import LyricDesktop from './settings/LyricDesktop'
import Search from './settings/Search'
import List from './settings/List'
import Sync from './settings/Sync'
import Backup from './settings/Backup'
import Other from './settings/Other'
import AccountSync from './settings/AccountSync'
import SceneTransition from '@/components/common/SceneTransition'

export const SETTING_SCREENS = [
  'basic',
  'player',
  'lyric_desktop',
  'search',
  'list',
  'sync',
  'account_sync',
  'backup',
  'other',
] as const

export type SettingScreenIds = typeof SETTING_SCREENS[number]

// interface MainProps {
//   onUpdateActiveId: (id: string) => void
// }
export interface MainType {
  setActiveId: (id: SettingScreenIds) => void
}

const Main = forwardRef<MainType, {}>((shu_xing, yin_yong) => {
  const [biao_shi_2, ji_he_biao_shi] = useState(global.lx.settingActiveId)
  const shang_yi_biao_shi = useRef(biao_shi_2)
  const bian_liang_direction = SETTING_SCREENS.indexOf(biao_shi_2) < SETTING_SCREENS.indexOf(shang_yi_biao_shi.current)
    ? 'horizontal-reverse'
    : 'horizontal'

  useLayoutEffect(() => {
    shang_yi_biao_shi.current = biao_shi_2
  }, [biao_shi_2])

  useImperativeHandle(yin_yong, () => ({
    setActiveId(biao_shi) {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          ji_he_biao_shi(biao_shi)
        })
      })
    },
  }))

  const zu_jian = useMemo(() => {
    switch (biao_shi_2) {
      case 'player': return <Player />
      case 'lyric_desktop': return <LyricDesktop />
      case 'search': return <Search />
      case 'list': return <List />
      case 'sync': return <Sync />
      case 'account_sync': return <AccountSync />
      case 'backup': return <Backup />
      case 'other': return <Other />
      case 'basic':
      default: return <Basic />
    }
  }, [biao_shi_2])

  return <SceneTransition sceneKey={biao_shi_2} direction={bian_liang_direction}>{zu_jian}</SceneTransition>
})


export default Main


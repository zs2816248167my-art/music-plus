import { useEffect } from 'react'
import { useHorizontalMode } from '@/utils/hooks'
import PageContent from '@/components/PageContent'
import { setComponentId } from '@/core/common'
import { COMPONENT_IDS } from '@/config/constant'
import Vertical from './Vertical'
import Horizontal from './Horizontal'
import { navigations } from '@/navigation'
import settingState from '@/store/setting/state'
import PlaybackQueue from '@/components/player/PlaybackQueue'
import PlayerTools from '@/components/player/PlayerTools'
import { startRecentTracking } from '@/core/music/library'
import { startHomeWidgetArtworkSync } from '@/core/music/homeWidget'


interface Props {
  componentId: string
}


export default ({ componentId: zu_jian_biao_shi }: Props) => {
  const shi_fou_heng_xiang_mo_shi = useHorizontalMode()
  useEffect(startRecentTracking, [])
  useEffect(startHomeWidgetArtworkSync, [])
  useEffect(() => {
    setComponentId(COMPONENT_IDS.home, zu_jian_biao_shi)
    // eslint-disable-next-line react-hooks/exhaustive-deps

    if (settingState.setting['player.startupPushPlayDetailScreen']) {
      navigations.pushPlayDetailScreen(zu_jian_biao_shi, true)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <PageContent>
      <PlaybackQueue />
      <PlayerTools />
      {
        shi_fou_heng_xiang_mo_shi
          ? <Horizontal />
          : <Vertical />
      }
    </PageContent>
  )
}

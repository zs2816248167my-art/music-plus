import { useEffect, useRef } from 'react'

import MusicList, { type MusicListType } from './MusicList'
import PageContent from '@/components/PageContent'
import StatusBar from '@/components/common/StatusBar'
import { setComponentId } from '@/core/common'
import { COMPONENT_IDS } from '@/config/constant'
import { type ListInfoItem } from '@/store/songlist/state'
import PlayerBar from '@/components/player/PlayerBar'
import { ListInfoContext } from './state'


export default ({ componentId: zu_jian_biao_shi, info: xin_xi }: { componentId: string, info: ListInfoItem }) => {
  const yin_yue_lie_biao_yin_yong = useRef<MusicListType>(null)
  const shi_fou_yi_xie_zai_yin_yong = useRef(false)

  useEffect(() => {
    setComponentId(COMPONENT_IDS.songlistDetail, zu_jian_biao_shi)

    shi_fou_yi_xie_zai_yin_yong.current = false

    yin_yue_lie_biao_yin_yong.current?.loadList(xin_xi.source, xin_xi.id)


    return () => {
      shi_fou_yi_xie_zai_yin_yong.current = true
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])


  return (
    <PageContent>
      <StatusBar />
      <ListInfoContext.Provider value={xin_xi}>
        <MusicList ref={yin_yue_lie_biao_yin_yong} componentId={zu_jian_biao_shi} />
      </ListInfoContext.Provider>
      <PlayerBar />
    </PageContent>
  )
}

// const styles = createStyle({
//   container: {
//     width: '100%',
//     flex: 1,
//     flexDirection: 'row',
//     borderTopWidth: BorderWidths.normal,
//   },
//   content: {
//     flex: 1,
//   },
// })

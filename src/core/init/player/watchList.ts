import { playNext } from '@/core/player/player'
import { updatePlayIndex } from '@/core/player/playInfo'
import { throttleBackgroundTimer } from '@/utils/tools'
import playerState from '@/store/player/state'

const yi_bian_geng_lie_biao_shi_zu = new Set<string | null>()

export default () => {
  const jie_liu_lie_biao_bian_geng = throttleBackgroundTimer(() => {
    const shi_fou_tiao_guo = !yi_bian_geng_lie_biao_shi_zu.has(playerState.playInfo.playerListId) && !yi_bian_geng_lie_biao_shi_zu.has(playerState.playMusicInfo.listId)
    yi_bian_geng_lie_biao_shi_zu.clear()
    if (shi_fou_tiao_guo) return

    const { playIndex: bo_fang_suo_yin } = updatePlayIndex()
    if (bo_fang_suo_yin < 0) { // 歌曲被移除
      // if (global.lx.isPlayedStop) {
      //   stop()
      //   setTimeout(() => {
      //     setPlayMusicInfo(null, null)
      //   })
      // } else
      if (!playerState.playMusicInfo.isTempPlay) {
        // console.log('current music removed')
        void playNext(true)
      }
    }
  })

  const chu_li_lie_biao_bian_geng = (lie_biao_shi_zu: string[]) => {
    for (const biao_shi of lie_biao_shi_zu) {
      yi_bian_geng_lie_biao_shi_zu.add(biao_shi)
    }
    jie_liu_lie_biao_bian_geng()
  }

  const chu_li_xia_zai_lie_biao_bian_geng = () => {
    chu_li_lie_biao_bian_geng(['download'])
  }

  global.app_event.on('myListMusicUpdate', chu_li_lie_biao_bian_geng)
  global.app_event.on('downloadListUpdate', chu_li_xia_zai_lie_biao_bian_geng)
}

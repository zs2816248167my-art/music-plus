import { getPlayInfo } from '@/utils/data'
import { getListMusics } from '@/core/list'
import { playList, play } from '@/core/player/player'


export default async(she_zhi: LX.AppSetting) => {
  const xin_xi = await getPlayInfo()
  global.lx.restorePlayInfo = null
  if (!xin_xi?.listId || xin_xi.index < 0) return

  const lie_biao = await getListMusics(xin_xi.listId)
  if (!lie_biao[xin_xi.index]) return
  global.lx.restorePlayInfo = xin_xi

  await playList(xin_xi.listId, xin_xi.index)

  if (she_zhi['player.startupAutoPlay']) setTimeout(play)


  // if (!info.list || !info.list[info.index]) {
  //   const info2 = { ...info }
  //   if (info2.list) {
  //     info2.music = info2.list[info2.index]?.name
  //     info2.list = info2.list.length
  //   }
  //   toast('恢复播放数据失败，请去错误日志查看', 'long')
  //   log.warn('Restore Play Info failed: ', JSON.stringify(info2, null, 2))

  //   return
  // }

  // let setting = store.getState().common.setting
  // global.restorePlayInfo = {
  //   info,
  //   startupAutoPlay: setting.startupAutoPlay,
  // }

  // store.dispatch(playerAction.setList({
  //   list: {
  //     list: info.list,
  //     id: info.listId,
  //   },
  //   index: info.index,
  // }))
}

import { addDislikeInfo, clearDislikeInfo, overwirteDislikeInfo } from '@/utils/dislikeManage'
import Event from './Event'
import { saveDislikeListRules } from '@/utils/data'
import { setDislikeInfo } from '@/core/dislikeList'

const geng_xin_lie_biao = async(bu_xi_huan_xin_xi_4: LX.Dislike.DislikeInfo) => {
  await saveDislikeListRules(bu_xi_huan_xin_xi_4.rules)
  setDislikeInfo(bu_xi_huan_xin_xi_4)
}

export class DislikeEvent extends Event {
  dislike_changed() {
    this.emit('dislike_changed')
  }

  /**
   * 覆盖整个列表数据
   * @param bu_xi_huan_shu_ju 列表数据
   * @param shi_fou_yuan_cheng_3 是否属于远程操作
   */
  async dislike_data_overwrite(bu_xi_huan_shu_ju: LX.Dislike.DislikeRules, shi_fou_yuan_cheng_3: boolean = false) {
    const bu_xi_huan_xin_xi_3 = await overwirteDislikeInfo(bu_xi_huan_shu_ju)
    await geng_xin_lie_biao(bu_xi_huan_xin_xi_3)
    this.emit('dislike_data_overwrite', bu_xi_huan_shu_ju, shi_fou_yuan_cheng_3)
    this.dislike_changed()
  }

  /**
   * 批量添加歌曲到列表
   * @param dislikeId 列表id
   * @param musicInfos 添加的歌曲信息
   * @param addMusicLocationType 添加在到列表的位置
   * @param shi_fou_yuan_cheng_2 是否属于远程操作
   */
  async dislike_music_add(yin_yue_xin_xi: LX.Dislike.DislikeMusicInfo[], shi_fou_yuan_cheng_2: boolean = false) {
    const bu_xi_huan_xin_xi_2 = await addDislikeInfo(yin_yue_xin_xi)
    await geng_xin_lie_biao(bu_xi_huan_xin_xi_2)
    this.emit('dislike_music_add', yin_yue_xin_xi, shi_fou_yuan_cheng_2)
    this.dislike_changed()
  }

  /**
   * 清空列表内的歌曲
   * @param ids 列表Id
   * @param shi_fou_yuan_cheng 是否属于远程操作
   */
  async dislike_music_clear(shi_fou_yuan_cheng: boolean = false) {
    const bu_xi_huan_xin_xi = await clearDislikeInfo()
    await geng_xin_lie_biao(bu_xi_huan_xin_xi)
    this.emit('dislike_music_clear', shi_fou_yuan_cheng)
    this.dislike_changed()
  }
}


type EventMethods = Omit<EventType, keyof Event>


declare class EventType extends DislikeEvent {
  on<K extends keyof EventMethods>(event: K, listener: EventMethods[K]): any
  off<K extends keyof EventMethods>(event: K, listener: EventMethods[K]): any
}

export type DislikeEventTypes = Omit<EventType, keyof Omit<Event, 'on' | 'off'>>
export const createDislikeEventHub = (): DislikeEventTypes => {
  return new DislikeEvent()
}


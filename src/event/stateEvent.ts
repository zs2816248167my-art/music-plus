import Event from './Event'
import type { InitState as CommonState } from '@/store/common/state'
import type { InitState as ListState } from '@/store/list/state'
import type { InitState as PlayerState } from '@/store/player/state'
import type { InitState as VersionState } from '@/store/version/state'
import { type I18n } from '@/lang'


// {
//   // sync: {
//   //   send_action_list: 'send_action_list',
//   //   handle_action_list: 'handle_action_list',
//   //   send_sync_list: 'send_sync_list',
//   //   handle_sync_list: 'handle_sync_list',
//   // },
// }

export class StateEvent extends Event {
  accountSyncUpdated() { this.emit('accountSyncUpdated') }
  configUpdated(jian_ming_zu: Array<keyof LX.AppSetting>, she_zhi: Partial<LX.AppSetting>) {
    this.emit('configUpdated', jian_ming_zu, she_zhi)
  }

  languageChanged(di_qu: I18n['locale']) {
    this.emit('languageChanged', di_qu)
  }

  fontSizeUpdated(da_xiao_2: number) {
    this.emit('fontSizeUpdated', da_xiao_2)
  }

  statusbarHeightUpdated(da_xiao: number) {
    this.emit('statusbarHeightUpdated', da_xiao)
  }

  apiSourceUpdated(lai_yuan: LX.AppSetting['common.apiSource']) {
    this.emit('apiSourceUpdated', lai_yuan)
  }

  themeUpdated(zhu_ti: LX.ActiveTheme) {
    this.emit('themeUpdated', zhu_ti)
  }

  bgPicUpdated(bei_jing_tu_pian: string | null) {
    this.emit('bgPicUpdated', bei_jing_tu_pian)
  }

  playerMusicInfoChanged(yin_yue_xin_xi: PlayerState['musicInfo']) {
    this.emit('playerMusicInfoChanged', yin_yue_xin_xi)
  }

  playMusicInfoChanged(bo_fang_yin_yue_xin_xi: PlayerState['playMusicInfo']) {
    this.emit('playMusicInfoChanged', bo_fang_yin_yue_xin_xi)
  }

  playInfoChanged(bo_fang_xin_xi: PlayerState['playInfo']) {
    this.emit('playInfoChanged', bo_fang_xin_xi)
  }

  playStateTextChanged(wen_ben: PlayerState['statusText']) {
    this.emit('playStateTextChanged', wen_ben)
  }

  playStateChanged(zhuang_tai_2: PlayerState['isPlay']) {
    this.emit('playStateChanged', zhuang_tai_2)
  }

  playProgressChanged(jin_du_2: PlayerState['progress']) {
    this.emit('playProgressChanged', jin_du_2)
  }

  playPlayedListChanged(yi_bo_fang_lie_biao: PlayerState['playedList']) {
    this.emit('playPlayedListChanged', yi_bo_fang_lie_biao)
  }

  playTempPlayListChanged(lin_shi_bo_fang_lie_biao: PlayerState['tempPlayList']) {
    this.emit('playTempPlayListChanged', lin_shi_bo_fang_lie_biao)
  }

  /**
   * 我的列表更新
   */
  mylistUpdated(lie_biao_zu: Array<LX.List.MyDefaultListInfo | LX.List.MyLoveListInfo | LX.List.UserListInfo>) {
    this.emit('mylistUpdated', lie_biao_zu)
  }

  /**
   * 我的列表切换
   */
  mylistToggled(biao_shi_2: string) {
    this.emit('mylistToggled', biao_shi_2)
  }

  fetchingListStatusUpdated(la_qu_zhong_lie_biao_zhuang_tai: ListState['fetchingListStatus']) {
    this.emit('fetchingListStatusUpdated', la_qu_zhong_lie_biao_zhuang_tai)
  }

  syncStatusUpdated(zhuang_tai: LX.Sync.Status) {
    this.emit('syncStatusUpdated', zhuang_tai)
  }

  versionInfoUpdated(xin_xi: VersionState['versionInfo']) {
    this.emit('versionInfoUpdated', xin_xi)
  }

  versionInfoIgnoreVersionUpdated(ban_ben: VersionState['ignoreVersion']) {
    this.emit('versionInfoIgnoreVersionUpdated', ban_ben)
  }

  versionDownloadProgressUpdated(jin_du: VersionState['progress']) {
    this.emit('versionDownloadProgressUpdated', jin_du)
  }

  componentIdsUpdated(biao_shi_zu: CommonState['componentIds']) {
    this.emit('componentIdsUpdated', biao_shi_zu)
  }

  navActiveIdUpdated(biao_shi: CommonState['navActiveId']) {
    this.emit('navActiveIdUpdated', biao_shi)
  }

  sourceNamesUpdated(ming_cheng_zu: CommonState['sourceNames']) {
    this.emit('sourceNamesUpdated', ming_cheng_zu)
  }
}


type EventMethods = Omit<EventType, keyof Event>


declare class EventType extends StateEvent {
  on<K extends keyof EventMethods>(event: K, listener: EventMethods[K]): any
  off<K extends keyof EventMethods>(event: K, listener: EventMethods[K]): any
}

export type StateEventTypes = Omit<EventType, keyof Omit<Event, 'on' | 'off'>>
export const createStateEventHub = (): StateEventTypes => {
  return new StateEvent()
}

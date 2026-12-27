import { setNavActiveId } from '@/core/common'
import Event from './Event'
import commonState from '@/store/common/state'
import { type Source as SonglistSource } from '@/store/songlist/state'
import { type SearchType } from '@/store/search/state'


// {
//   // sync: {
//   //   send_action_list: 'send_action_list',
//   //   handle_action_list: 'handle_action_list',
//   //   send_sync_list: 'send_sync_list',
//   //   handle_sync_list: 'handle_sync_list',
//   // },
// }

export class AppEvent extends Event {
  // configUpdate() {
  //   this.emit('configUpdate')
  // }

  focus() {
    this.emit('focus')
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
    this.emit('listToggled', biao_shi_2)
  }

  /**
   * 音乐信息切换
   */
  musicToggled() {
    this.emit('musicToggled')
  }

  /**
   * 手动改变进度
   * @param jin_du 进度
   */
  setProgress(jin_du: number, zui_da_bo_fang_shi_jian?: number) {
    this.emit('setProgress', jin_du, zui_da_bo_fang_shi_jian)
  }

  seekLyric(wei_zhi_2: number) {
    this.emit('seekLyric', wei_zhi_2)
  }

  seekCompleted(wei_zhi: number) {
    this.emit('seekCompleted', wei_zhi)
  }

  /**
   * 设置音量大小
   * @param yin_liang 音量大小
   */
  setVolume(yin_liang: number) {
    this.emit('setVolume', yin_liang)
  }

  /**
   * 设置是否静音
   * @param shi_fou_jing_yin 是否静音
   */
  setVolumeIsMute(shi_fou_jing_yin: boolean) {
    this.emit('setVolumeIsMute', shi_fou_jing_yin)
  }

  // 播放器事件
  play() {
    this.emit('play')
  }

  pause() {
    this.emit('pause')
  }

  stop() {
    this.emit('stop')
  }

  error() {
    this.emit('error')
  }

  // 播放器原始事件
  playerPlaying() {
    this.emit('playerPlaying')
  }

  playerPause() {
    this.emit('playerPause')
  }

  // playerStop() {
  //   this.emit('playerStop')
  // }

  playerEnded() {
    this.emit('playerEnded')
  }

  playerError() {
    this.emit('playerError')
  }

  // playerLoadeddata() {
  //   this.emit('playerLoadeddata')
  // }

  playerLoadstart() {
    this.emit('playerLoadstart')
  }

  // playerCanplay() {
  //   this.emit('playerCanplay')
  // }

  playerEmptied() {
    this.emit('playerEmptied')
  }

  playerWaiting() {
    this.emit('playerWaiting')
  }


  // 更新图片事件
  picUpdated() {
    this.emit('picUpdated')
  }

  // 更新歌词事件
  lyricUpdated() {
    this.emit('lyricUpdated')
  }

  // 更新歌词偏移
  lyricOffsetUpdate() {
    this.emit('lyricOffsetUpdate')
  }

  // 我的列表内歌曲改变事件
  myListMusicUpdate(biao_shi_zu: string[]) {
    if (!biao_shi_zu.length) return
    this.emit('myListMusicUpdate', biao_shi_zu)
  }

  // 下载列表改变事件
  downloadListUpdate() {
    this.emit('downloadListUpdate')
  }

  // 列表里的音乐信息改变事件
  musicInfoUpdate(yin_yue_xin_xi: LX.Music.MusicInfo) {
    this.emit('musicInfoUpdate', yin_yue_xin_xi)
  }

  changeMenuVisible(ke_jian_2: boolean) {
    this.emit('changeMenuVisible', ke_jian_2)
  }

  /**
   * 搜索类型改变事件
   * @param lei_xing
   */
  searchTypeChanged(lei_xing: SearchType) {
    this.emit('searchTypeChanged', lei_xing)
  }

  jumpListPosition() {
    if (commonState.navActiveId == 'nav_love') {
      this.emit('jumpListPosition')
    } else {
      global.lx.jumpMyListPosition = true
      setNavActiveId('nav_love')
      setTimeout(() => {
        this.emit('jumpListPosition')
      }, 200)
    }
  }

  changeLoveListVisible(ke_jian: boolean) {
    this.emit('changeLoveListVisible', ke_jian)
  }

  showSonglistTagList(lai_yuan: SonglistSource, ji_huo_biao_shi: string) {
    this.emit('showSonglistTagList', lai_yuan, ji_huo_biao_shi)
  }

  hideSonglistTagList() {
    this.emit('hideSonglistTagList')
  }

  songlistTagInfoChange(ming_cheng: string, biao_shi: string) {
    this.emit('songlistTagInfoChange', ming_cheng, biao_shi)
  }

  selectSyncMode(mo_shi: LX.Sync.ModeType) {
    this.emit('selectSyncMode', mo_shi)
  }
}


type EventMethods = Omit<EventType, keyof Event>


declare class EventType extends AppEvent {
  on<K extends keyof EventMethods>(event: K, listener: EventMethods[K]): any
  off<K extends keyof EventMethods>(event: K, listener: EventMethods[K]): any
}

export type AppEventTypes = Omit<EventType, keyof Omit<Event, 'on' | 'off'>>
export const createAppEventHub = (): AppEventTypes => {
  return new AppEvent()
}

import { initSetting } from '@/core/common'
import registerPlaybackService from '@/plugins/player/service'
import initTheme from './theme'
import initI18n from './i18n'
import initUserApi from './userApi'
import initPlayer from './player'
import dataInit from './dataInit'
import initSync from './sync'
import initCommonState from './common'
import { initDeeplink } from './deeplink'
import { setApiSource } from '@/core/apiSource'
import commonActions from '@/store/common/action'
import { startAutoUpdateCheck } from '@/core/version'
import { startAutoListSync } from '@/core/autoListSync'
import { bootLog } from '@/utils/bootLog'
import { initAccountSync } from '@/core/accountSync'
import { preinitPlayer } from '@/plugins/player'

let isFirstPush = true
let playerInitSetting: LX.AppSetting | null = null
const handlePushedHomeScreen = async() => {
  if (!isFirstPush) return
  isFirstPush = false
  startAutoUpdateCheck()
  startAutoListSync()
  void initAccountSync()
  if (playerInitSetting) {
    void preinitPlayer({
      volume: playerInitSetting['player.volume'],
      playRate: playerInitSetting['player.playbackRate'],
      cacheSize: playerInitSetting['player.cacheSize'] ? parseInt(playerInitSetting['player.cacheSize']) : 0,
      isHandleAudioFocus: playerInitSetting['player.isHandleAudioFocus'],
      isEnableAudioOffload: playerInitSetting['player.isEnableAudioOffload'],
    }).catch(error => {
      console.warn('Background player preinit failed', error)
    })
  }
  await initDeeplink()
}

let isInited = false
export default async() => {
  if (isInited) return handlePushedHomeScreen
  bootLog('Initing...')
  commonActions.setFontSize(global.lx.fontSize)
  bootLog('Font size changed.')
  const setting = await initSetting()
  playerInitSetting = setting
  bootLog('Setting inited.')
  // console.log(setting)

  const themePromise = initTheme(setting)
  const i18nPromise = initI18n(setting)
  await Promise.all([themePromise, i18nPromise])
  bootLog('Theme inited.')
  bootLog('I18n inited.')

  await initUserApi(setting)
  bootLog('User Api inited.')

  setApiSource(setting['common.apiSource'])
  bootLog('Api inited.')

  registerPlaybackService()
  bootLog('Playback Service Registered.')
  const dataPromise = dataInit(setting)
  const commonStatePromise = initCommonState(setting)
  await dataPromise
  bootLog('Data inited.')
  await commonStatePromise
  bootLog('Common State inited.')
  await initPlayer(setting)
  bootLog('Player inited.')

  void initSync(setting)
  bootLog('Sync inited.')

  // syncSetting()

  isInited ||= true

  return handlePushedHomeScreen
}

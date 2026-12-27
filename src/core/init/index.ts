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

let shi_fou_shou_ge_tui_ru = true
let bo_fang_qi_chu_shi_hua_she_zhi: LX.AppSetting | null = null
const chu_li_yi_tui_ru_bian_liang_home_ye_mian = async() => {
  if (!shi_fou_shou_ge_tui_ru) return
  shi_fou_shou_ge_tui_ru = false
  startAutoUpdateCheck()
  startAutoListSync()
  void initAccountSync()
  if (bo_fang_qi_chu_shi_hua_she_zhi) {
    void preinitPlayer({
      volume: bo_fang_qi_chu_shi_hua_she_zhi['player.volume'],
      playRate: bo_fang_qi_chu_shi_hua_she_zhi['player.playbackRate'],
      cacheSize: bo_fang_qi_chu_shi_hua_she_zhi['player.cacheSize'] ? parseInt(bo_fang_qi_chu_shi_hua_she_zhi['player.cacheSize']) : 0,
      isHandleAudioFocus: bo_fang_qi_chu_shi_hua_she_zhi['player.isHandleAudioFocus'],
      isEnableAudioOffload: bo_fang_qi_chu_shi_hua_she_zhi['player.isEnableAudioOffload'],
    }).catch(cuo_wu => {
      console.warn('Background player preinit failed', cuo_wu)
    })
  }
  await initDeeplink()
}

let shi_fou_yi_chu_shi_hua = false
export default async() => {
  if (shi_fou_yi_chu_shi_hua) return chu_li_yi_tui_ru_bian_liang_home_ye_mian
  bootLog('Initing...')
  commonActions.setFontSize(global.lx.fontSize)
  bootLog('Font size changed.')
  const she_zhi = await initSetting()
  bo_fang_qi_chu_shi_hua_she_zhi = she_zhi
  bootLog('Setting inited.')
  // console.log(setting)

  const zhu_ti_cheng_nuo = initTheme(she_zhi)
  const bian_liang_i18n_cheng_nuo = initI18n(she_zhi)
  await Promise.all([zhu_ti_cheng_nuo, bian_liang_i18n_cheng_nuo])
  bootLog('Theme inited.')
  bootLog('I18n inited.')

  await initUserApi(she_zhi)
  bootLog('User Api inited.')

  setApiSource(she_zhi['common.apiSource'])
  bootLog('Api inited.')

  registerPlaybackService()
  bootLog('Playback Service Registered.')
  const shu_ju_cheng_nuo = dataInit(she_zhi)
  const bian_liang_common_zhuang_tai_cheng_nuo = initCommonState(she_zhi)
  await shu_ju_cheng_nuo
  bootLog('Data inited.')
  await bian_liang_common_zhuang_tai_cheng_nuo
  bootLog('Common State inited.')
  await initPlayer(she_zhi)
  bootLog('Player inited.')

  void initSync(she_zhi)
  bootLog('Sync inited.')

  // syncSetting()

  shi_fou_yi_chu_shi_hua ||= true

  return chu_li_yi_tui_ru_bian_liang_home_ye_mian
}

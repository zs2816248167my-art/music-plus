import { AppState } from 'react-native'
import { compareVer } from '@/utils'
import { downloadNewVersion, getVersionInfo, updateApp } from '@/utils/version'
import versionActions from '@/store/version/action'
import versionState, { type InitState } from '@/store/version/state'
import { getIgnoreVersion, saveIgnoreVersion } from '@/utils/data'
import { showVersionModal } from '@/navigation'
import { Navigation } from 'react-native-navigation'
import { toast } from '@/utils/tools'

const jian_cha_shi_chang = 15 * 60 * 1000
const chong_shi_chang = 60 * 1000
const bian_liang_runtime = {
  lastCheckTime: 0,
  checking: null as Promise<void> | null,
  autoCheckStarted: false,
  promptedVersion: null as string | null,
  installing: false,
  downloadedPrompted: false,
}

export const showModal = () => {
  if (versionState.showModal) return
  versionActions.setVisibleModal(true)
  showVersionModal()
}

export const hideModal = (zu_jian_biao_shi: string) => {
  versionActions.setVisibleModal(false)
  if (!zu_jian_biao_shi) return
  void Navigation.dismissOverlay(zu_jian_biao_shi).catch(() => {})
}

const bian_liang_prompt_geng_xin = async() => {
  const { newVersion: xin_ban_ben, isLatest: shi_fou_bian_liang_latest, isUnknown: shi_fou_bian_liang_unknown } = versionState.versionInfo
  if (!xin_ban_ben || shi_fou_bian_liang_latest || shi_fou_bian_liang_unknown || AppState.currentState != 'active') return
  const bian_liang_ignored_ban_ben = await getIgnoreVersion()
  if (AppState.currentState != 'active' || bian_liang_runtime.promptedVersion == xin_ban_ben.version || xin_ban_ben.version == bian_liang_ignored_ban_ben) return
  bian_liang_runtime.promptedVersion = xin_ban_ben.version
  showModal()
}

// Manual checks bypass the cooldown and ignored version, and always show a result.
export const checkUpdate = async({ manual: shou_dong = false }: { manual?: boolean } = {}) => {
  if (shou_dong) showModal()
  const { status: zhuang_tai_2 } = versionState.versionInfo
  if (zhuang_tai_2 == 'downloading' || zhuang_tai_2 == 'downloaded') {
    if (zhuang_tai_2 == 'downloaded' && AppState.currentState == 'active' && !bian_liang_runtime.downloadedPrompted) {
      bian_liang_runtime.downloadedPrompted = true
      showModal()
    }
    return
  }
  if (bian_liang_runtime.checking) return bian_liang_runtime.checking
  if (!shou_dong) {
    if (AppState.currentState != 'active' || versionState.showModal) return
    const shi_chang = versionState.versionInfo.isUnknown ? chong_shi_chang : jian_cha_shi_chang
    if (bian_liang_runtime.lastCheckTime && Date.now() - bian_liang_runtime.lastCheckTime < shi_chang) return bian_liang_prompt_geng_xin()
  }

  versionActions.setVersionInfo({ status: 'checking', isLatest: false, isUnknown: false })
  bian_liang_runtime.checking = (async() => {
    try {
      const { version: ban_ben_3, desc: miao_shu, history: li_shi } = await getVersionInfo()
      const bian_liang_ignore_ban_ben = await getIgnoreVersion()
      versionActions.setIgnoreVersion(bian_liang_ignore_ban_ben)
      if (shou_dong) bian_liang_runtime.promptedVersion = ban_ben_3
      versionActions.setVersionInfo({
        newVersion: { version: ban_ben_3, desc: miao_shu, history: li_shi },
        isLatest: compareVer(versionState.versionInfo.version, ban_ben_3) >= 0,
        isUnknown: false,
        status: 'idle',
      })
      if (!shou_dong) await bian_liang_prompt_geng_xin()
    } catch {
      versionActions.setVersionInfo({ newVersion: null, isLatest: false, isUnknown: true, status: 'error' })
      // Automatic network failures stay quiet; manual checks display the retry action.
    } finally {
      bian_liang_runtime.lastCheckTime = Date.now()
    }
  })()
  try {
    await bian_liang_runtime.checking
  } finally {
    bian_liang_runtime.checking = null
  }
}

export const startAutoUpdateCheck = () => {
  if (bian_liang_runtime.autoCheckStarted) return
  bian_liang_runtime.autoCheckStarted = true
  void checkUpdate()
  AppState.addEventListener('change', zhuang_tai => {
    if (zhuang_tai == 'active') void checkUpdate()
  })
  setInterval(() => {
    if (AppState.currentState == 'active') void checkUpdate()
  }, jian_cha_shi_chang)
}

export const installDownloadedUpdate = async() => {
  if (bian_liang_runtime.installing) return
  bian_liang_runtime.installing = true
  try {
    await updateApp()
  } catch {
    toast(global.i18n.t('version_tip_install_failed'))
  } finally {
    bian_liang_runtime.installing = false
  }
}

export const downloadUpdate = async() => {
  if (versionState.versionInfo.status == 'downloading') return
  const ban_ben_2 = versionState.versionInfo.newVersion?.version
  if (!ban_ben_2 || versionState.versionInfo.isLatest || versionState.versionInfo.isUnknown) return
  versionActions.setVersionInfo({ status: 'downloading' })
  bian_liang_runtime.downloadedPrompted = false
  versionActions.setProgress({ total: 0, current: 0 })
  try {
    await downloadNewVersion(ban_ben_2, (zong_shu: number, dang_qian: number) => {
      versionActions.setProgress({ total: zong_shu, current: dang_qian })
    })
    versionActions.setVersionInfo({ status: 'downloaded' })
    if (AppState.currentState == 'active') {
      bian_liang_runtime.downloadedPrompted = true
      showModal()
      await installDownloadedUpdate()
    }
  } catch {
    versionActions.setVersionInfo({ status: 'error' })
  }
}


export const setIgnoreVersion = (ban_ben: InitState['ignoreVersion']) => {
  versionActions.setIgnoreVersion(ban_ben)
  saveIgnoreVersion(ban_ben)
}

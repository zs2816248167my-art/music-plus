import { memo, useEffect, useRef } from 'react'
import { AppState, View } from 'react-native'
import { updateSetting } from '@/core/common'
import { useSettingValue } from '@/store/setting/hook'
import { checkDesktopLyricOverlayPermission, openDesktopLyricOverlayPermissionActivity } from '@/core/desktopLyric'
import { toast } from '@/utils/tools'
import CheckBoxItem from '../../components/CheckBoxItem'
import Wallpaper from '../Theme/Wallpaper'

export default memo(() => {
  const yi_qi_yong = useSettingValue('player.lockScreenLyrics')
  const deng_dai_zhong = useRef(false)
  const jian_cha_zhong = useRef(false)
  useEffect(() => {
    const bian_liang_subscription = AppState.addEventListener('change', zhuang_tai => {
      if (zhuang_tai != 'active' || !deng_dai_zhong.current) return
      deng_dai_zhong.current = false
      void checkDesktopLyricOverlayPermission().then(() => {
        updateSetting({ 'player.lockScreenLyrics': true })
      }).catch(() => { toast('未获得悬浮窗权限，锁屏黑胶歌词未开启') })
    })
    return () => { deng_dai_zhong.current = false; bian_liang_subscription.remove() }
  }, [])
  const bian_geng = async(shu_zhi_2: boolean) => {
    if (!shu_zhi_2) { deng_dai_zhong.current = false; updateSetting({ 'player.lockScreenLyrics': false }); return }
    if (jian_cha_zhong.current) return
    jian_cha_zhong.current = true
    try {
      await checkDesktopLyricOverlayPermission()
      updateSetting({ 'player.lockScreenLyrics': true })
    } catch {
      deng_dai_zhong.current = true
      toast('请允许悬浮窗权限，授权后返回即可开启锁屏歌词')
      try { await openDesktopLyricOverlayPermissionActivity() } catch {
        deng_dai_zhong.current = false
        toast('无法打开授权页面，请在系统应用设置中允许悬浮窗权限')
      }
    } finally { jian_cha_zhong.current = false }
  }
  return <View style={{ marginTop: 5 }}>
    <CheckBoxItem check={yi_qi_yong} label="锁屏黑胶歌词" onChange={shu_zhi => { void bian_geng(shu_zhi) }}
      helpDesc={'播放音乐时，锁屏亮起后显示竖屏黑胶与多行同步歌词。解锁或暂停后自动退出；熄屏不常亮。需要悬浮窗权限，部分手机还需允许“锁屏显示”或“后台弹出界面”。'} />
    <Wallpaper lockScreen />
  </View>
})

import { memo, useCallback, useMemo, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import Button from '@/components/common/Button'
import Text from '@/components/common/Text'
import CheckBox from '@/components/common/CheckBox'
import SubTitle from '../../components/SubTitle'
import { useI18n } from '@/lang'
import { useSettingValue } from '@/store/setting/hook'
import { updateSetting } from '@/core/common'
import { extname, existsFile, mkdir, privateStorageDirectoryPath, selectFile, unlink } from '@/utils/fs'
import { toast, tipDialog } from '@/utils/tools'
import { shareFile } from '@/utils/nativeModules/utils'

const bi_zhi_mu_lu = `${privateStorageDirectoryPath}/wallpapers`
type Scope = LX.AppSetting['theme.wallpaper.scope']

const yi_chu_yi_dao_ru_bi_zhi = async(lu_jing_2: string) => {
  if (!lu_jing_2.startsWith(`${bi_zhi_mu_lu}/`)) return
  const wen_jian_jia = lu_jing_2.slice(0, lu_jing_2.lastIndexOf('/'))
  await unlink(wen_jian_jia == bi_zhi_mu_lu ? lu_jing_2 : wen_jian_jia).catch(() => {})
}

export default memo(({ lockScreen: suo_ye_mian = false }: { lockScreen?: boolean }) => {
  const fan_yi = useI18n()
  const lu_jing = useSettingValue(suo_ye_mian ? 'player.lockScreenWallpaper.path' : 'theme.wallpaper.path')
  const ming_cheng = useSettingValue(suo_ye_mian ? 'player.lockScreenWallpaper.name' : 'theme.wallpaper.name')
  const zhong_lei = useSettingValue(suo_ye_mian ? 'player.lockScreenWallpaper.kind' : 'theme.wallpaper.kind')
  const zuo_yong_yu = useSettingValue('theme.wallpaper.scope')
  const [bian_liang_busy, ji_he_bian_liang_busy] = useState(false)
  const zuo_yong_yu_xuan_xiang = useMemo<Array<{ id: Scope, label: string }>>(() => [
    { id: 'all', label: fan_yi('setting_wallpaper_scope_all') },
    { id: 'player', label: fan_yi('setting_wallpaper_scope_player') },
    { id: 'pages', label: fan_yi('setting_wallpaper_scope_pages') },
  ], [fan_yi])

  const bao_cun_bi_zhi = useCallback((xia_yi_lu_jing: string, xia_yi_ming_cheng: string, xia_yi_zhong_lei_2: LX.AppSetting['theme.wallpaper.kind']) => {
    if (suo_ye_mian) {
      if (xia_yi_zhong_lei_2 == 'mpkg') return
      updateSetting({ 'player.lockScreenWallpaper.path': xia_yi_lu_jing, 'player.lockScreenWallpaper.name': xia_yi_ming_cheng, 'player.lockScreenWallpaper.kind': xia_yi_zhong_lei_2 })
    } else updateSetting({ 'theme.wallpaper.path': xia_yi_lu_jing, 'theme.wallpaper.name': xia_yi_ming_cheng, 'theme.wallpaper.kind': xia_yi_zhong_lei_2 })
  }, [suo_ye_mian])

  const xuan_ze = useCallback(async() => {
    if (bian_liang_busy) return
    ji_he_bian_liang_busy(true)
    const dao_ru_bian_liang_directory = `${bi_zhi_mu_lu}/${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
    try {
      if (!await existsFile(bi_zhi_mu_lu)) await mkdir(bi_zhi_mu_lu)
      await mkdir(dao_ru_bian_liang_directory)
      // Android's MIME registry has no standard .mpkg entry, so use the openable
      // file picker and validate the extension after the user selects a file.
      const wen_jian = await selectFile({ mimeTypes: ['*/*'], toPath: dao_ru_bian_liang_directory })
      if (!wen_jian?.isFile || typeof wen_jian.data != 'string' || !wen_jian.data) {
        await unlink(dao_ru_bian_liang_directory).catch(() => {})
        return
      }
      const bian_liang_extension = extname(wen_jian.name).toLowerCase()
      if (!['jpg', 'jpeg', 'png', 'gif', 'webp', 'mp4', 'webm', 'mkv', 'mpkg'].includes(bian_liang_extension) || (suo_ye_mian && bian_liang_extension == 'mpkg')) {
        await unlink(dao_ru_bian_liang_directory).catch(() => {})
        toast(suo_ye_mian ? '锁屏背景支持 JPG、PNG、WebP、GIF 和 MP4、WebM、MKV 视频' : fan_yi('setting_wallpaper_unsupported'), 'long')
        return
      }
      const xia_yi_zhong_lei: LX.AppSetting['theme.wallpaper.kind'] = bian_liang_extension == 'mpkg' ? 'mpkg' : ['mp4', 'webm', 'mkv'].includes(bian_liang_extension) ? 'video' : bian_liang_extension == 'gif' ? 'gif' : 'image'
      const shang_yi_lu_jing = lu_jing
      bao_cun_bi_zhi(wen_jian.data, wen_jian.name, xia_yi_zhong_lei)
      if (shang_yi_lu_jing != wen_jian.data) void yi_chu_yi_dao_ru_bi_zhi(shang_yi_lu_jing)
      if (xia_yi_zhong_lei == 'mpkg') {
        await tipDialog({ title: fan_yi('setting_wallpaper_mpkg_title'), message: fan_yi('setting_wallpaper_mpkg_message'), btnText: fan_yi('dialog_confirm'), bgClose: false })
      } else toast(fan_yi('setting_wallpaper_imported'))
    } catch (cuo_wu_2: unknown) {
      await unlink(dao_ru_bian_liang_directory).catch(() => {})
      toast(cuo_wu_2 instanceof Error ? cuo_wu_2.message : fan_yi('setting_wallpaper_import_failed'), 'long')
    } finally { ji_he_bian_liang_busy(false) }
  }, [bian_liang_busy, lu_jing, fan_yi, suo_ye_mian, bao_cun_bi_zhi])

  const qing_kong = useCallback(() => {
    void yi_chu_yi_dao_ru_bi_zhi(lu_jing)
    bao_cun_bi_zhi('', '', 'none')
  }, [lu_jing, bao_cun_bi_zhi])

  return (
    <SubTitle title={suo_ye_mian ? '锁屏自定义背景' : fan_yi('setting_wallpaper_title')}>
      <Text size={12} color="#888" style={yang_shi.help}>{suo_ye_mian ? '仅用于锁屏黑胶，支持图片、GIF 和静音视频。未设置时显示黑色星空，星空参数跟随播放器设置。' : fan_yi('setting_wallpaper_help')}</Text>
      <View style={yang_shi.actions}>
        <Button style={yang_shi.button} onPress={() => { void xuan_ze() }} disabled={bian_liang_busy}>
          <Text size={13}>{bian_liang_busy ? fan_yi('setting_wallpaper_importing') : fan_yi('setting_wallpaper_choose')}</Text>
        </Button>
        {lu_jing ? <Button style={yang_shi.button} onPress={qing_kong}>
          <Text size={13}>{suo_ye_mian ? '恢复黑色星空' : fan_yi('setting_wallpaper_clear')}</Text>
        </Button> : null}
      </View>
      {ming_cheng ? <Text size={12} numberOfLines={1} ellipsizeMode="middle">{ming_cheng} ({zhong_lei})</Text> : null}
      {lu_jing && zhong_lei == 'mpkg' ? <Text size={12} color="#D68A2C" style={yang_shi.notice}>{fan_yi('setting_wallpaper_mpkg_status')}</Text> : null}
      {lu_jing && zhong_lei == 'mpkg' ? <Button style={yang_shi.externalButton} onPress={() => {
        void shareFile(lu_jing, 'application/octet-stream', fan_yi('setting_wallpaper_open_external')).catch(cuo_wu => {
          toast(cuo_wu instanceof Error ? cuo_wu.message : fan_yi('setting_wallpaper_import_failed'), 'long')
        })
      }}>
        <Text size={13}>{fan_yi('setting_wallpaper_open_external')}</Text>
      </Button> : null}
      {!suo_ye_mian ? <View style={yang_shi.scopes}>
        {zuo_yong_yu_xuan_xiang.map(tiao_mu => (
          <CheckBox key={tiao_mu.id} check={zuo_yong_yu == tiao_mu.id} label={tiao_mu.label}
            onChange={() => { updateSetting({ 'theme.wallpaper.scope': tiao_mu.id }) }} need />
        ))}
      </View> : null}
    </SubTitle>
  )
})

const yang_shi = StyleSheet.create({
  help: { marginBottom: 8 },
  actions: { flexDirection: 'row', gap: 10, marginBottom: 6 },
  button: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 6, backgroundColor: 'rgba(128,128,128,0.16)' },
  scopes: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 6 },
  notice: { marginTop: 6 },
  externalButton: { alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 8, marginTop: 8, borderRadius: 6, backgroundColor: 'rgba(128,128,128,0.16)' },
})

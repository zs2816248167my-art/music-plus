import { useRef, useState } from 'react'
import { Modal, View } from 'react-native'
import ChoosePath, { type ChoosePathType } from '@/components/common/ChoosePath'
import Text from '@/components/common/Text'
import { useTheme } from '@/store/theme/hook'
import { confirmDialog, tipDialog, toast } from '@/utils/tools'
import { exitApp } from '@/utils/nativeModules/utils'
import { exportBackupFile, readBackupFile, restoreBackup, type BackupKind } from '@/core/backup'
import { pause } from '@/core/player/player'
import playerState from '@/store/player/state'
import SubTitle from '../../components/SubTitle'
import Button from '../../components/Button'

export default () => {
  const zhu_ti = useTheme()
  const bian_liang_chooser = useRef<ChoosePathType>(null)
  const xuan_zhong = useRef<{ kind: BackupKind, action: 'import' | 'export' }>({ kind: 'full', action: 'export' })
  const bian_liang_working = useRef(false)
  const [bian_liang_busy, ji_he_bian_liang_busy] = useState(false)
  const da_kai = (zhong_lei_3: BackupKind, dong_zuo_2: 'import' | 'export') => {
    if (bian_liang_working.current) return
    xuan_zhong.current = { kind: zhong_lei_3, action: dong_zuo_2 }
    bian_liang_chooser.current?.show({ title: dong_zuo_2 == 'import' ? '选择 Auralis · 星聆 备份 JSON 文件' : '选择备份保存目录', dirOnly: dong_zuo_2 == 'export', filter: ['json'] })
  }
  const que_ren = async(lu_jing_2: string) => {
    if (bian_liang_working.current) return
    bian_liang_working.current = true; ji_he_bian_liang_busy(true)
    const { kind: zhong_lei_2, action: dong_zuo } = xuan_zhong.current
    let bian_liang_requires_bian_liang_restart = false
    try {
      if (dong_zuo == 'export') {
        await exportBackupFile(lu_jing_2, zhong_lei_2)
        toast('备份已保存并通过校验')
      } else {
        const shu_ju = await readBackupFile(lu_jing_2)
        if (shu_ju.kind != zhong_lei_2) throw new Error(`此文件是${shu_ju.kind == 'full' ? '完整数据' : '设置'}备份，请使用对应的恢复按钮`)
        if (!await confirmDialog({ title: '恢复备份', message: `${zhong_lei_2 == 'full' ? '此操作会替换当前设置、歌单和备份包含的用户数据。' : '此操作会替换当前软件设置。'}请仅恢复可信备份，完整备份也会恢复自定义源脚本。恢复成功后需关闭并重新打开软件。`, bgClose: false })) return
        if (playerState.isPlay) await pause()
        await restoreBackup(shu_ju)
        bian_liang_requires_bian_liang_restart = true
        await tipDialog({ title: '恢复完成', message: '数据已恢复。请关闭软件后重新打开，目录和外部图片可能需要重新授权或选择。', btnText: '关闭软件', bgClose: false })
        exitApp()
      }
    } catch (cuo_wu: unknown) {
      if (cuo_wu instanceof Error && cuo_wu.name == 'StorageRestoreRecoveryError') {
        bian_liang_requires_bian_liang_restart = true
        await tipDialog({ title: '需要重新打开软件', message: cuo_wu.message, btnText: '关闭软件', bgClose: false })
        exitApp()
      } else toast(cuo_wu instanceof Error ? cuo_wu.message : '备份操作失败，请重试')
    } finally { if (!bian_liang_requires_bian_liang_restart) { bian_liang_working.current = false; ji_he_bian_liang_busy(false) } }
  }
  return <>
    <SubTitle title="设置与完整数据备份">
      <Text size={12} color={zhu_ti['c-font-label']}>完整备份包含设置、歌单、播放历史、自定义源及歌词；不包含音乐文件、下载任务、目录授权和外部图片文件。设置备份仅包含软件设置与主题配置。</Text>
      {(['settings', 'full'] as const).map(zhong_lei => <View key={zhong_lei} style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 12, gap: 8 }}>
        <Button disabled={bian_liang_busy} onPress={() => { da_kai(zhong_lei, 'export') }}>{zhong_lei == 'full' ? '导出完整备份' : '导出设置'}</Button>
        <Button disabled={bian_liang_busy} onPress={() => { da_kai(zhong_lei, 'import') }}>{zhong_lei == 'full' ? '恢复完整备份' : '恢复设置'}</Button>
      </View>)}
    </SubTitle>
    <ChoosePath ref={bian_liang_chooser} onConfirm={lu_jing => { void que_ren(lu_jing) }} />
    <Modal visible={bian_liang_busy} transparent animationType="fade" onRequestClose={() => {}}>
      <View style={{ flex: 1, backgroundColor: '#0008', alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ padding: 24, borderRadius: 8, backgroundColor: zhu_ti['c-content-background'] }}><Text>正在处理备份，请稍候…</Text></View>
      </View>
    </Modal>
  </>
}

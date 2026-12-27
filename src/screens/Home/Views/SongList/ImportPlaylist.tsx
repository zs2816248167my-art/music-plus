import { useLayoutEffect, useRef, useState, type MutableRefObject } from 'react'
import { Keyboard, Modal, TouchableOpacity, View } from 'react-native'
import InlineOptions, { OFFICIAL_PLATFORMS } from '@/components/common/InlineOptions'
import Input from '@/components/common/Input'
import Text from '@/components/common/Text'
import { useTheme } from '@/store/theme/hook'
import { loadPlaylistImport, resolvePlaylistImport } from '@/core/songlistImport'
import { createList } from '@/core/list'
import { toMD5, toast } from '@/utils/tools'
import listState from '@/store/list/state'

const dao_ru_chao_shi_hao_miao = 30_000
const bao_cun_cuo_wu = '未能完成保存，歌单可能已创建，请先到「我的歌单」查看'

interface ImportTask {
  controller: AbortController
  deadline: ReturnType<typeof setTimeout> | null
  saving: boolean
}

const qing_kong_bian_liang_deadline = (ren_wu_3: ImportTask) => {
  if (ren_wu_3.deadline == null) return
  clearTimeout(ren_wu_3.deadline)
  ren_wu_3.deadline = null
}

const zhong_zhi_du_qu = (ji_huo_ren_wu_2: MutableRefObject<ImportTask | null>) => {
  const ren_wu_2 = ji_huo_ren_wu_2.current
  if (!ren_wu_2 || ren_wu_2.saving) return
  ji_huo_ren_wu_2.current = null
  qing_kong_bian_liang_deadline(ren_wu_2)
  ren_wu_2.controller.abort()
}

const jian_cha_bian_liang_duplicate = (lai_yuan_2: 'wy' | 'tx', biao_shi_2: string) => {
  if (listState.userList.some(tiao_mu => tiao_mu.source == lai_yuan_2 && (tiao_mu.sourceListId == biao_shi_2 || tiao_mu.sourceListId == `${lai_yuan_2}__${biao_shi_2}`))) {
    throw new Error('该歌单已在我的歌单中，无需重复导入')
  }
}

export default ({ visible: ke_jian, onClose: xiang_ying_guan_bi }: { visible: boolean, onClose: () => void }) => {
  const zhu_ti = useTheme()
  const [lian_jie, ji_he_lian_jie] = useState('')
  const [lai_yuan, ji_he_lai_yuan] = useState<'wy' | 'tx'>('wy')
  const [jie_duan, ji_he_jie_duan] = useState<'idle' | 'reading' | 'saving'>('idle')
  const [cuo_wu, ji_he_cuo_wu] = useState('')
  const ji_huo_ren_wu = useRef<ImportTask | null>(null)
  const da_kai = useRef(false)
  const yi_gua_zai = useRef(false)

  useLayoutEffect(() => {
    yi_gua_zai.current = true
    return () => { yi_gua_zai.current = false }
  }, [])

  useLayoutEffect(() => {
    da_kai.current = ke_jian
    if (ke_jian) {
      ji_he_jie_duan(ji_huo_ren_wu.current?.saving ? 'saving' : 'idle')
      ji_he_cuo_wu('')
    }
    return () => {
      da_kai.current = false
      // 关闭只中止读取；同一弹窗重开时，尚未完成的保存仍占用提交锁。
      zhong_zhi_du_qu(ji_huo_ren_wu)
    }
  }, [ke_jian])

  const guan_bi = () => {
    if (!da_kai.current) return
    da_kai.current = false
    zhong_zhi_du_qu(ji_huo_ren_wu)
    xiang_ying_guan_bi()
  }

  const dao_ru_lie_biao = async() => {
    const shu_ru = lian_jie.trim()
    if (!da_kai.current || ji_huo_ren_wu.current !== null || !shu_ru) return

    const bian_liang_controller = new AbortController()
    const ren_wu: ImportTask = { controller: bian_liang_controller, deadline: null, saving: false }
    ji_huo_ren_wu.current = ren_wu
    const shi_fou_dang_qian = () => ji_huo_ren_wu.current === ren_wu && !bian_liang_controller.signal.aborted
    ji_he_jie_duan('reading')
    ji_he_cuo_wu('')
    ren_wu.deadline = setTimeout(() => {
      if (!shi_fou_dang_qian() || ren_wu.saving) return
      // 即使网络层未及时响应中止，也不再等待这次请求。
      zhong_zhi_du_qu(ji_huo_ren_wu)
      ji_he_jie_duan('idle')
      ji_he_cuo_wu('读取歌单超时，请检查网络后重试')
    }, dao_ru_chao_shi_hao_miao)

    try {
      Keyboard.dismiss()
      const { source: bian_liang_detected, id: biao_shi } = await resolvePlaylistImport(shu_ru, lai_yuan, bian_liang_controller.signal)
      if (!shi_fou_dang_qian()) return
      jian_cha_bian_liang_duplicate(bian_liang_detected, biao_shi)
      const { name: ming_cheng, songs: ge_qu_lie_biao } = await loadPlaylistImport(bian_liang_detected, biao_shi, bian_liang_controller.signal)
      if (!shi_fou_dang_qian()) return
      jian_cha_bian_liang_duplicate(bian_liang_detected, biao_shi)
      const lie_biao_shi = `${bian_liang_detected}_${toMD5(`${bian_liang_detected}__${biao_shi}`)}`

      // createList 分两步写入歌单和曲目，调用后无法撤回。
      qing_kong_bian_liang_deadline(ren_wu)
      ren_wu.saving = true
      ji_he_jie_duan('saving')
      await createList({ id: lie_biao_shi, name: ming_cheng, list: ge_qu_lie_biao, source: bian_liang_detected, sourceListId: biao_shi })
      if (!shi_fou_dang_qian()) return
      if (yi_gua_zai.current) ji_he_lian_jie('')
      guan_bi()
      toast(`已导入 ${ge_qu_lie_biao.length} 首歌曲`)
    } catch (bian_liang_cause: unknown) {
      if (!shi_fou_dang_qian()) return
      if (ren_wu.saving) {
        if (da_kai.current) ji_he_cuo_wu(bao_cun_cuo_wu)
        else toast(bao_cun_cuo_wu, 'long')
      } else {
        ji_he_cuo_wu(bian_liang_cause instanceof Error && bian_liang_cause.message.trim() ? bian_liang_cause.message : '无法读取歌单，请稍后重试')
      }
    } finally {
      qing_kong_bian_liang_deadline(ren_wu)
      if (ji_huo_ren_wu.current === ren_wu) {
        ji_huo_ren_wu.current = null
        if (yi_gua_zai.current) ji_he_jie_duan('idle')
      }
    }
  }

  const bian_liang_busy = jie_duan != 'idle'
  const bian_liang_saving = jie_duan == 'saving'
  const ti_jiao_yi_jin_yong = bian_liang_busy || !lian_jie.trim()
  const bian_liang_hint = cuo_wu || (bian_liang_saving ? '正在保存歌单，关闭后仍会继续保存' : bian_liang_busy ? '正在读取歌单，可以取消' : '')

  return <Modal visible={ke_jian} transparent animationType="fade" onRequestClose={guan_bi}>
    <View style={{ flex: 1, backgroundColor: '#0009', justifyContent: 'center', padding: 24 }}>
      <View style={{ borderRadius: 12, backgroundColor: zhu_ti['c-content-background'], padding: 20 }}>
        <Text size={20}>导入歌单</Text>
        <Text size={13} color={zhu_ti['c-font-label']} style={{ marginVertical: 16 }}>粘贴网易云音乐或 QQ 音乐的歌单分享链接</Text>
        <Input accessibilityLabel="歌单链接" value={lian_jie} onChangeText={ji_he_lian_jie} editable={!bian_liang_busy} placeholder="输入歌单链接或 ID" style={{ minHeight: 48, borderRadius: 6, backgroundColor: zhu_ti['c-primary-input-background'] }} />
        <View pointerEvents={bian_liang_busy ? 'none' : 'auto'} importantForAccessibility={bian_liang_busy ? 'no-hide-descendants' : 'auto'}>
          <InlineOptions value={lai_yuan} options={OFFICIAL_PLATFORMS} onChange={ji_he_lai_yuan} size={13} />
        </View>
        <Text size={12} color={zhu_ti['c-font-label']}>分享链接自动识别平台，输入 ID 时选择平台</Text>
        {bian_liang_hint ? <Text size={13} accessibilityLiveRegion="polite" style={{ marginVertical: 10 }}>{bian_liang_hint}</Text> : null}
        <View style={{ flexDirection: 'row', justifyContent: 'flex-end' }}>
          <TouchableOpacity accessibilityRole="button" onPress={guan_bi} style={{ minHeight: 48, paddingHorizontal: 16, justifyContent: 'center' }}>
            <Text>{bian_liang_saving ? '关闭' : '取消'}</Text>
          </TouchableOpacity>
          <TouchableOpacity accessibilityRole="button" disabled={ti_jiao_yi_jin_yong} onPress={() => { void dao_ru_lie_biao() }} style={{ minHeight: 48, paddingHorizontal: 16, justifyContent: 'center', opacity: ti_jiao_yi_jin_yong ? 0.5 : 1 }}>
            <Text>{bian_liang_saving ? '保存中…' : bian_liang_busy ? '读取中…' : '导入'}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  </Modal>
}

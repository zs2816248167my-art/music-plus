import { useCallback, useState } from 'react'
import { View } from 'react-native'
import Progress, { ProgressPlain } from '@/components/player/Progress'
import Status from './Status'
import { useProgress } from '@/store/player/hook'
import { useTheme } from '@/store/theme/hook'
import { createStyle } from '@/utils/tools'
import Text from '@/components/common/Text'
import { COMPONENT_IDS } from '@/config/constant'
import { usePageVisible } from '@/store/common/hook'
import { useBufferProgress } from '@/plugins/player'
import { useSettingValue } from '@/store/setting/hook'

export default ({ isHome: shi_fou_bian_liang_home }: { isHome: boolean }) => {
  const zhu_ti = useTheme()
  const [zi_dong_geng_xin, ji_he_zi_dong_geng_xin] = useState(true)
  const { maxPlayTimeStr: zui_da_bo_fang_shi_jian_zi_fu_chuan, nowPlayTimeStr: bian_liang_now_bo_fang_shi_jian_zi_fu_chuan, progress: jin_du, maxPlayTime: zui_da_bo_fang_shi_jian } = useProgress(zi_dong_geng_xin)
  const yi_huan_chong = useBufferProgress()
  const yun_xu_jin_du_lan_tiao_zhuan = useSettingValue('common.allowProgressBarSeek')
  usePageVisible([COMPONENT_IDS.home], useCallback((ke_jian) => {
    if (shi_fou_bian_liang_home) ji_he_zi_dong_geng_xin(ke_jian)
  }, [shi_fou_bian_liang_home]))

  return (
    <View style={yang_shi.container}>
      <View style={yang_shi.info}>
        <View style={yang_shi.status}><Status autoUpdate={zi_dong_geng_xin} /></View>
        <Text size={9} color={zhu_ti['c-font-label']}>{bian_liang_now_bo_fang_shi_jian_zi_fu_chuan} / {zui_da_bo_fang_shi_jian_zi_fu_chuan}</Text>
      </View>
      <View style={yang_shi.progress}>
        {yun_xu_jin_du_lan_tiao_zhuan
          ? <Progress progress={jin_du} duration={zui_da_bo_fang_shi_jian} buffered={yi_huan_chong} />
          : <ProgressPlain progress={jin_du} duration={zui_da_bo_fang_shi_jian} buffered={yi_huan_chong} />}
      </View>
    </View>
  )
}

const yang_shi = createStyle({
  container: { flexShrink: 0, paddingTop: 3 },
  info: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 4 },
  status: { flex: 1 },
  progress: { height: 16, paddingVertical: 6 },
})

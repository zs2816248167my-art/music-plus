import { useMemo } from 'react'

import { View } from 'react-native'
import Text from '@/components/common/Text'
import { useSettingValue } from '@/store/setting/hook'
import { updateSetting } from '@/core/common'
import { useI18n } from '@/lang'
import styles from './style'
import CheckBox from '@/components/common/CheckBox'

type Align_Type = LX.AppSetting['playDetail.style.align']

const dui_qi_lie_biao = [
  'left',
  'center',
  'right',
] as const

const useActive = (biao_shi_5: Align_Type, she_zhi_jian_ming_3: 'player.lyricAlign' | 'playDetail.style.align') => {
  const heng_zhi = useSettingValue(she_zhi_jian_ming_3)
  const shi_fou_ji_huo_2 = useMemo(() => heng_zhi == biao_shi_5, [heng_zhi, biao_shi_5])
  return shi_fou_ji_huo_2
}

const Item = ({ id: biao_shi_4, name: ming_cheng_2, change: bian_geng, settingKey: she_zhi_jian_ming_2 }: {
  id: Align_Type
  name: string
  change: (id: Align_Type) => void
  settingKey: 'player.lyricAlign' | 'playDetail.style.align'
}) => {
  const shi_fou_ji_huo = useActive(biao_shi_4, she_zhi_jian_ming_2)
  // const [toggleCheckBox, setToggleCheckBox] = useState(false)
  return <CheckBox marginBottom={3} check={shi_fou_ji_huo} label={ming_cheng_2} onChange={() => { bian_geng(biao_shi_4) }} need />
}

export default ({ native: bian_liang_native = false }: { native?: boolean }) => {
  const she_zhi_jian_ming = bian_liang_native ? 'player.lyricAlign' : 'playDetail.style.align'
  const fan_yi = useI18n()
  const lie_biao = useMemo(() => {
    return dui_qi_lie_biao.map(biao_shi_3 => ({ id: biao_shi_3, name: fan_yi(`play_detail_setting_lrc_align_${biao_shi_3}`) }))
  }, [fan_yi])

  const ji_he_wei_zhi = (biao_shi_2: Align_Type) => {
    updateSetting({ [she_zhi_jian_ming]: biao_shi_2 })
  }

  return (
    <View style={styles.container}>
      <Text>{fan_yi('play_detail_setting_lrc_align')}</Text>
      <View style={styles.content}>
        <View style={styles.list}>
          {
            lie_biao.map(({ id: biao_shi, name: ming_cheng }) => <Item name={ming_cheng} id={biao_shi} key={biao_shi} change={ji_he_wei_zhi} settingKey={she_zhi_jian_ming} />)
          }
        </View>
      </View>
    </View>
  )
}

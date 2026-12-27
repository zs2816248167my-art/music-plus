import { memo, useMemo } from 'react'

import { StyleSheet, View } from 'react-native'

import SubTitle from '../../components/SubTitle'
import CheckBox from '@/components/common/CheckBox'
import { useSettingValue } from '@/store/setting/hook'
import { useI18n } from '@/lang'
import { updateSetting } from '@/core/common'

const lie_biao_2 = [
  {
    position: 'left',
    name: 'setting_basic_drawer_layout_position_left',
  },
  {
    position: 'right',
    name: 'setting_basic_drawer_layout_position_right',
  },
] as const

const useActive = (biao_shi: LX.AppSetting['common.drawerLayoutPosition']) => {
  const chou_ti_bu_ju_wei_zhi = useSettingValue('common.drawerLayoutPosition')
  const shi_fou_ji_huo_2 = useMemo(() => chou_ti_bu_ju_wei_zhi == biao_shi, [chou_ti_bu_ju_wei_zhi, biao_shi])
  return shi_fou_ji_huo_2
}

const Item = ({ position: wei_zhi_2, label: biao_qian }: {
  position: LX.AppSetting['common.drawerLayoutPosition']
  label: string
}) => {
  const shi_fou_ji_huo = useActive(wei_zhi_2)
  // const [toggleCheckBox, setToggleCheckBox] = useState(false)
  return <CheckBox marginRight={8} check={shi_fou_ji_huo} label={biao_qian} onChange={() => { updateSetting({ 'common.drawerLayoutPosition': wei_zhi_2 }) }} need />
}

export default memo(() => {
  const fan_yi = useI18n()

  const lie_biao = useMemo(() => {
    return lie_biao_2.map((tiao_mu) => ({ position: tiao_mu.position, name: fan_yi(tiao_mu.name) }))
  }, [fan_yi])

  return (
    <SubTitle title={fan_yi('setting_basic_drawer_layout_position')}>
      <View style={yang_shi.list}>
        {
          lie_biao.map(({ position: wei_zhi, name: ming_cheng }) => <Item key={wei_zhi} position={wei_zhi} label={ming_cheng} />)
        }
      </View>
    </SubTitle>
  )
})

const yang_shi = StyleSheet.create({
  list: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
})

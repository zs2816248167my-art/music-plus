import { memo, useMemo } from 'react'

import { StyleSheet, View } from 'react-native'

import SubTitle from '../../components/SubTitle'
import CheckBox from '@/components/common/CheckBox'
import { useSettingValue } from '@/store/setting/hook'
import { useI18n } from '@/lang'
import { updateSetting } from '@/core/common'

const ji_he_tian_jia_yin_yue_wei_zhi_lei_xing = (lei_xing: LX.AddMusicLocationType) => {
  updateSetting({ 'list.addMusicLocationType': lei_xing })
}

const useActive = (biao_shi_2: LX.AddMusicLocationType) => {
  const tian_jia_yin_yue_wei_zhi_lei_xing = useSettingValue('list.addMusicLocationType')
  const shi_fou_ji_huo_2 = useMemo(() => tian_jia_yin_yue_wei_zhi_lei_xing == biao_shi_2, [tian_jia_yin_yue_wei_zhi_lei_xing, biao_shi_2])
  return shi_fou_ji_huo_2
}

const Item = ({ id: biao_shi, name: ming_cheng }: {
  id: LX.AddMusicLocationType
  name: string
}) => {
  const shi_fou_ji_huo = useActive(biao_shi)
  // const [toggleCheckBox, setToggleCheckBox] = useState(false)
  return <CheckBox marginRight={8} check={shi_fou_ji_huo} label={ming_cheng} onChange={() => { ji_he_tian_jia_yin_yue_wei_zhi_lei_xing(biao_shi) }} need />
}


export default memo(() => {
  const fan_yi = useI18n()

  return (
    <SubTitle title={fan_yi('setting_list_add_music_location_type')}>
      <View style={yang_shi.list}>
        <Item id="top" name={fan_yi('setting_list_add_music_location_type_top')} />
        <Item id="bottom" name={fan_yi('setting_list_add_music_location_type_bottom')} />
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

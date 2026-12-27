import { memo, useMemo } from 'react'

import { StyleSheet, View } from 'react-native'

import SubTitle from '../../components/SubTitle'
import CheckBox from '@/components/common/CheckBox'
import { useSettingValue } from '@/store/setting/hook'
import { useI18n } from '@/lang'
import { updateSetting } from '@/core/common'

type ShareType = LX.AppSetting['common.shareType']

const ji_he_fen_xiang_lei_xing = (lei_xing_2: ShareType) => {
  updateSetting({ 'common.shareType': lei_xing_2 })
}


const useActive = (lei_xing: ShareType) => {
  const fen_xiang_lei_xing = useSettingValue('common.shareType')
  const shi_fou_ji_huo_2 = useMemo(() => fen_xiang_lei_xing == lei_xing, [fen_xiang_lei_xing, lei_xing])
  return shi_fou_ji_huo_2
}

const Item = ({ id: biao_shi_2, name: ming_cheng_2 }: {
  id: ShareType
  name: string
}) => {
  const shi_fou_ji_huo = useActive(biao_shi_2)
  // const [toggleCheckBox, setToggleCheckBox] = useState(false)
  return <CheckBox marginBottom={3} check={shi_fou_ji_huo} label={ming_cheng_2} onChange={() => { ji_he_fen_xiang_lei_xing(biao_shi_2) }} need />
}

export default memo(() => {
  const fan_yi = useI18n()
  const lie_biao = useMemo(() => {
    return [
      {
        id: 'system',
        name: fan_yi('setting_basic_share_type_system'),
      },
      {
        id: 'clipboard',
        name: fan_yi('setting_basic_share_type_clipboard'),
      },
    ] as const
  }, [fan_yi])

  return (
    <SubTitle title={fan_yi('setting_basic_share_type')}>
      <View style={yang_shi.list}>
        {
          lie_biao.map(({ id: biao_shi, name: ming_cheng }) => <Item name={ming_cheng} id={biao_shi} key={biao_shi} />)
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

import { memo, useMemo } from 'react'

import { StyleSheet, View } from 'react-native'

import SubTitle from '../../components/SubTitle'
import CheckBox from '@/components/common/CheckBox'
import type { I18n } from '@/lang'
import { useI18n, langList } from '@/lang'
import { setLanguage } from '@/core/common'
import { useSettingValue } from '@/store/setting/hook'

const useActive = (biao_shi_2: I18n['locale']) => {
  const ji_huo_yu_yan_biao_shi = useSettingValue('common.langId')
  const shi_fou_ji_huo_2 = useMemo(() => ji_huo_yu_yan_biao_shi == biao_shi_2, [ji_huo_yu_yan_biao_shi, biao_shi_2])
  return shi_fou_ji_huo_2
}

const Item = ({ id: biao_shi, name: ming_cheng_2 }: {
  id: I18n['locale']
  name: string
}) => {
  const shi_fou_ji_huo = useActive(biao_shi)
  // const [toggleCheckBox, setToggleCheckBox] = useState(false)
  return <CheckBox marginRight={8} check={shi_fou_ji_huo} label={ming_cheng_2} onChange={() => { setLanguage(biao_shi) }} need />
}

export default memo(() => {
  const fan_yi = useI18n()

  return (
    <SubTitle title={fan_yi('setting_basic_lang')}>
      <View style={yang_shi.list}>
        {
          langList.map(({ locale: di_qu, name: ming_cheng }) => <Item name={ming_cheng} id={di_qu} key={di_qu} />)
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

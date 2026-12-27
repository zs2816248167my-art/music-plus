import { memo, useMemo } from 'react'

import { View } from 'react-native'

import SubTitle from '../../components/SubTitle'
import CheckBox from '@/components/common/CheckBox'
import { useSettingValue } from '@/store/setting/hook'
import { useI18n } from '@/lang'
import { setDesktopLyricTextPosition } from '@/core/desktopLyric'
import { createStyle } from '@/utils/tools'
import { updateSetting } from '@/core/common'

type X_TYPE = LX.AppSetting['desktopLyric.textPosition.x']

const heng_zhi_lie_biao = [
  'left',
  'center',
  'right',
] as const

const useActive = (biao_shi_5: X_TYPE) => {
  const heng_zhi = useSettingValue('desktopLyric.textPosition.x')
  const shi_fou_ji_huo_2 = useMemo(() => heng_zhi == biao_shi_5, [heng_zhi, biao_shi_5])
  return shi_fou_ji_huo_2
}

const Item = ({ id: biao_shi_4, name: ming_cheng_2, change: bian_geng }: {
  id: X_TYPE
  name: string
  change: (id: X_TYPE) => void
}) => {
  const shi_fou_ji_huo = useActive(biao_shi_4)
  // const [toggleCheckBox, setToggleCheckBox] = useState(false)
  return <CheckBox marginBottom={3} check={shi_fou_ji_huo} label={ming_cheng_2} onChange={() => { bian_geng(biao_shi_4) }} need />
}

export default memo(() => {
  const fan_yi = useI18n()
  const lie_biao = useMemo(() => {
    return heng_zhi_lie_biao.map(biao_shi_3 => ({ id: biao_shi_3, name: fan_yi(`setting_lyric_desktop_text_x_${biao_shi_3}`) }))
  }, [fan_yi])

  const ji_he_wei_zhi = (biao_shi_2: X_TYPE) => {
    void setDesktopLyricTextPosition(biao_shi_2, null).then(() => {
      updateSetting({ 'desktopLyric.textPosition.x': biao_shi_2 })
    })
  }

  return (
    <SubTitle title={fan_yi('setting_lyric_desktop_text_x')}>
      <View style={yang_shi.list}>
        {
          lie_biao.map(({ id: biao_shi, name: ming_cheng }) => <Item name={ming_cheng} id={biao_shi} key={biao_shi} change={ji_he_wei_zhi} />)
        }
      </View>
    </SubTitle>
  )
})

const yang_shi = createStyle({
  list: {
    flexGrow: 0,
    flexShrink: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
})

import { memo, useMemo } from 'react'
import { View } from 'react-native'

import SubTitle from '../../components/SubTitle'
import CheckBox from '@/components/common/CheckBox'
import { useSettingValue } from '@/store/setting/hook'
import { useI18n } from '@/lang'
import { setDesktopLyricTextPosition } from '@/core/desktopLyric'
import { createStyle } from '@/utils/tools'
import { updateSetting } from '@/core/common'

type Y_TYPE = LX.AppSetting['desktopLyric.textPosition.y']

const zong_zhi_lie_biao = [
  'top',
  'center',
  'bottom',
] as const

const useActive = (biao_shi_5: Y_TYPE) => {
  const zong_zhi = useSettingValue('desktopLyric.textPosition.y')
  const shi_fou_ji_huo_2 = useMemo(() => zong_zhi == biao_shi_5, [zong_zhi, biao_shi_5])
  return shi_fou_ji_huo_2
}

const Item = ({ id: biao_shi_4, name: ming_cheng_2, change: bian_geng }: {
  id: Y_TYPE
  name: string
  change: (id: Y_TYPE) => void
}) => {
  const shi_fou_ji_huo = useActive(biao_shi_4)
  return <CheckBox marginBottom={3} check={shi_fou_ji_huo} label={ming_cheng_2} onChange={() => { bian_geng(biao_shi_4) }} need />
}

export default memo(() => {
  const fan_yi = useI18n()
  const lie_biao = useMemo(() => {
    return zong_zhi_lie_biao.map(biao_shi_3 => ({ id: biao_shi_3, name: fan_yi(`setting_lyric_desktop_text_y_${biao_shi_3}`) }))
  }, [fan_yi])

  const ji_he_wei_zhi = (biao_shi_2: Y_TYPE) => {
    void setDesktopLyricTextPosition(null, biao_shi_2).then(() => {
      updateSetting({ 'desktopLyric.textPosition.y': biao_shi_2 })
    })
  }

  return (
    <SubTitle title={fan_yi('setting_lyric_desktop_text_y')}>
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

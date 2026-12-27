import { memo, useMemo } from 'react'

import { StyleSheet, View } from 'react-native'

import SubTitle from '../../components/SubTitle'
import CheckBox from '@/components/common/CheckBox'
import { useI18n } from '@/lang'
import { setFontSize } from '@/core/common'
import { useFontSize } from '@/store/common/hook'
import Text from '@/components/common/Text'
import { getTextSize } from '@/utils/pixelRatio'
import { useTheme } from '@/store/theme/hook'

const lie_biao_2 = [
  {
    size: 0.8,
    name: 'setting_basic_font_size_80',
  },
  {
    size: 0.9,
    name: 'setting_basic_font_size_90',
  },
  {
    size: 1,
    name: 'setting_basic_font_size_100',
  },
  {
    size: 1.1,
    name: 'setting_basic_font_size_110',
  },
  {
    size: 1.2,
    name: 'setting_basic_font_size_120',
  },
  {
    size: 1.3,
    name: 'setting_basic_font_size_130',
  },
] as const

type SIZE_TYPE = typeof lie_biao_2[number]['size']

const useActive = (da_xiao_4: SIZE_TYPE) => {
  const nei_bu_da_xiao = useFontSize()
  const shi_fou_ji_huo_2 = useMemo(() => nei_bu_da_xiao == da_xiao_4, [nei_bu_da_xiao, da_xiao_4])
  return shi_fou_ji_huo_2
}

const SizeText = () => {
  const da_xiao_3 = getTextSize(14) * useFontSize()
  const fan_yi_2 = useI18n()
  const zhu_ti = useTheme()

  return <Text style={{ fontSize: da_xiao_3 }} color={zhu_ti['c-primary']}>{fan_yi_2('setting_basic_font_size_preview')}</Text>
}

const Item = ({ size: da_xiao_2, label: biao_qian }: {
  size: SIZE_TYPE
  label: string
}) => {
  const shi_fou_ji_huo = useActive(da_xiao_2)
  // const [toggleCheckBox, setToggleCheckBox] = useState(false)
  return <CheckBox marginRight={8} check={shi_fou_ji_huo} label={biao_qian} onChange={() => { setFontSize(da_xiao_2) }} need />
}

export default memo(() => {
  const fan_yi = useI18n()

  const lie_biao = useMemo(() => {
    return lie_biao_2.map((tiao_mu) => ({ size: tiao_mu.size, name: fan_yi(tiao_mu.name) }))
  }, [fan_yi])

  return (
    <SubTitle title={fan_yi('setting_basic_font_size')}>
      <View style={yang_shi.preview}>
        <SizeText />
      </View>
      <View style={yang_shi.list}>
        {
          lie_biao.map(({ size: da_xiao, name: ming_cheng }) => <Item key={da_xiao} size={da_xiao} label={ming_cheng} />)
        }
      </View>
    </SubTitle>
  )
})

const yang_shi = StyleSheet.create({
  preview: {
    justifyContent: 'center',
    // paddingTop: 3,
    paddingBottom: 10,
    height: 45,
  },
  list: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
})

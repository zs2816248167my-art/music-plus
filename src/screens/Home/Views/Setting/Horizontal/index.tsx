import { useRef } from 'react'
import { ScrollView, View } from 'react-native'
import NavList from './NavList'
import Main, { type MainType } from '../Main'
import { createStyle } from '@/utils/tools'
import { BorderWidths } from '@/theme'
import { useTheme } from '@/store/theme/hook'

const yang_shi = createStyle({
  container: {
    flex: 1,
    flexDirection: 'row',
    borderTopWidth: BorderWidths.normal,
  },
  nav: {
    height: '100%',
    width: '22%',
    borderRightWidth: BorderWidths.normal,
  },
  main: {
    paddingLeft: 15,
    paddingRight: 15,
    paddingTop: 15,
    paddingBottom: 15,
    flex: 0,
  },
})

export default () => {
  const zhu_ti = useTheme()
  const zhu_yin_yong = useRef<MainType>(null)

  return (
    <View style={{ ...yang_shi.container, borderTopColor: zhu_ti['c-border-background'] }}>
      <View style={{ ...yang_shi.nav, borderRightColor: zhu_ti['c-border-background'] }}>
        <NavList onChangeId={(biao_shi) => zhu_yin_yong.current?.setActiveId(biao_shi)} />
      </View>
      <ScrollView keyboardShouldPersistTaps={'always'}>
        <View style={yang_shi.main}>
          <Main ref={zhu_yin_yong} />
        </View>
      </ScrollView>
    </View>
  )
}

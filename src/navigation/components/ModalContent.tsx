import { View } from 'react-native'
import { useTheme } from '@/store/theme/hook'
import { createStyle } from '@/utils/tools'
// import { useWindowSize } from '@/utils/hooks'
const tou_bu_gao_du = 20

interface Props {
  children: React.ReactNode
}


export default ({ children: zi_jie_dian }: Props) => {
  const zhu_ti = useTheme()

  return (
    <View style={{ ...yang_shi.centeredView, backgroundColor: 'rgba(50,50,50,.3)' }}>
      <View style={{ ...yang_shi.modalView, backgroundColor: zhu_ti['c-content-background'] }}>
        <View style={{ ...yang_shi.header, backgroundColor: zhu_ti['c-primary-light-100-alpha-100'] }}></View>
        {zi_jie_dian}
      </View>
    </View>
  )
}


const yang_shi = createStyle({
  centeredView: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalView: {
    maxWidth: '90%',
    minWidth: '60%',
    maxHeight: '78%',
    // backgroundColor: 'white',
    borderRadius: 4,
    // shadowColor: '#000',
    // shadowOffset: {
    //   width: 0,
    //   height: 2,
    // },
    // shadowOpacity: 0.25,
    // shadowRadius: 4,
    elevation: 3,
  },
  header: {
    flexGrow: 0,
    flexShrink: 0,
    flexDirection: 'row',
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
    height: tou_bu_gao_du,
  },
})

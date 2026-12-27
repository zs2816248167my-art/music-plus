import { useRef, useImperativeHandle, forwardRef, useState } from 'react'
import ConfirmAlert, { type ConfirmAlertType } from '@/components/common/ConfirmAlert'
import Text from '@/components/common/Text'
import { InteractionManager, View } from 'react-native'
import { createStyle } from '@/utils/tools'
import { useI18n } from '@/lang'
import CheckBox from '@/components/common/CheckBox'
import { getListMusics, setFetchingListStatus, updateListMusicPosition } from '@/core/list'
import { sortListMusicInfo } from './utils'

const Title = ({ title: biao_ti_2 }: {
  title: string
}) => {
  return (
    <Text style={yang_shi.title} size={16}>
      {biao_ti_2}
    </Text>
  )
}

export interface FormType {
  reset: () => void
  getForm: () => ([FieldName | undefined, FieldType | undefined])
}
const zi_duan_ming_cheng_zu = ['name', 'singer', 'album', 'time', 'source'] as const
const zi_duan_lei_xing_zu = ['up', 'down', 'random'] as const
type FieldName = typeof zi_duan_ming_cheng_zu[number]
type FieldType = typeof zi_duan_lei_xing_zu[number]
const CheckBoxItem = <T extends FieldName | FieldType>({ id: biao_shi_2, isActive: shi_fou_ji_huo, disabled: yi_jin_yong, change: bian_geng }: {
  id: T
  isActive: boolean
  disabled?: boolean
  change: (id: T) => void
}) => {
  const fan_yi_2 = useI18n()
  return (
    <CheckBox
      marginBottom={3}
      disabled={yi_jin_yong}
      check={shi_fou_ji_huo}
      label={fan_yi_2(`list_sort_modal_by_${biao_shi_2}`)}
      onChange={() => { bian_geng(biao_shi_2) }} need />
  )
}
const Form = forwardRef<FormType, {}>((shu_xing_2, yin_yong_2) => {
  const fan_yi = useI18n()
  const [ming_cheng_2, ji_he_ming_cheng] = useState<FieldName>()
  const [lei_xing_2, ji_he_lei_xing] = useState<FieldType>()
  useImperativeHandle(yin_yong_2, () => ({
    reset() {
      ji_he_ming_cheng(undefined)
      ji_he_lei_xing(undefined)
    },
    getForm() {
      return [ming_cheng_2, lei_xing_2]
    },
  }))

  return (
    <View>
      <View style={yang_shi.formSection}>
        <Text>{fan_yi('list_sort_modal_by_field')}</Text>
        <View style={yang_shi.formList}>
          {zi_duan_ming_cheng_zu.map(shu_liang_2 => <CheckBoxItem key={shu_liang_2} id={shu_liang_2} isActive={ming_cheng_2 == shu_liang_2} change={ji_he_ming_cheng} disabled={lei_xing_2 == 'random'} />)}
        </View>
      </View>
      <View style={yang_shi.formSection}>
        <Text>{fan_yi('list_sort_modal_by_type')}</Text>
        <View style={yang_shi.formList}>
          {zi_duan_lei_xing_zu.map(shu_liang => <CheckBoxItem key={shu_liang} id={shu_liang} isActive={lei_xing_2 == shu_liang} change={ji_he_lei_xing} />)}
        </View>
      </View>
    </View>
  )
})

export interface ListMusicSortType {
  show: (listInfo: LX.List.MyListInfo) => void
}
const chu_shi_hua_xuan_ze_xin_xi = {}

// const getName = (id: string, name: string) => {
//   switch (id) {
//     case LIST_IDS.DEFAULT:
//       return global.i18n.t(name)
//     case LIST_IDS.LOVE:
//       return global.i18n.t(name)
//     default:
//       return name
//   }
// }

export default forwardRef<ListMusicSortType, {}>((shu_xing, yin_yong) => {
  const jing_gao_yin_yong = useRef<ConfirmAlertType>(null)
  const [biao_ti, ji_he_biao_ti] = useState('')
  const xuan_zhong_lie_biao_xin_xi = useRef<LX.List.MyListInfo>(chu_shi_hua_xuan_ze_xin_xi as LX.List.MyListInfo)
  const bian_liang_form_lei_xing_yin_yong = useRef<FormType>(null)
  const [ke_jian, ji_he_ke_jian] = useState(false)

  const chu_li_xian_shi = () => {
    jing_gao_yin_yong.current?.setVisible(true)
  }
  useImperativeHandle(yin_yong, () => ({
    show(lie_biao_xin_xi) {
      ji_he_biao_ti(lie_biao_xin_xi.name)
      xuan_zhong_lie_biao_xin_xi.current = lie_biao_xin_xi
      if (ke_jian) chu_li_xian_shi()
      else {
        ji_he_ke_jian(true)
        requestAnimationFrame(() => {
          chu_li_xian_shi()
        })
      }
    },
  }))

  const chu_li_pai_xu = async() => {
    const [ming_cheng, lei_xing] = bian_liang_form_lei_xing_yin_yong.current!.getForm()
    // console.log(type, name)
    if (!lei_xing || (!ming_cheng && lei_xing != 'random')) return
    const biao_shi = xuan_zhong_lie_biao_xin_xi.current.id
    let lie_biao = [...(await getListMusics(biao_shi))]
    setFetchingListStatus(biao_shi, true)
    requestAnimationFrame(() => {
      void InteractionManager.runAfterInteractions(() => {
        lie_biao = sortListMusicInfo(lie_biao, lei_xing, ming_cheng!, global.i18n.locale)
        void updateListMusicPosition(biao_shi, 0, lie_biao.map(qu_mu => qu_mu.id))
        setFetchingListStatus(biao_shi, false)
      })
    })

    jing_gao_yin_yong.current?.setVisible(false)
  }

  return (
    ke_jian
      ? <ConfirmAlert
          ref={jing_gao_yin_yong}
          onConfirm={chu_li_pai_xu}
        >
          <View style={yang_shi.renameContent}>
            <Title title={biao_ti} />
            <Form ref={bian_liang_form_lei_xing_yin_yong} />
          </View>
        </ConfirmAlert>
      : null
  )
})


const yang_shi = createStyle({
  renameContent: {
    flexGrow: 1,
    flexShrink: 1,
    flexDirection: 'column',
  },
  title: {
    textAlign: 'center',
    // paddingTop: 15,
    paddingBottom: 25,
  },
  formSection: {
    marginBottom: 15,
  },
  formList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
})



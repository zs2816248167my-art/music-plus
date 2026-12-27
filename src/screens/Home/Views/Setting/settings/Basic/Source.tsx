import { memo, useCallback, useMemo, useRef } from 'react'

import { View } from 'react-native'

import SubTitle from '../../components/SubTitle'
import CheckBox from '@/components/common/CheckBox'
import { createStyle } from '@/utils/tools'
import { setApiSource } from '@/core/apiSource'
import { useI18n } from '@/lang'
import apiSourceInfo from '@/utils/musicSdk/api-source-info'
import { useSettingValue } from '@/store/setting/hook'
import { useStatus, useUserApiList } from '@/store/userApi'
import Button from '../../components/Button'
import UserApiEditModal, { type UserApiEditModalType } from './UserApiEditModal'
import Text from '@/components/common/Text'
import { useTheme } from '@/store/theme/hook'
import { isBuiltinUserApiId } from '@/config/builtinUserApi'
// import { importUserApi, removeUserApi } from '@/core/userApi'

const jie_kou_lai_yuan_lie_biao = apiSourceInfo.map(jie_kou_2 => ({
  id: jie_kou_2.id,
  name: jie_kou_2.name,
  disabled: jie_kou_2.disabled,
}))

const useActive = (biao_shi_5: string) => {
  const ji_huo_yu_yan_biao_shi = useSettingValue('common.apiSource')
  const shi_fou_ji_huo_2 = useMemo(() => ji_huo_yu_yan_biao_shi == biao_shi_5, [ji_huo_yu_yan_biao_shi, biao_shi_5])
  return shi_fou_ji_huo_2
}

const Item = ({ id: biao_shi_4, name: ming_cheng_3, desc: miao_shu_2, statusLabel: zhuang_tai_biao_qian_3, change: bian_geng }: {
  id: string
  name: string
  desc?: string
  statusLabel?: string
  change: (id: string) => void
}) => {
  const shi_fou_ji_huo = useActive(biao_shi_4)
  const zhu_ti = useTheme()
  // const [toggleCheckBox, setToggleCheckBox] = useState(false)
  return (
    <CheckBox marginBottom={5} check={shi_fou_ji_huo} onChange={() => { bian_geng(biao_shi_4) }} need>
      <Text style={yang_shi.sourceLabel}>
        {ming_cheng_3}
        {
          miao_shu_2 ? <Text style={yang_shi.sourceDesc} color={zhu_ti['c-500']} size={13}>  {miao_shu_2}</Text> : null
        }
        {
          zhuang_tai_biao_qian_3 ? <Text style={yang_shi.sourceStatus} size={13}>  {zhuang_tai_biao_qian_3}</Text> : null
        }
      </Text>
    </CheckBox>
  )
}

export default memo(() => {
  const fan_yi = useI18n()
  const lie_biao = useMemo(() => jie_kou_lai_yuan_lie_biao.map(wen_ben => ({
    // @ts-expect-error
    name: fan_yi(`setting_basic_source_${wen_ben.id}`) || wen_ben.name,
    id: wen_ben.id,
  })), [fan_yi])
  const ji_he_jie_kou_lai_yuan_biao_shi = useCallback((biao_shi_3: string) => {
    setApiSource(biao_shi_3)
  }, [])
  const yong_hu_jie_kou_lie_biao_yuan_shi = useUserApiList()
  const jie_kou_zhuang_tai = useStatus()
  const jie_kou_lai_yuan_she_zhi = useSettingValue('common.apiSource')
  const yong_hu_jie_kou_lie_biao = useMemo(() => {
    const huo_qu_jie_kou_zhuang_tai = () => {
      let zhuang_tai
      if (jie_kou_zhuang_tai.status) zhuang_tai = fan_yi('setting_basic_source_status_success')
      else if (jie_kou_zhuang_tai.message == 'initing') zhuang_tai = fan_yi('setting_basic_source_status_initing')
      else zhuang_tai = fan_yi('setting_basic_source_status_failed')

      return zhuang_tai
    }
    return yong_hu_jie_kou_lie_biao_yuan_shi.map(jie_kou => {
      const zhuang_tai_biao_qian_2 = jie_kou.id == jie_kou_lai_yuan_she_zhi ? `[${huo_qu_jie_kou_zhuang_tai()}]` : ''
      return {
        id: jie_kou.id,
        name: jie_kou.name,
        label: `${jie_kou.name}${zhuang_tai_biao_qian_2}`,
        desc: [/^\d/.test(jie_kou.version) ? `v${jie_kou.version}` : jie_kou.version, isBuiltinUserApiId(jie_kou.id) ? fan_yi('ui_builtin_source') : ''].filter(Boolean).join(' · '),
        statusLabel: zhuang_tai_biao_qian_2,
        // status: apiStatus.status,
        // message: apiStatus.message,
        // disabled: false,
      }
    })
  }, [yong_hu_jie_kou_lie_biao_yuan_shi, jie_kou_zhuang_tai, jie_kou_lai_yuan_she_zhi, fan_yi])

  const dan_chuang_yin_yong = useRef<UserApiEditModalType>(null)
  const chu_li_xian_shi = () => {
    dan_chuang_yin_yong.current?.show()
  }

  return (
    <SubTitle title={fan_yi('setting_basic_source')}>
      <View style={yang_shi.list}>
        {
          lie_biao.map(({ id: biao_shi_2, name: ming_cheng_2 }) => <Item name={ming_cheng_2} id={biao_shi_2} key={biao_shi_2} change={ji_he_jie_kou_lai_yuan_biao_shi} />)
        }
        {
          yong_hu_jie_kou_lie_biao.map(({ id: biao_shi, name: ming_cheng, desc: miao_shu, statusLabel: zhuang_tai_biao_qian }) => <Item name={ming_cheng} desc={miao_shu} statusLabel={zhuang_tai_biao_qian} id={biao_shi} key={biao_shi} change={ji_he_jie_kou_lai_yuan_biao_shi} />)
        }
      </View>
      <View style={yang_shi.btn}>
        <Button onPress={chu_li_xian_shi}>{fan_yi('setting_basic_source_user_api_btn')}</Button>
      </View>
      <UserApiEditModal ref={dan_chuang_yin_yong} />
    </SubTitle>
  )
})

const yang_shi = createStyle({
  list: {
    flexGrow: 0,
    flexShrink: 1,
    // flexDirection: 'row',
    // flexWrap: 'wrap',
  },
  btn: {
    marginTop: 10,
    flexDirection: 'row',
  },
  sourceLabel: {

  },
  sourceDesc: {

  },
  sourceStatus: {

  },
})

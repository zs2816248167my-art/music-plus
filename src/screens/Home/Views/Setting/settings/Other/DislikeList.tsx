import { memo, useRef } from 'react'
import { StyleSheet, View } from 'react-native'

// import { gzip, ungzip } from 'pako'

import SubTitle from '../../components/SubTitle'
import Button from '../../components/Button'
import { toast } from '@/utils/tools'
import { useI18n } from '@/lang'
import Text from '@/components/common/Text'
import { state, useRuleNum } from '@/store/dislikeList'
import DislikeEditModal, { type DislikeEditModalType } from './DislikeEditModal'
import { overwirteDislikeInfo } from '@/core/dislikeList'

export default memo(() => {
  const fan_yi = useI18n()
  const dan_chuang_yin_yong = useRef<DislikeEditModalType>(null)
  const gui_ze_shu_zi = useRuleNum()

  const chu_li_xian_shi = () => {
    dan_chuang_yin_yong.current?.show(state.dislikeInfo.rules)
  }

  const chu_li_bao_cun = async(gui_ze_zu: string) => {
    if (state.dislikeInfo.rules.trim() == gui_ze_zu.trim()) return
    await overwirteDislikeInfo(gui_ze_zu)
    toast(fan_yi('setting__other_dislike_list_saved_tip'))
  }

  return (
    <SubTitle title={fan_yi('setting__other_dislike_list')}>
      <View style={yang_shi.ruleNum}>
        <Text>{fan_yi('setting__other_dislike_list_label', { num: gui_ze_shu_zi })}</Text>
      </View>
      <View style={yang_shi.btn}>
        <Button onPress={chu_li_xian_shi}>{fan_yi('setting_other_dislike_list_show_btn')}</Button>
      </View>
      <DislikeEditModal ref={dan_chuang_yin_yong} onSave={chu_li_bao_cun} />
    </SubTitle>
  )
})

const yang_shi = StyleSheet.create({
  ruleNum: {
    marginBottom: 5,
  },
  btn: {
    flexDirection: 'row',
  },
})

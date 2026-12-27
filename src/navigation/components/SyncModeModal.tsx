import { useEffect, useState } from 'react'
import { View, ScrollView } from 'react-native'

import Button from '@/components/common/Button'
import { createStyle } from '@/utils/tools'
import { useTheme } from '@/store/theme/hook'
import Text from '@/components/common/Text'
import { useI18n } from '@/lang'
import ModalContent from './ModalContent'
import syncState from '@/store/sync/state'
import CheckBox from '@/components/common/CheckBox'
import { setSyncModeComponentId } from '@/core/sync'


const yang_shi = createStyle({
  main: {
    // flexGrow: 0,
    flexShrink: 1,
    marginTop: 15,
    marginLeft: 15,
    // marginRight: 15,
    marginBottom: 15,
  },
  content: {
    flexGrow: 0,
  },
  title: {
    textAlign: 'center',
    marginBottom: 10,
    marginRight: 15,
  },
  btnGroup: {
    marginTop: 10,
  },
  btns: {
    flexDirection: 'row',
    // justifyContent: 'center',
    justifyContent: 'flex-start',
    marginTop: 5,
    marginBottom: 5,
    // paddingBottom: 15,
    // paddingLeft: 15,
    // paddingRight: 15,
  },
  btn: {
    // flex: 1,
    paddingTop: 9,
    paddingBottom: 9,
    paddingLeft: 8,
    paddingRight: 8,
    alignItems: 'center',
    borderRadius: 4,
    marginRight: 15,
    minWidth: 100,
  },
  tips: {
    paddingLeft: 15,
    paddingRight: 15,
    paddingBottom: 10,
  },
  tipTitle: {
    fontWeight: 'bold',
  },
  tip: {
    // paddingLeft: 15,
    // paddingRight: 15,
    paddingBottom: 5,
  },
})


const ListModeModal = () => {
  const zhu_ti_2 = useTheme()
  const fan_yi_2 = useI18n()
  const [shi_fou_bian_liang_overwrite, ji_he_bian_liang_overwrite] = useState(false)

  const chu_li_xuan_ze_mo_shi_2 = (mo_shi_2: LX.Sync.List.SyncMode) => {
    if (mo_shi_2.startsWith('overwrite') && shi_fou_bian_liang_overwrite) mo_shi_2 += '_full'
    global.app_event.selectSyncMode({ type: 'list', mode: mo_shi_2 })
  }

  return (
    <>
      <View style={yang_shi.main}>
        <Text style={yang_shi.title} size={16}>{fan_yi_2('sync__list_mode_title', { name: syncState.serverName })}</Text>
        <ScrollView style={yang_shi.content} keyboardShouldPersistTaps={'always'}>
          <View style={{ ...yang_shi.btnGroup, marginTop: 0 }}>
            <Text size={14}>{fan_yi_2('sync__mode_merge_tip')}</Text>
            <View style={yang_shi.btns}>
              <Button style={{ ...yang_shi.btn, backgroundColor: zhu_ti_2['c-button-background'] }} onPress={() => { chu_li_xuan_ze_mo_shi_2('merge_local_remote') }}>
                <Text size={13} color={zhu_ti_2['c-button-font']}>{fan_yi_2('sync__mode_merge_btn_local_remote')}</Text>
              </Button>
              <Button style={{ ...yang_shi.btn, backgroundColor: zhu_ti_2['c-button-background'] }} onPress={() => { chu_li_xuan_ze_mo_shi_2('merge_remote_local') }}>
                <Text size={13} color={zhu_ti_2['c-button-font']}>{fan_yi_2('sync__mode_merge_btn_remote_local')}</Text>
              </Button>
            </View>
          </View>
          <View style={yang_shi.btnGroup}>
            <Text size={14}>{fan_yi_2('sync__mode_overwrite_label')}</Text>
            <View style={yang_shi.btns}>
              <Button style={{ ...yang_shi.btn, backgroundColor: zhu_ti_2['c-button-background'] }} onPress={() => { chu_li_xuan_ze_mo_shi_2('overwrite_local_remote') }}>
                <Text size={13} color={zhu_ti_2['c-button-font']}>{fan_yi_2('sync__mode_overwrite_btn_local_remote')}</Text>
              </Button>
              <Button style={{ ...yang_shi.btn, backgroundColor: zhu_ti_2['c-button-background'] }} onPress={() => { chu_li_xuan_ze_mo_shi_2('overwrite_remote_local') }}>
                <Text size={13} color={zhu_ti_2['c-button-font']}>{fan_yi_2('sync__mode_overwrite_btn_remote_local')}</Text>
              </Button>
            </View>
            <View>
              <CheckBox check={shi_fou_bian_liang_overwrite} onChange={ji_he_bian_liang_overwrite} label={fan_yi_2('sync__mode_overwrite')} />
            </View>
          </View>
          <View style={yang_shi.btnGroup}>
            <Text size={14}>{fan_yi_2('sync__mode_other_label')}</Text>
            <View style={yang_shi.btns}>
              <Button style={{ ...yang_shi.btn, backgroundColor: zhu_ti_2['c-button-background'] }} onPress={() => { chu_li_xuan_ze_mo_shi_2('cancel') }}>
                <Text size={13} color={zhu_ti_2['c-button-font']}>{fan_yi_2('sync__mode_overwrite_btn_cancel')}</Text>
              </Button>
            </View>
          </View>
        </ScrollView>
      </View>
      <View style={yang_shi.tips}>
        <Text style={yang_shi.tip} size={12} color={zhu_ti_2['c-600']}>
          <Text style={yang_shi.tipTitle} size={12}>{fan_yi_2('sync__mode_merge_tip')}</Text>
          {fan_yi_2('sync__list_mode_merge_tip_desc')}
        </Text>
        <Text style={yang_shi.tip} size={12} color={zhu_ti_2['c-600']}>
          <Text style={yang_shi.tipTitle} size={12}>{fan_yi_2('sync__mode_overwrite_tip')}</Text>
          {fan_yi_2('sync__list_mode_overwrite_tip_desc')}
        </Text>
        <Text style={yang_shi.tip} size={12} color={zhu_ti_2['c-600']}>
          <Text style={yang_shi.tipTitle} size={12}>{fan_yi_2('sync__mode_other_tip')}</Text>
          {fan_yi_2('sync__list_mode_other_tip_desc')}
        </Text>
      </View>
    </>
  )
}


const DislikeModeModal = () => {
  const zhu_ti = useTheme()
  const fan_yi = useI18n()
  const chu_li_xuan_ze_mo_shi = (mo_shi: LX.Sync.Dislike.SyncMode) => {
    global.app_event.selectSyncMode({ type: 'dislike', mode: mo_shi })
  }

  return (
    <>
      <View style={yang_shi.main}>
        <Text style={yang_shi.title} size={16}>{fan_yi('sync__dislike_mode_title', { name: syncState.serverName })}</Text>
        <ScrollView style={yang_shi.content} keyboardShouldPersistTaps={'always'}>
          <View style={{ ...yang_shi.btnGroup, marginTop: 0 }}>
            <Text size={14}>{fan_yi('sync__mode_merge_tip')}</Text>
            <View style={yang_shi.btns}>
              <Button style={{ ...yang_shi.btn, backgroundColor: zhu_ti['c-button-background'] }} onPress={() => { chu_li_xuan_ze_mo_shi('merge_local_remote') }}>
                <Text size={13} color={zhu_ti['c-button-font']}>{fan_yi('sync__mode_merge_btn_local_remote')}</Text>
              </Button>
              <Button style={{ ...yang_shi.btn, backgroundColor: zhu_ti['c-button-background'] }} onPress={() => { chu_li_xuan_ze_mo_shi('merge_remote_local') }}>
                <Text size={13} color={zhu_ti['c-button-font']}>{fan_yi('sync__mode_merge_btn_remote_local')}</Text>
              </Button>
            </View>
          </View>
          <View style={yang_shi.btnGroup}>
            <Text size={14}>{fan_yi('sync__mode_overwrite_label')}</Text>
            <View style={yang_shi.btns}>
              <Button style={{ ...yang_shi.btn, backgroundColor: zhu_ti['c-button-background'] }} onPress={() => { chu_li_xuan_ze_mo_shi('overwrite_local_remote') }}>
                <Text size={13} color={zhu_ti['c-button-font']}>{fan_yi('sync__mode_overwrite_btn_local_remote')}</Text>
              </Button>
              <Button style={{ ...yang_shi.btn, backgroundColor: zhu_ti['c-button-background'] }} onPress={() => { chu_li_xuan_ze_mo_shi('overwrite_remote_local') }}>
                <Text size={13} color={zhu_ti['c-button-font']}>{fan_yi('sync__mode_overwrite_btn_remote_local')}</Text>
              </Button>
            </View>
          </View>
          <View style={yang_shi.btnGroup}>
            <Text size={14}>{fan_yi('sync__mode_other_label')}</Text>
            <View style={yang_shi.btns}>
              <Button style={{ ...yang_shi.btn, backgroundColor: zhu_ti['c-button-background'] }} onPress={() => { chu_li_xuan_ze_mo_shi('cancel') }}>
                <Text size={13} color={zhu_ti['c-button-font']}>{fan_yi('sync__mode_overwrite_btn_cancel')}</Text>
              </Button>
            </View>
          </View>
        </ScrollView>
      </View>
      <View style={yang_shi.tips}>
        <Text style={yang_shi.tip} size={12} color={zhu_ti['c-600']}>
          <Text style={yang_shi.tipTitle} size={12}>{fan_yi('sync__mode_merge_tip')}</Text>
          {fan_yi('sync__dislike_mode_merge_tip_desc')}
        </Text>
        <Text style={yang_shi.tip} size={12} color={zhu_ti['c-600']}>
          <Text style={yang_shi.tipTitle} size={12}>{fan_yi('sync__mode_overwrite_tip')}</Text>
          {fan_yi('sync__dislike_mode_overwrite_tip_desc')}
        </Text>
        <Text style={yang_shi.tip} size={12} color={zhu_ti['c-600']}>
          <Text style={yang_shi.tipTitle} size={12}>{fan_yi('sync__mode_other_tip')}</Text>
          {fan_yi('sync__dislike_mode_other_tip_desc')}
        </Text>
      </View>
    </>
  )
}

export default ({ componentId: zu_jian_biao_shi }: { componentId: string }) => {
  useEffect(() => {
    setSyncModeComponentId(zu_jian_biao_shi)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <ModalContent>
      {
        syncState.type == 'list' ? <ListModeModal />
          : syncState.type == 'dislike' ? <DislikeModeModal />
            : null
      }
    </ModalContent>
  )
}


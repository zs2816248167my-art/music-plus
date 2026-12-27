import { memo, useCallback, useState, useEffect, useRef, useMemo } from 'react'
import { View } from 'react-native'

import CheckBoxItem from '../../components/CheckBoxItem'
import ConfirmAlert, { type ConfirmAlertType } from '@/components/common/ConfirmAlert'
import Input from '@/components/common/Input'
import { connectServer, disconnectServer } from '@/plugins/sync'
import InputItem from '../../components/InputItem'
import { getWIFIIPV4Address } from '@/utils/nativeModules/utils'
import { createStyle, toast } from '@/utils/tools'
import { useI18n } from '@/lang'
import { updateSetting } from '@/core/common'
import { addSyncHostHistory, getSyncHost, setSyncHost } from '@/utils/data'
import { setSyncMessage } from '@/core/sync'
import { useSettingValue } from '@/store/setting/hook'
import { useTheme } from '@/store/theme/hook'
import { useStatus } from '@/store/sync/hook'
import Text from '@/components/common/Text'
import { SYNC_CODE } from '@/plugins/sync/constants'

const bian_liang_address_zheng_ze = /^https?:\/\/\S+/i

const HostInput = memo(({ setHost: ji_he_zhu_ji_2, host: zhu_ji_3, disabled: yi_jin_yong }: {
  setHost: (host: string) => void
  host: string
  disabled?: boolean
}) => {
  const fan_yi_2 = useI18n()

  const zhu_ji_bian_liang_address_2 = useMemo(() => {
    return bian_liang_address_zheng_ze.test(zhu_ji_3) ? zhu_ji_3 : ''
  }, [zhu_ji_3])

  const ji_he_zhu_ji_bian_liang_address = useCallback((shu_zhi: string, hui_diao: (host: string) => void) => {
    let zhu_ji_bian_liang_address: string
    if (bian_liang_address_zheng_ze.test(shu_zhi)) zhu_ji_bian_liang_address = shu_zhi.trim()
    else {
      zhu_ji_bian_liang_address = ''
      if (shu_zhi) toast(fan_yi_2('setting_sync_host_value_error_tip'), 'long')
    }
    hui_diao(zhu_ji_bian_liang_address)
    if (zhu_ji_3 == zhu_ji_bian_liang_address) return
    ji_he_zhu_ji_2(zhu_ji_bian_liang_address)
  }, [zhu_ji_3, ji_he_zhu_ji_2, fan_yi_2])

  return (
    <InputItem
      editable={!yi_jin_yong}
      value={zhu_ji_bian_liang_address_2}
      label={fan_yi_2('setting_sync_host_label')}
      onChanged={ji_he_zhu_ji_bian_liang_address}
      inputMode="url"
      // keyboardType="url"
      placeholder={fan_yi_2('setting_sync_host_value_tip')} />
  )
})


export default memo(({ host: zhu_ji_2, setHost: ji_he_zhu_ji }: {
  host: string
  setHost: (host: string) => void
}) => {
  const fan_yi = useI18n()
  const ji_he_shi_fou_qi_yong_tong_bu = useCallback((qi_yong_2: boolean) => {
    updateSetting({ 'sync.enable': qi_yong_2 })
  }, [])
  const tong_bu_zhuang_tai = useStatus()
  const shi_fou_qi_yong_tong_bu = useSettingValue('sync.enable')
  const shi_fou_yi_xie_zai_yin_yong = useRef(true)
  const zhu_ti = useTheme()
  const [bian_liang_address_2, ji_he_bian_liang_address] = useState('')
  const [ren_zheng_dai_ma, ji_he_ren_zheng_dai_ma] = useState('')
  const que_ren_jing_gao_yin_yong = useRef<ConfirmAlertType>(null)

  useEffect(() => {
    shi_fou_yi_xie_zai_yin_yong.current = false
    void getSyncHost().then(zhu_ji => {
      if (shi_fou_yi_xie_zai_yin_yong.current) return
      ji_he_zhu_ji(zhu_ji)
    })
    void getWIFIIPV4Address().then(bian_liang_address => {
      if (shi_fou_yi_xie_zai_yin_yong.current) return
      ji_he_bian_liang_address(bian_liang_address)
    })

    return () => {
      shi_fou_yi_xie_zai_yin_yong.current = true
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    switch (tong_bu_zhuang_tai.message) {
      case SYNC_CODE.authFailed:
        toast(fan_yi('setting_sync_code_fail'))
      case SYNC_CODE.missingAuthCode:
        que_ren_jing_gao_yin_yong.current?.setVisible(true)
        break
      case SYNC_CODE.msgBlockedIp:
        toast(fan_yi('setting_sync_code_blocked_ip'))
        break
      default:
        break
    }
  }, [tong_bu_zhuang_tai.message, fan_yi])

  const chu_li_ji_he_qi_yong_tong_bu = useCallback((qi_yong: boolean) => {
    ji_he_shi_fou_qi_yong_tong_bu(qi_yong)

    if (qi_yong) void addSyncHostHistory(zhu_ji_2)

    void (qi_yong ? connectServer(zhu_ji_2) : disconnectServer())
  }, [zhu_ji_2, ji_he_shi_fou_qi_yong_tong_bu])


  const chu_li_geng_xin_zhu_ji = useCallback((gao_du: string) => {
    if (gao_du == zhu_ji_2) return
    void setSyncHost(gao_du)
    ji_he_zhu_ji(gao_du)
  }, [zhu_ji_2, ji_he_zhu_ji])


  const zhuang_tai_2 = useMemo(() => {
    let zhuang_tai
    switch (tong_bu_zhuang_tai.message) {
      case SYNC_CODE.msgBlockedIp:
        zhuang_tai = fan_yi('setting_sync_code_blocked_ip')
        break
      case SYNC_CODE.authFailed:
        zhuang_tai = fan_yi('setting_sync_code_fail')
        break
      default:
        zhuang_tai = tong_bu_zhuang_tai.message
          ? tong_bu_zhuang_tai.message
          : tong_bu_zhuang_tai.status
            ? fan_yi('setting_sync_status_enabled')
            : fan_yi('sync_status_disabled')
        break
    }
    return zhuang_tai
  }, [tong_bu_zhuang_tai.message, tong_bu_zhuang_tai.status, fan_yi])

  const chu_li_qu_xiao_ji_he_dai_ma = useCallback(() => {
    setSyncMessage('')
    que_ren_jing_gao_yin_yong.current?.setVisible(false)
  }, [])
  const chu_li_ji_he_dai_ma = useCallback(() => {
    // const code = authCode.trim()
    // if (code.length != 6) return
    void connectServer(zhu_ji_2, ren_zheng_dai_ma)
    ji_he_ren_zheng_dai_ma('')
    que_ren_jing_gao_yin_yong.current?.setVisible(false)
  }, [zhu_ji_2, ren_zheng_dai_ma])

  return (
    <>
      <View style={yang_shi.infoContent}>
        <CheckBoxItem disabled={!zhu_ji_2} check={shi_fou_qi_yong_tong_bu} label={fan_yi('setting_sync_enable')} onChange={chu_li_ji_he_qi_yong_tong_bu} />
        <Text style={yang_shi.textAddr} size={13}>{fan_yi('setting_sync_address', { address: bian_liang_address_2 })}</Text>
        <Text style={yang_shi.text} size={13}>{fan_yi('setting_sync_status', { status: zhuang_tai_2 })}</Text>
      </View>
      <View style={yang_shi.inputContent} >
        <HostInput setHost={chu_li_geng_xin_zhu_ji} host={zhu_ji_2} disabled={shi_fou_qi_yong_tong_bu} />
      </View>
      <ConfirmAlert
        onCancel={chu_li_qu_xiao_ji_he_dai_ma}
        onConfirm={chu_li_ji_he_dai_ma}
        ref={que_ren_jing_gao_yin_yong}
        >
        <View style={yang_shi.authCodeContent}>
          <Text style={yang_shi.authCodeLabel}>{fan_yi('setting_sync_code_label')}</Text>
          <Input
            placeholder={fan_yi('setting_sync_code_input_tip')}
            value={ren_zheng_dai_ma}
            onChangeText={ji_he_ren_zheng_dai_ma}
            style={{ ...yang_shi.authCodeInput, backgroundColor: zhu_ti['c-primary-background'] }}
          />
        </View>
      </ConfirmAlert>
    </>
  )
})


const yang_shi = createStyle({
  infoContent: {
    marginTop: 5,
  },
  textAddr: {
    marginLeft: 25,
    marginTop: 5,
  },
  text: {
    marginLeft: 25,
  },
  inputContent: {
    marginTop: 8,
  },
  authCodeContent: {
    flexGrow: 1,
    flexShrink: 1,
    flexDirection: 'column',
  },
  authCodeLabel: {
    marginBottom: 5,
  },
  authCodeInput: {
    flexGrow: 1,
    flexShrink: 1,
    minWidth: 260,
    borderRadius: 4,
    // paddingTop: 2,
    // paddingBottom: 2,
    // fontSize: 14,
  },

  // tagTypeList: {
  //   flexDirection: 'row',
  //   flexWrap: 'wrap',
  // },
  // tagButton: {
  //   // marginRight: 10,
  //   borderRadius: 4,
  //   marginRight: 10,
  //   marginBottom: 10,
  // },
  // tagButtonText: {
  //   paddingLeft: 12,
  //   paddingRight: 12,
  //   paddingTop: 8,
  //   paddingBottom: 8,
  // },
})

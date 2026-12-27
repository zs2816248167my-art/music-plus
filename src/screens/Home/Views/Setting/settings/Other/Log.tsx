import { memo, useRef, useState, useEffect } from 'react'
import { View } from 'react-native'
import { getLogs, clearLogs } from '@/utils/log'
// import { gzip, ungzip } from 'pako'

import SubTitle from '../../components/SubTitle'
import Button from '../../components/Button'
import { createStyle, toast } from '@/utils/tools'
import ConfirmAlert, { type ConfirmAlertType } from '@/components/common/ConfirmAlert'
import CheckBoxItem from '../../components/CheckBoxItem'
import { useI18n } from '@/lang'
import Text from '@/components/common/Text'

export default memo(() => {
  const fan_yi = useI18n()
  const jing_gao_yin_yong = useRef<ConfirmAlertType>(null)
  const [ri_zhi_wen_ben, ji_he_ri_zhi_wen_ben] = useState('')
  const shi_fou_yi_xie_zai_yin_yong = useRef(true)
  const [shi_fou_qi_yong_tong_bu_cuo_wu_ri_zhi, ji_he_shi_fou_qi_yong_tong_bu_cuo_wu_ri_zhi] = useState(global.lx.isEnableSyncLog)
  const [shi_fou_qi_yong_hu_jie_kou_ri_zhi, ji_he_shi_fou_qi_yong_hu_jie_kou_ri_zhi] = useState(global.lx.isEnableUserApiLog)

  const huo_qu_cuo_wu_ri_zhi = () => {
    void getLogs().then(ri_zhi => {
      if (shi_fou_yi_xie_zai_yin_yong.current) return
      const ri_zhi_shu_zu = ri_zhi.split(/^----lx log----\n|\n----lx log----\n|\n----lx log----$/)
      // console.log(logArr)
      ri_zhi_shu_zu.reverse()
      ji_he_ri_zhi_wen_ben(ri_zhi_shu_zu.join('\n\n').replace(/^\n+|\n+$/, ''))
    })
  }

  const da_kai_ri_zhi_dan_chuang = () => {
    huo_qu_cuo_wu_ri_zhi()
    jing_gao_yin_yong.current?.setVisible(true)
  }

  const chu_li_qing_li_ri_zhi = () => {
    void clearLogs().then(() => {
      toast(fan_yi('setting_other_log_tip_clean_success'))
      huo_qu_cuo_wu_ri_zhi()
    })
  }

  const chu_li_ji_he_qi_yong_tong_bu_cuo_wu_ri_zhi = (qi_yong_2: boolean) => {
    ji_he_shi_fou_qi_yong_tong_bu_cuo_wu_ri_zhi(qi_yong_2)
    global.lx.isEnableSyncLog = qi_yong_2
  }

  const chu_li_ji_he_qi_yong_hu_jie_kou_ri_zhi = (qi_yong: boolean) => {
    ji_he_shi_fou_qi_yong_hu_jie_kou_ri_zhi(qi_yong)
    global.lx.isEnableUserApiLog = qi_yong
  }


  useEffect(() => {
    shi_fou_yi_xie_zai_yin_yong.current = false
    return () => {
      shi_fou_yi_xie_zai_yin_yong.current = true
    }
  }, [])

  return (
    <>
      <SubTitle title={fan_yi('setting_other_log')}>
        <View style={yang_shi.checkBox}>
          <CheckBoxItem check={shi_fou_qi_yong_tong_bu_cuo_wu_ri_zhi} label={fan_yi('setting_other_log_sync_log')} onChange={chu_li_ji_he_qi_yong_tong_bu_cuo_wu_ri_zhi} />
          <CheckBoxItem check={shi_fou_qi_yong_hu_jie_kou_ri_zhi} label={fan_yi('setting_other_log_user_api_log')} onChange={chu_li_ji_he_qi_yong_hu_jie_kou_ri_zhi} />
        </View>
        <View style={yang_shi.btn}>
          <Button onPress={da_kai_ri_zhi_dan_chuang}>{fan_yi('setting_other_log_btn_show')}</Button>
        </View>
      </SubTitle>
      <ConfirmAlert
        ref={jing_gao_yin_yong}
        cancelText={fan_yi('setting_other_log_btn_hide')}
        confirmText={fan_yi('setting_other_log_btn_clean')}
        onConfirm={chu_li_qing_li_ri_zhi}
        showConfirm={!!ri_zhi_wen_ben}
        reverseBtn={true}
        >
        <View onStartShouldSetResponder={() => true}>
          {
            ri_zhi_wen_ben
              ? <Text selectable size={13}>{ ri_zhi_wen_ben }</Text>
              : <Text size={13}>{fan_yi('setting_other_log_tip_null')}</Text>
          }
        </View>
      </ConfirmAlert>
    </>
  )
})

const yang_shi = createStyle({
  checkBox: {
    // paddingTop: 10,
    paddingBottom: 15,
    marginLeft: -25,
  },
  btn: {
    flexDirection: 'row',
  },
})

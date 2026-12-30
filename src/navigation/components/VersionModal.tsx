import { useMemo, useState, useEffect, memo, useCallback } from 'react'
import { BackHandler, View, ScrollView } from 'react-native'

import { compareVer, sizeFormate } from '@/utils'

import Button from '@/components/common/Button'
import { createStyle } from '@/utils/tools'
import { useTheme } from '@/store/theme/hook'
import { type VersionInfo } from '@/store/version/state'
import Text from '@/components/common/Text'
import { useI18n } from '@/lang'
import { useVersionDownloadProgressUpdated, useVersionInfo } from '@/store/version/hook'
import ModalContent from './ModalContent'
import { checkUpdate, downloadUpdate, hideModal, setIgnoreVersion, installDownloadedUpdate } from '@/core/version'
import { appVersion } from '@/config/appInfo'

const VersionItem = ({ version: ban_ben_2, desc: miao_shu }: VersionInfo) => {
  return (
    <View style={yang_shi.versionItem}>
      <Text style={yang_shi.label}>v{ban_ben_2}</Text>
      <Text selectable style={yang_shi.desc}>{miao_shu}</Text>
    </View>
  )
}

const Content = memo(({ title: biao_ti_2, newVersionInfo: xin_ban_ben_xin_xi }: {
  title: string
  newVersionInfo: VersionInfo | null
}) => {
  const fan_yi_2 = useI18n()

  const li_shi = useMemo(() => {
    if (!xin_ban_ben_xin_xi?.history) return []
    let shu_zu = []
    for (const ban_ben of xin_ban_ben_xin_xi?.history) {
      if (compareVer(dang_qian_ban_ben, ban_ben.version) < 0) shu_zu.push(ban_ben)
    }
    return shu_zu
  }, [xin_ban_ben_xin_xi])

  return (
    <View style={yang_shi.main}>
      <Text style={yang_shi.title}>{biao_ti_2}</Text>
      <ScrollView style={yang_shi.content} keyboardShouldPersistTaps={'always'}>
        <Text style={yang_shi.label}>{fan_yi_2('version_label_latest_ver')}{xin_ban_ben_xin_xi?.version}</Text>
        <Text style={yang_shi.label}>{fan_yi_2('version_label_current_ver')}{dang_qian_ban_ben}</Text>
        {
          xin_ban_ben_xin_xi?.desc
            ? (
                <View>
                  <Text style={yang_shi.label}>{fan_yi_2('version_label_change_log')}</Text>
                  <View style={{ paddingLeft: 10, marginTop: 5 }}>
                    <Text selectable style={yang_shi.desc}>{xin_ban_ben_xin_xi.desc}</Text>
                  </View>
                </View>
              )
            : null
        }
        {
          li_shi.length
            ? (
                <View style={yang_shi.history}>
                  <Text style={yang_shi.label}>{fan_yi_2('version_label_history')}</Text>
                  <View style={{ paddingLeft: 10, marginTop: 5 }}>
                    {li_shi.map((tiao_mu, suo_yin) => <VersionItem key={suo_yin} version={tiao_mu.version} desc={tiao_mu.desc} />)}
                  </View>
                </View>
              )
            : null
        }
      </ScrollView>
    </View>
  )
})

const dang_qian_ban_ben = appVersion
const VersionModal = ({ componentId: zu_jian_biao_shi }: { componentId: string }) => {
  const zhu_ti = useTheme()
  const fan_yi = useI18n()
  const ban_ben_xin_xi = useVersionInfo()
  const jin_du = useVersionDownloadProgressUpdated()
  const [bian_liang_ignore_an_niu, ji_he_bian_liang_ignore_an_niu] = useState({ text: fan_yi('version_btn_ignore'), show: true, disabled: false })
  const [guan_bi_an_niu_wen_ben, ji_he_guan_bi_an_niu_wen_ben] = useState(fan_yi('version_btn_close'))
  const [que_ren_an_niu, ji_he_que_ren_an_niu] = useState({ text: '', show: true, disabled: false })
  const [biao_ti, ji_he_biao_ti] = useState('')
  const [ti_shi, ji_he_ti_shi] = useState('')


  useEffect(() => {
    let bian_liang_ignore_an_niu_pei_zhi = { ...bian_liang_ignore_an_niu }
    if (ban_ben_xin_xi.isLatest) {
      ji_he_biao_ti(fan_yi('version_title_latest'))
      ji_he_ti_shi('')
      bian_liang_ignore_an_niu_pei_zhi.show = false
      ji_he_que_ren_an_niu({ text: fan_yi('version_btn_new'), show: false, disabled: true })
      ji_he_guan_bi_an_niu_wen_ben(fan_yi('version_btn_close'))
    } else if (ban_ben_xin_xi.isUnknown) {
      ji_he_biao_ti(fan_yi('version_title_unknown'))
      ji_he_ti_shi(fan_yi('version_tip_unknown'))
      bian_liang_ignore_an_niu_pei_zhi.show = false
      ji_he_que_ren_an_niu({ text: fan_yi('version_btn_failed'), show: true, disabled: false })
      ji_he_guan_bi_an_niu_wen_ben(fan_yi('version_btn_close'))
    } else {
      switch (ban_ben_xin_xi.status) {
        case 'downloading':
          ji_he_biao_ti(fan_yi('version_title_new'))
          ji_he_ti_shi(fan_yi('version_btn_downloading', {
            total: sizeFormate(jin_du.total),
            current: sizeFormate(jin_du.current),
            progress: jin_du.total ? (jin_du.current / jin_du.total * 100).toFixed(2) : '0',
          }))
          if (bian_liang_ignore_an_niu_pei_zhi.show) bian_liang_ignore_an_niu_pei_zhi.show = false
          if (!que_ren_an_niu.disabled) ji_he_que_ren_an_niu({ text: fan_yi('version_btn_update'), show: true, disabled: true })
          ji_he_guan_bi_an_niu_wen_ben(fan_yi('version_btn_min'))
          break
        case 'downloaded':
          ji_he_biao_ti(fan_yi('version_title_update'))
          ji_he_ti_shi(fan_yi('version_tip_downloaded'))
          if (bian_liang_ignore_an_niu_pei_zhi.show) bian_liang_ignore_an_niu_pei_zhi.show = false
          ji_he_que_ren_an_niu({ text: fan_yi('version_btn_update'), show: true, disabled: false })
          ji_he_guan_bi_an_niu_wen_ben(fan_yi('version_btn_close'))
          break
        case 'checking':
          ji_he_biao_ti(fan_yi('version_title_checking'))
          ji_he_ti_shi('')
          bian_liang_ignore_an_niu_pei_zhi.show = false
          ji_he_que_ren_an_niu({ text: fan_yi('version_btn_new'), show: false, disabled: true })
          ji_he_guan_bi_an_niu_wen_ben(fan_yi('version_btn_close'))
          break
        case 'error':
          ji_he_biao_ti(fan_yi('version_title_failed'))
          ji_he_ti_shi(fan_yi('version_tip_failed'))
          bian_liang_ignore_an_niu_pei_zhi.show = true
          bian_liang_ignore_an_niu_pei_zhi.disabled = false
          ji_he_que_ren_an_niu({ text: fan_yi('version_btn_failed'), show: true, disabled: false })
          ji_he_guan_bi_an_niu_wen_ben(fan_yi('version_btn_close'))
          break
        // case 'idle':
        //   break
        default:
          ji_he_biao_ti(fan_yi('version_title_new'))
          ji_he_ti_shi(fan_yi('version_tip_optional'))
          bian_liang_ignore_an_niu_pei_zhi.show = true
          bian_liang_ignore_an_niu_pei_zhi.disabled = false
          ji_he_que_ren_an_niu({ text: fan_yi('version_btn_new'), show: true, disabled: false })
          // setTip(t('version_btn_new'))
          ji_he_guan_bi_an_niu_wen_ben(fan_yi('version_btn_cancel'))
          break
      }
    }
    bian_liang_ignore_an_niu_pei_zhi.text = fan_yi('version_btn_ignore')
    ji_he_bian_liang_ignore_an_niu(bian_liang_ignore_an_niu_pei_zhi)

  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fan_yi, ban_ben_xin_xi, jin_du])

  const chu_li_qu_xiao = useCallback(() => {
    hideModal(zu_jian_biao_shi)
  }, [zu_jian_biao_shi])

  useEffect(() => {
    const fan_hui = BackHandler.addEventListener('hardwareBackPress', () => {
      chu_li_qu_xiao()
      return true
    })
    return () => { fan_hui.remove() }
  }, [chu_li_qu_xiao])
  const chu_li_bian_liang_ignore = () => {
    setIgnoreVersion(ban_ben_xin_xi.newVersion!.version)
    chu_li_qu_xiao()
  }

  const chu_li_que_ren = () => {
    if (ban_ben_xin_xi.isLatest || ban_ben_xin_xi.isUnknown) {
      void checkUpdate({ manual: true })
    } else if (ban_ben_xin_xi.status == 'downloaded') {
      void installDownloadedUpdate()
    } else if (ban_ben_xin_xi.status == 'idle' || ban_ben_xin_xi.status == 'error') {
      void downloadUpdate()
    }
  }

  return (
    <ModalContent>
      <Content title={biao_ti} newVersionInfo={ban_ben_xin_xi.newVersion} />
      { ti_shi.length ? <Text style={yang_shi.tip} color={zhu_ti['c-primary-font']}>{ti_shi}</Text> : null }
      <View style={yang_shi.btns}>
        <Button style={{ ...yang_shi.btn, backgroundColor: zhu_ti['c-button-background'] }} onPress={chu_li_qu_xiao}>
          <Text color={zhu_ti['c-button-font']}>{guan_bi_an_niu_wen_ben}</Text>
        </Button>
        {
          que_ren_an_niu.show
            ? (
                <Button disabled={que_ren_an_niu.disabled} style={{ ...yang_shi.btn, backgroundColor: zhu_ti['c-button-background'] }} onPress={chu_li_que_ren}>
                  <Text color={zhu_ti['c-button-font']}>{que_ren_an_niu.text}</Text>
                </Button>
              )
            : null
        }
        {
          bian_liang_ignore_an_niu.show
            ? (
                <Button disabled={bian_liang_ignore_an_niu.disabled} style={{ ...yang_shi.btn, backgroundColor: zhu_ti['c-button-background'] }} onPress={chu_li_bian_liang_ignore}>
                  <Text color={zhu_ti['c-button-font']}>{bian_liang_ignore_an_niu.text}</Text>
                </Button>
              )
            : null
        }
      </View>
    </ModalContent>
  )
}

const yang_shi = createStyle({
  main: {
    // flexGrow: 0,
    flexShrink: 1,
    marginTop: 15,
    marginLeft: 15,
    marginRight: 15,
    marginBottom: 20,
  },
  content: {
    flexGrow: 0,
  },
  title: {
    fontSize: 18,
    textAlign: 'center',
    marginBottom: 15,
  },
  history: {
    marginTop: 15,
  },
  versionItem: {
    marginBottom: 10,
  },
  label: {
    fontSize: 14,
    marginBottom: 2,
  },
  desc: {
    fontSize: 13,
    lineHeight: 18,
  },
  tip: {
    paddingLeft: 15,
    paddingRight: 15,
    paddingBottom: 10,
  },
  btns: {
    flexDirection: 'row',
    justifyContent: 'center',
    paddingBottom: 15,
    paddingLeft: 15,
    // paddingRight: 15,
  },
  btn: {
    flex: 1,
    paddingTop: 10,
    paddingBottom: 10,
    paddingLeft: 10,
    paddingRight: 10,
    alignItems: 'center',
    borderRadius: 4,
    marginRight: 15,
  },
})

export default VersionModal


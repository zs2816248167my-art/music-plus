import { useCallback } from 'react'
import Text from '@/components/common/Text'
import { View, TouchableOpacity, ScrollView } from 'react-native'
import { confirmDialog, createStyle } from '@/utils/tools'
import { useTheme } from '@/store/theme/hook'
import { useI18n } from '@/lang'
import { useUserApiList, state as userApiState } from '@/store/userApi'
import { useSettingValue } from '@/store/setting/hook'
import { removeUserApi, setUserApiAllowShowUpdateAlert } from '@/core/userApi'
import { BorderRadius } from '@/theme'
import CheckBox from '@/components/common/CheckBox'
import { Icon } from '@/components/common/Icon'
import settingState from '@/store/setting/state'
import apiSourceInfo from '@/utils/musicSdk/api-source-info'
import { setApiSource } from '@/core/apiSource'
import { isBuiltinUserApiId } from '@/config/builtinUserApi'

const ge_shi_hua_ban_ben_ming_cheng = (ban_ben: string) => {
  return /^\d/.test(ban_ben) ? `v${ban_ben}` : ban_ben
}
const ListItem = ({ item: tiao_mu_2, activeId: ji_huo_biao_shi, onRemove: xiang_ying_yi_chu, onChangeAllowShowUpdateAlert: xiang_ying_bian_geng_yun_xu }: {
  item: LX.UserApi.UserApiInfo
  activeId: string
  onRemove: (id: string, name: string) => void
  onChangeAllowShowUpdateAlert: (id: string, enabled: boolean) => void
}) => {
  const zhu_ti_2 = useTheme()
  const fan_yi_2 = useI18n()
  const bian_geng_yun_xu_xian_shi_geng_xin_jing_gao = (jian_cha: boolean) => {
    xiang_ying_bian_geng_yun_xu(tiao_mu_2.id, jian_cha)
  }
  const chu_li_yi_chu_2 = () => {
    xiang_ying_yi_chu(tiao_mu_2.id, tiao_mu_2.name)
  }

  return (
    <View style={{ ...yang_shi.listItem, backgroundColor: ji_huo_biao_shi == tiao_mu_2.id ? zhu_ti_2['c-primary-background-active'] : 'transparent' }}>
      <View style={yang_shi.listItemLeft}>
        <Text size={14}>
          {tiao_mu_2.name}
          {
            tiao_mu_2.version ? (
              <Text size={12} color={zhu_ti_2['c-font-label']}>{ '   ' + ge_shi_hua_ban_ben_ming_cheng(tiao_mu_2.version) }</Text>
            ) : null
          }
          {
            tiao_mu_2.author ? (
              <Text size={12} color={zhu_ti_2['c-font-label']}>{ '   ' + tiao_mu_2.author }</Text>
            ) : null
          }
        </Text>
        {
          tiao_mu_2.description ? (
            <Text size={12} color={zhu_ti_2['c-font-label']}>{tiao_mu_2.description}</Text>
          ) : null
        }
        {isBuiltinUserApiId(tiao_mu_2.id)
          ? <Text size={12} color={zhu_ti_2['c-font-label']}>{fan_yi_2('ui_builtin_source')} · {fan_yi_2('ui_builtin_source_update')}</Text>
          : <CheckBox check={tiao_mu_2.allowShowUpdateAlert} label={fan_yi_2('user_api_allow_show_update_alert')} onChange={bian_geng_yun_xu_xian_shi_geng_xin_jing_gao} size={0.86} />}
      </View>
      {!isBuiltinUserApiId(tiao_mu_2.id) ? <View style={yang_shi.listItemRight}>
        <TouchableOpacity style={yang_shi.btn} onPress={chu_li_yi_chu_2}>
          <Icon name="close" color={zhu_ti_2['c-button-font']} />
        </TouchableOpacity>
      </View> : null}
    </View>
  )
}

export interface UserApiEditModalProps {
  onSave: (rules: string) => void
  // onSourceChange: SourceSelectorProps['onSourceChange']
}
export interface UserApiEditModalType {
  show: (rules: string) => void
}


export default () => {
  const yong_hu_jie_kou_lie_biao = useUserApiList()
  const jie_kou_lai_yuan = useSettingValue('common.apiSource')
  const zhu_ti = useTheme()
  const fan_yi = useI18n()

  const chu_li_yi_chu = useCallback(async(biao_shi_2: string, ming_cheng: string) => {
    const que_ren = await confirmDialog({
      message: global.i18n.t('user_api_remove_tip', { name: ming_cheng }),
      cancelButtonText: global.i18n.t('cancel_button_text_2'),
      confirmButtonText: global.i18n.t('confirm_button_text'),
      bgClose: false,
    })
    if (!que_ren) return
    void removeUserApi([biao_shi_2]).finally(() => {
      if (settingState.setting['common.apiSource'] == biao_shi_2) {
        let fan_hui_jie_kou_biao_shi = apiSourceInfo.find(jie_kou => !jie_kou.disabled)?.id
        if (!fan_hui_jie_kou_biao_shi) fan_hui_jie_kou_biao_shi = userApiState.list[0]?.id
        setApiSource(fan_hui_jie_kou_biao_shi ?? '')
      }
    })
  }, [])
  const chu_li_bian_geng_yun_xu = useCallback((biao_shi: string, yi_qi_yong: boolean) => {
    void setUserApiAllowShowUpdateAlert(biao_shi, yi_qi_yong)
  }, [])

  return (
    <ScrollView style={yang_shi.scrollView} keyboardShouldPersistTaps={'always'}>
      <View onStartShouldSetResponder={() => true}>
        {
          yong_hu_jie_kou_lie_biao.length
            ? yong_hu_jie_kou_lie_biao.map((tiao_mu) => {
              return (
              <ListItem
                key={tiao_mu.id}
                item={tiao_mu}
                activeId={jie_kou_lai_yuan}
                onRemove={chu_li_yi_chu}
                onChangeAllowShowUpdateAlert={chu_li_bian_geng_yun_xu}
              />
              )
            })
            : <Text style={yang_shi.tipText} color={zhu_ti['c-font-label']}>{fan_yi('user_api_empty')}</Text>
        }
      </View>
    </ScrollView>
  )
}


const yang_shi = createStyle({
  scrollView: {
    paddingHorizontal: 7,
    flexGrow: 0,
  },
  list: {
    paddingBottom: 15,
    flexDirection: 'column',
  },
  listItem: {
    padding: 10,
    borderRadius: BorderRadius.normal,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  listItemLeft: {
    paddingRight: 10,
    flex: 1,
    gap: 2,
  },
  listItemRight: {
    flex: 0,
    // backgroundColor: 'rgba(0, 0, 0, 0.2)',
  },
  // btns: {
  //   padding: 5,
  // },
  btn: {
    padding: 10,
    // backgroundColor: 'rgba(0, 0, 0, 0.2)',
  },
  tipText: {
    textAlign: 'center',
    marginTop: 25,
    marginBottom: 15,
  },
})



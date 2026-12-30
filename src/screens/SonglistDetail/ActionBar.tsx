import { memo } from 'react'
import { View } from 'react-native'
import Button from '@/components/common/Button'

import { createStyle } from '@/utils/tools'
import { pop } from '@/navigation'
import { useTheme } from '@/store/theme/hook'
import commonState from '@/store/common/state'
import Text from '@/components/common/Text'
import { handleCollect, handlePlay } from './listAction'
import songlistState from '@/store/songlist/state'
import { useI18n } from '@/lang'
import { useListInfo } from './state'
// import { NAV_SHEAR_NATIVE_IDS } from '@/config/constant'

export default memo(({ componentId: zu_jian_biao_shi }: { componentId?: string }) => {
  const zhu_ti = useTheme()
  const fan_yi = useI18n()
  const xin_xi = useListInfo()

  const fan_hui = () => {
    const mu_biao_biao_shi = zu_jian_biao_shi ?? commonState.componentIds.songlistDetail
    if (mu_biao_biao_shi) void pop(mu_biao_biao_shi)
  }

  const chu_li_bo_fang_quan_bu = () => {
    if (!songlistState.listDetailInfo.info.name) return
    void handlePlay(xin_xi.id, xin_xi.source, songlistState.listDetailInfo.list)
  }

  const chu_li_bian_liang_collection = () => {
    if (!songlistState.listDetailInfo.info.name) return
    void handleCollect(xin_xi.id, xin_xi.source, songlistState.listDetailInfo.info.name || xin_xi.name)
  }

  return (
    <View style={yang_shi.container}>
      <Button onPress={chu_li_bian_liang_collection} style={yang_shi.controlBtn}>
        <Text style={{ ...yang_shi.controlBtnText, color: zhu_ti['c-button-font'] }}>{fan_yi('collect_songlist')}</Text>
      </Button>
      <Button onPress={chu_li_bo_fang_quan_bu} style={yang_shi.controlBtn}>
        <Text style={{ ...yang_shi.controlBtnText, color: zhu_ti['c-button-font'] }}>{fan_yi('play_all')}</Text>
      </Button>
      <Button onPress={fan_hui} style={yang_shi.controlBtn}>
        <Text style={{ ...yang_shi.controlBtnText, color: zhu_ti['c-button-font'] }}>{fan_yi('back')}</Text>
      </Button>
    </View>
  )
})

const yang_shi = createStyle({
  container: {
    flexDirection: 'row',
    width: '100%',
    flexGrow: 0,
    flexShrink: 0,
  },
  controlBtn: {
    flexGrow: 1,
    flexShrink: 1,
    width: '33%',
    paddingTop: 12,
    paddingBottom: 12,
    paddingLeft: 10,
    paddingRight: 10,
  },
  controlBtnText: {
    fontSize: 13,
    textAlign: 'center',
  },
})


import { forwardRef, useImperativeHandle, useMemo, useState } from 'react'
import { TouchableOpacity } from 'react-native'

import { Icon } from '@/components/common/Icon'
import { BorderWidths } from '@/theme'
import { useTheme } from '@/store/theme/hook'
import { useActiveListId, useListFetching } from '@/store/list/hook'
import listState from '@/store/list/state'
import { createStyle } from '@/utils/tools'
import Text from '@/components/common/Text'
import { LIST_IDS } from '@/config/constant'
import Loading from '@/components/common/Loading'
import { useSettingValue } from '@/store/setting/hook'

export interface ActiveListProps {
  onShowSearchBar: () => void
  onScrollToTop: () => void
}
export interface ActiveListType {
  setVisibleBar: (visible: boolean) => void
}

export default forwardRef<ActiveListType, ActiveListProps>(({ onShowSearchBar: xiang_ying_xian_shi_sou_suo_lan, onScrollToTop: xiang_ying_gun_dong_mu_biao_ding_bu }, yin_yong) => {
  const zhu_ti = useTheme()
  const dang_qian_lie_biao_shi = useActiveListId()
  const la_qu_zhong = useListFetching(dang_qian_lie_biao_shi)
  const yu_yan_biao_shi = useSettingValue('common.langId')
  const dang_qian_lie_biao_ming_cheng = useMemo(() => {
    switch (dang_qian_lie_biao_shi) {
      case LIST_IDS.TEMP:
        return global.i18n.t('list_name_temp')
      case LIST_IDS.DEFAULT:
        return global.i18n.t('list_name_default')
      case LIST_IDS.LOVE:
        return global.i18n.t('list_name_love')
      default:
        return listState.allList.find(chang_du => chang_du.id === dang_qian_lie_biao_shi)?.name ?? ''
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dang_qian_lie_biao_shi, yu_yan_biao_shi])
  const [ke_jian_lan, ji_he_ke_jian_lan] = useState(true)

  useImperativeHandle(yin_yong, () => ({
    setVisibleBar(ke_jian) {
      ji_he_ke_jian_lan(ke_jian)
    },
  }))

  const xian_shi_lie_biao = () => {
    global.app_event.changeLoveListVisible(true)
  }

  return (
    <TouchableOpacity onPress={xian_shi_lie_biao} onLongPress={xiang_ying_gun_dong_mu_biao_ding_bu} style={{ ...yang_shi.currentList, opacity: ke_jian_lan ? 1 : 0, borderBottomColor: zhu_ti['c-border-background'] }}>
      <Icon style={yang_shi.currentListIcon} color={zhu_ti['c-button-font']} name="chevron-right" size={12} />
      { la_qu_zhong ? <Loading color={zhu_ti['c-button-font']} style={yang_shi.loading} /> : null }
      <Text style={yang_shi.currentListText} numberOfLines={1} color={zhu_ti['c-button-font']}>{dang_qian_lie_biao_ming_cheng}</Text>
      <TouchableOpacity style={yang_shi.currentListBtns} onPress={xiang_ying_xian_shi_sou_suo_lan}>
        <Icon color={zhu_ti['c-button-font']} name="search-2" />
      </TouchableOpacity>
    </TouchableOpacity>
  )
})


const yang_shi = createStyle({
  currentList: {
    flexDirection: 'row',
    paddingRight: 2,
    height: 36,
    alignItems: 'center',
    borderBottomWidth: BorderWidths.normal,
    // backgroundColor: 'rgba(0,0,0,0.2)',
  },
  currentListIcon: {
    paddingLeft: 15,
    paddingRight: 10,
    // paddingTop: 10,
    // paddingBottom: 0,
  },
  currentListText: {
    flex: 1,
    // minWidth: 70,
    // paddingLeft: 10,
    paddingRight: 10,
    // paddingTop: 10,
    // paddingBottom: 10,
  },
  loading: {
    marginRight: 5,
  },
  currentListBtns: {
    width: 46,
    justifyContent: 'center',
    alignItems: 'center',
    height: '100%',
    // backgroundColor: 'rgba(0,0,0,0.2)',
  },
})

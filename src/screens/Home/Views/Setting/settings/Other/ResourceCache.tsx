import { memo, useState, useEffect } from 'react'
import { StyleSheet, View } from 'react-native'

// import { gzip, ungzip } from 'pako'

import SubTitle from '../../components/SubTitle'
import Button from '../../components/Button'
import { toast, resetNotificationPermissionCheck, confirmDialog, resetIgnoringBatteryOptimizationCheck } from '@/utils/tools'
import { getAppCacheSize, clearAppCache } from '@/utils/nativeModules/cache'
import { getCacheSize, clearCache } from '@/plugins/player/utils'
import { sizeFormate } from '@/utils'
import { useI18n } from '@/lang'
import Text from '@/components/common/Text'
import { clearMusicUrl } from '@/utils/data'

export default memo(() => {
  const fan_yi = useI18n()
  const [qing_li_zhong, ji_he_qing_li_zhong] = useState(false)
  const [huan_cun_da_xiao, ji_he_huan_cun_da_xiao] = useState<string | null>(null)
  // const setting = useGetter('common', 'setting')
  // TODO clear list cache
  // const clearCache = useDispatch('list', 'clearCache')

  const chu_li_huo_qu_ying_yong_huan_cun_da_xiao = () => {
    void Promise.all([getAppCacheSize(), getCacheSize()]).then(([da_xiao, da_xiao_2]) => {
      const ji_shu = da_xiao + da_xiao_2
      ji_he_huan_cun_da_xiao(sizeFormate(ji_shu))
    })
  }

  const chu_li_qing_li_huan_cun = () => {
    if (huan_cun_da_xiao == null) return
    void confirmDialog({
      message: fan_yi('confirm_tip'),
      confirmButtonText: fan_yi('list_remove_tip_button'),
    }).then(que_ren => {
      if (!que_ren) return
      ji_he_qing_li_zhong(true)
      void Promise.all([
        clearAppCache(),
        clearCache(),
        clearMusicUrl(),
        resetNotificationPermissionCheck(),
        resetIgnoringBatteryOptimizationCheck(),
      ]).then(() => {
        toast(fan_yi('setting_other_cache_clear_success_tip'))
      }).finally(() => {
        chu_li_huo_qu_ying_yong_huan_cun_da_xiao()
        ji_he_qing_li_zhong(false)
      })
    })
  }


  useEffect(() => {
    chu_li_huo_qu_ying_yong_huan_cun_da_xiao()
  }, [])

  return (
    <>
      <SubTitle title={fan_yi('setting__other_resource_cache')}>
        <View style={yang_shi.cacheSize}>
          <Text>{huan_cun_da_xiao == null ? fan_yi('setting_other_cache_getting') : fan_yi('setting_other_cache_size') + huan_cun_da_xiao}</Text>
        </View>
        <View style={yang_shi.clearBtn}>
          <Button disabled={qing_li_zhong} onPress={chu_li_qing_li_huan_cun}>{fan_yi('setting_other_cache_clear_btn')}</Button>
        </View>
      </SubTitle>
    </>
  )
})

const yang_shi = StyleSheet.create({
  cacheSize: {
    marginBottom: 5,
  },
  clearBtn: {
    flexDirection: 'row',
  },
})

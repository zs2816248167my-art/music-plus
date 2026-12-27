import { memo, useMemo } from 'react'
import { View } from 'react-native'

import InputItem, { type InputItemProps } from '../../components/InputItem'
import { createStyle, toast } from '@/utils/tools'
import { useSettingValue } from '@/store/setting/hook'
import { useI18n } from '@/lang'
import { updateSetting } from '@/core/common'
import { MAX_PLAYER_CACHE_SIZE_MIB } from '@/plugins/player/cache'

const zui_da_xiao = MAX_PLAYER_CACHE_SIZE_MIB
export default memo(() => {
  const fan_yi = useI18n()
  const huan_cun_da_xiao = useSettingValue('player.cacheSize')
  const ji_he_huan_cun_da_xiao = (da_xiao_4: string) => {
    updateSetting({ 'player.cacheSize': da_xiao_4 })
  }

  const da_xiao_3 = useMemo(() => {
    let da_xiao_2: number | string = parseInt(huan_cun_da_xiao)
    if (da_xiao_2 == 0 || Number.isNaN(da_xiao_2)) da_xiao_2 = ''
    else if (typeof da_xiao_2 == 'number' && da_xiao_2 > zui_da_xiao) da_xiao_2 = zui_da_xiao
    return da_xiao_2.toString()
  }, [huan_cun_da_xiao])

  const ji_he_da_xiao: InputItemProps['onChanged'] = (shu_zhi, hui_diao) => {
    let da_xiao: number | string = parseInt(shu_zhi)
    if (Number.isNaN(da_xiao) || da_xiao < 0) da_xiao = ''
    else if (da_xiao > zui_da_xiao) da_xiao = zui_da_xiao
    da_xiao = da_xiao.toString()
    hui_diao(da_xiao)
    if (huan_cun_da_xiao == da_xiao) return
    ji_he_huan_cun_da_xiao(da_xiao)
    toast(fan_yi('setting_play_cache_size_save_tip'))
  }

  return (
    <View style={yang_shi.content} >
      <InputItem
        value={da_xiao_3}
        label={fan_yi('setting_play_cache_size')}
        onChanged={ji_he_da_xiao}
        keyboardType="number-pad"
        placeholder={fan_yi('setting_play_cache_size_no_cache')} />
    </View>
  )
})

const yang_shi = createStyle({
  content: {
    marginTop: 10,
  },
})


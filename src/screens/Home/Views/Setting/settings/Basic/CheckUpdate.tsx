import { memo } from 'react'
import { View } from 'react-native'
import { checkUpdate } from '@/core/version'
import { useVersionInfo } from '@/store/version/hook'
import { useI18n } from '@/lang'
import Text from '@/components/common/Text'
import Button from '../../components/Button'
import SubTitle from '../../components/SubTitle'

export default memo(() => {
  const fan_yi = useI18n()
  const xin_xi = useVersionInfo()
  return (
    <SubTitle title={fan_yi('setting_version_update')}>
      <Text size={13}>{fan_yi('version_label_current_ver')}{xin_xi.version}</Text>
      <View style={{ flexDirection: 'row', marginTop: 10 }}>
        <Button onPress={() => { void checkUpdate({ manual: true }) }}>{fan_yi('version_btn_check')}</Button>
      </View>
    </SubTitle>
  )
})

import { memo, useRef } from 'react'
import { StyleSheet, View } from 'react-native'

import SubTitle from '../../components/SubTitle'
import Button from '../../components/Button'
import { useI18n } from '@/lang'
import ListImportExport, { type ListImportExportType } from './ListImportExport'


export default memo(() => {
  const fan_yi = useI18n()
  const lie_biao_dao_ru_dao_chu_yin_yong = useRef<ListImportExportType>(null)

  return (
    <>
      <SubTitle title={fan_yi('setting_backup_part')}>
        <View style={yang_shi.list}>
          <Button onPress={() => lie_biao_dao_ru_dao_chu_yin_yong.current?.import()}>{fan_yi('setting_backup_part_import_list')}</Button>
          <Button onPress={() => lie_biao_dao_ru_dao_chu_yin_yong.current?.export()}>{fan_yi('setting_backup_part_export_list')}</Button>
        </View>
      </SubTitle>
      <ListImportExport ref={lie_biao_dao_ru_dao_chu_yin_yong} />
    </>
  )
})

const yang_shi = StyleSheet.create({
  list: {
    flexDirection: 'row',
  },
})

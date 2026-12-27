import { useI18n } from '@/lang'
import { useTheme } from '@/store/theme/hook'
import { createStyle, getRowInfo } from '@/utils/tools'
import { useEffect, useMemo, useRef } from 'react'
import { View, FlatList } from 'react-native'

import ListItem, { type PathItem } from './ListItem'
import LoadingMask, { type LoadingMaskType } from '@/components/common/LoadingMask'


export default ({ list: lie_biao, loading: jia_zai_zhong, onSetPath: xiang_ying_ji_he_lu_jing, toParentDir: mu_biao_fu_ji_mu_lu }: {
  list: PathItem[]
  loading: boolean
  onSetPath: (item: PathItem) => void
  toParentDir: () => void
}) => {
  const fan_yi = useI18n()
  const zhu_ti = useTheme()
  const jia_zai_zhong_bian_liang_mask_yin_yong = useRef<LoadingMaskType>(null)
  const hang_xin_xi = useRef(getRowInfo('full'))
  const wan_zheng_hang = useRef({ rowNum: undefined, rowWidth: '100%' } as const)

  const ParentItemComponent = useMemo(() => (
    <View style={{ backgroundColor: zhu_ti['c-primary-light-700-alpha-900'] }}>
      <ListItem item={{
        name: '..',
        desc: fan_yi('parent_dir_name'),
        isDir: true,
        path: '',
      }} rowInfo={wan_zheng_hang.current} onPress={mu_biao_fu_ji_mu_lu} />
    </View>
  ), [fan_yi, zhu_ti, mu_biao_fu_ji_mu_lu])

  useEffect(() => {
    jia_zai_zhong_bian_liang_mask_yin_yong.current?.setVisible(jia_zai_zhong)
  }, [jia_zai_zhong])

  const ListComponent = useMemo(() => (
    <FlatList
      keyboardShouldPersistTaps={'always'}
      style={yang_shi.list}
      data={lie_biao}
      numColumns={hang_xin_xi.current.rowNum}
      renderItem={({ item: tiao_mu_2 }) => <ListItem item={tiao_mu_2} rowInfo={hang_xin_xi.current} onPress={xiang_ying_ji_he_lu_jing} />}
      keyExtractor={tiao_mu => tiao_mu.path + '/' + tiao_mu.name}
      removeClippedSubviews={true}
    />
  ), [lie_biao, xiang_ying_ji_he_lu_jing])

  // const dirList = useMemo(() => [parentDir, ...list], [list, parentDir])

  return (
    <View style={yang_shi.main}>
      {ParentItemComponent}
      {ListComponent}
      <LoadingMask ref={jia_zai_zhong_bian_liang_mask_yin_yong} />
    </View>
  )
}


const yang_shi = createStyle({
  main: {
    flexGrow: 1,
    flexShrink: 1,
    overflow: 'hidden',
  },
  list: {
    flexGrow: 1,
    flexShrink: 1,
  },
})


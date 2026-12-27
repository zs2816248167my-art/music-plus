import { useEffect, useState } from 'react'
import { View } from 'react-native'
import MusicList from './MusicList'
import MyList from './MyList'
import { animateLayoutChange } from '@/components/common/InlineOptions'
export default () => {
  const [bian_liang_expanded, ji_he_bian_liang_expanded] = useState(false)
  useEffect(() => {
    const bian_geng = (ke_jian: boolean) => { animateLayoutChange(); ji_he_bian_liang_expanded(shu_zhi => ke_jian ? !shu_zhi : false) }
    global.app_event.on('changeLoveListVisible', bian_geng)
    return () => { global.app_event.off('changeLoveListVisible', bian_geng) }
  }, [])
  return <View style={{ flex: 1 }}>
    <View style={{ height: bian_liang_expanded ? 240 : 0, overflow: 'hidden' }}><MyList /></View>
    <MusicList />
  </View>
}

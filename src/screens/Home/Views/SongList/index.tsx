import { useState } from 'react'
import { View, TouchableOpacity } from 'react-native'
import Text from '@/components/common/Text'
import Content from './Content'
import MyPlaylists from './MyPlaylists'
import { useTheme } from '@/store/theme/hook'
import SceneTransition from '@/components/common/SceneTransition'
export default () => {
  const [biao_qian_ye, ji_he_biao_qian_ye] = useState(0)
  const zhu_ti = useTheme()
  return <View style={{ flex: 1 }}>
    <View style={{ flexDirection: 'row', paddingHorizontal: 18, gap: 26 }}>
      {['发现歌单', '我的歌单'].map((biao_qian, suo_yin) => <TouchableOpacity key={biao_qian} accessibilityRole="tab" accessibilityState={{ selected: biao_qian_ye == suo_yin }} onPress={() => { ji_he_biao_qian_ye(suo_yin) }} style={{ minHeight: 48, justifyContent: 'center', borderBottomWidth: 2, borderBottomColor: biao_qian_ye == suo_yin ? zhu_ti['c-font'] : 'transparent' }}><Text size={16} color={biao_qian_ye == suo_yin ? zhu_ti['c-font'] : zhu_ti['c-font-label']}>{biao_qian}</Text></TouchableOpacity>)}
    </View>
    <SceneTransition sceneKey={String(biao_qian_ye)} direction="fade">
      {biao_qian_ye == 0 ? <View style={{ flex: 1 }}><Content /></View> : <MyPlaylists />}
    </SceneTransition>
  </View>
}

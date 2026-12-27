import { TouchableOpacity } from 'react-native'
import { navigations } from '@/navigation'
import { usePlayerMusicInfo } from '@/store/player/hook'
// import { toast } from '@/utils/tools'
import { useTheme } from '@/store/theme/hook'
import commonState from '@/store/common/state'
import playerState from '@/store/player/state'
import Text from '@/components/common/Text'
import { LIST_IDS } from '@/config/constant'
import { createStyle } from '@/utils/tools'
import { useI18n } from '@/lang'


export default ({ isHome: shi_fou_bian_liang_home, componentId: zu_jian_biao_shi }: { isHome: boolean, componentId?: string }) => {
  // const { t } = useTranslation()
  const yin_yue_xin_xi = usePlayerMusicInfo()
  const fan_yi = useI18n()
  const zhu_ti = useTheme()

  const chu_li_an_xia = () => {
    // console.log('')
    // console.log(playMusicInfo)
    navigations.pushPlayDetailScreen(zu_jian_biao_shi ?? commonState.componentIds.home!)
    // toast(global.i18n.t('play_detail_todo_tip'), 'long')
  }

  const chu_li_chang_an_xia = () => {
    const lie_biao_shi = playerState.playMusicInfo.listId
    if (!lie_biao_shi || lie_biao_shi == LIST_IDS.DOWNLOAD) return
    global.app_event.jumpListPosition()
  }
  // console.log('render title')

  const biao_ti = yin_yue_xin_xi.id ? yin_yue_xin_xi.name : fan_yi('ui_player_empty')
  // console.log(playMusicInfo)
  return (
    <TouchableOpacity style={yang_shi.container} onLongPress={chu_li_chang_an_xia} onPress={chu_li_an_xia} activeOpacity={0.7} >
      <Text size={14} style={{ fontWeight: '500' }} color={zhu_ti['c-font']} numberOfLines={1}>
        {biao_ti}{yin_yue_xin_xi.singer ? <Text size={14} color={zhu_ti['c-font-label']}> · {yin_yue_xin_xi.singer}</Text> : null}
      </Text>
    </TouchableOpacity>
  )
}
// const Singer = () => {
//   const playMusicInfo = useGetter('player', 'playMusicInfo')
//   return (
//     <View style={{ flexGrow: 0, flexShrink: 0 }}>
//       <Text style={{ width: '100%', color: AppColors.normal }} numberOfLines={1}>
//         {playMusicInfo ? playMusicInfo.musicInfo.singer : ''}
//       </Text>
//     </View>
//   )
// }
// const MusicName = () => {
//   const playMusicInfo = useGetter('player', 'playMusicInfo')
//   return (
//     <View style={{ flexGrow: 0, flexShrink: 1 }}>
//       <Text style={{ width: '100%', color: AppColors.normal }} numberOfLines={1}>
//         {playMusicInfo ? playMusicInfo.musicInfo.name : '^-^'}
//       </Text>
//     </View>
//   )
// }

const yang_shi = createStyle({
  container: {
    width: '100%',
    paddingHorizontal: 2,
    // paddingBottom: 4,
    // height: '50%',
    // backgroundColor: 'rgba(0, 0, 0, .1)',
  },
})

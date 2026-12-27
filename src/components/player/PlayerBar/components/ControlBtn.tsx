import { TouchableOpacity, View } from 'react-native'
import { Icon } from '@/components/common/Icon'
import { useIsPlay, usePlayMusicInfo } from '@/store/player/hook'
import { useTheme } from '@/store/theme/hook'
import { playPrev, togglePlay } from '@/core/player/player'
import { createStyle } from '@/utils/tools'
import { showPlaybackQueue } from '@/components/player/PlaybackQueue'
import { useHorizontalMode } from '@/utils/hooks'

const an_niu_da_xiao = 24
const chu_li_bo_fang_shang_yi = () => {
  void playPrev()
}

const PlayPrevBtn = () => {
  const zhu_ti_3 = useTheme()
  const yi_qi_yong_2 = !!usePlayMusicInfo().musicInfo

  return (
    <TouchableOpacity disabled={!yi_qi_yong_2} style={[yang_shi.cotrolBtn, { opacity: yi_qi_yong_2 ? 1 : 0.35 }]} activeOpacity={0.5} onPress={chu_li_bo_fang_shang_yi} accessibilityRole="button" accessibilityLabel={global.i18n.t('ui_previous')}>
      <Icon name='prevMusic' color={zhu_ti_3['c-button-font']} size={an_niu_da_xiao} />
    </TouchableOpacity>
  )
}

const QueueBtn = () => {
  const zhu_ti_2 = useTheme()
  return <TouchableOpacity style={yang_shi.cotrolBtn} activeOpacity={0.5} onPress={showPlaybackQueue} accessibilityRole="button" accessibilityLabel="播放队列">
    <Icon name="menu" color={zhu_ti_2['c-font']} size={22} />
  </TouchableOpacity>
}

const TogglePlayBtn = () => {
  const shi_fou_bo_fang = useIsPlay()
  const zhu_ti = useTheme()
  const yi_qi_yong = !!usePlayMusicInfo().musicInfo

  return (
    <TouchableOpacity disabled={!yi_qi_yong} style={[yang_shi.cotrolBtn, { opacity: yi_qi_yong ? 1 : 0.35 }]} activeOpacity={0.5} onPress={togglePlay} accessibilityRole="button" accessibilityLabel={global.i18n.t(shi_fou_bo_fang ? 'ui_pause' : 'ui_play')}>
      <View style={[yang_shi.playCircle, { borderColor: zhu_ti['c-font-label'] }]}>
        <Icon name={shi_fou_bo_fang ? 'pause' : 'play'} color={zhu_ti['c-font']} size={15} />
      </View>
    </TouchableOpacity>
  )
}

export default () => {
  const shi_fou_heng_xiang_mo_shi = useHorizontalMode()
  return (
    <>
      {/* <TouchableOpacity activeOpacity={0.5} onPress={toggleNextPlayMode}>
        <Text style={{ ...styles.cotrolBtn }}>
          <Icon name={playModeIcon} style={{ color: theme.secondary10 }} size={18} />
        </Text>
      </TouchableOpacity>
    */}
      {/* {btnPrev} */}
      { shi_fou_heng_xiang_mo_shi ? <PlayPrevBtn /> : null }
      <TogglePlayBtn />
      <QueueBtn />
    </>
  )
}


const yang_shi = createStyle({
  cotrolBtn: {
    width: 48,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',

    // backgroundColor: '#ccc',
    shadowOpacity: 1,
    textShadowRadius: 1,
  },
  playCircle: { width: 33, height: 33, borderWidth: 1.5, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
})

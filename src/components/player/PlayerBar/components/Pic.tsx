import { StyleSheet, TouchableOpacity } from 'react-native'
import { navigations } from '@/navigation'
import { usePlayerMusicInfo } from '@/store/player/hook'
import { scaleSizeH } from '@/utils/pixelRatio'
import commonState from '@/store/common/state'
import playerState from '@/store/player/state'
import { LIST_IDS, NAV_SHEAR_NATIVE_IDS } from '@/config/constant'
import Image from '@/components/common/Image'
import { useCallback } from 'react'
import { setLoadErrorPicUrl, setMusicInfo } from '@/core/player/playInfo'

const tu_pian_gao_du = scaleSizeH(46)

const yang_shi = StyleSheet.create({
  image: {
    width: tu_pian_gao_du,
    height: tu_pian_gao_du,
    borderRadius: tu_pian_gao_du / 2,
  },
  disc: { width: tu_pian_gao_du + 12, height: tu_pian_gao_du + 12, padding: 6, borderRadius: (tu_pian_gao_du + 12) / 2, backgroundColor: '#09090D' },
})

export default ({ isHome: shi_fou_bian_liang_home, componentId: zu_jian_biao_shi }: { isHome: boolean, componentId?: string }) => {
  const yin_yue_xin_xi = usePlayerMusicInfo()
  const chu_li_an_xia = () => {
    // console.log('')
    // console.log(playMusicInfo)
    navigations.pushPlayDetailScreen(zu_jian_biao_shi ?? commonState.componentIds.home!)

    // toast(global.i18n.t('play_detail_todo_tip'), 'long')
  }

  const chu_li_chang_an_xia = () => {
    if (!shi_fou_bian_liang_home) return
    const lie_biao_shi = playerState.playMusicInfo.listId
    if (!lie_biao_shi || lie_biao_shi == LIST_IDS.DOWNLOAD) return
    global.app_event.jumpListPosition()
  }

  const chu_li_cuo_wu = useCallback((di_zhi: string | number) => {
    setLoadErrorPicUrl(di_zhi as string)
    setMusicInfo({
      pic: null,
    })
  }, [])

  return (
    <TouchableOpacity style={yang_shi.disc} onLongPress={chu_li_chang_an_xia} onPress={chu_li_an_xia} activeOpacity={0.7} accessibilityRole="button" accessibilityLabel={global.i18n.t('ui_open_player')}>
      <Image url={yin_yue_xin_xi.pic} nativeID={NAV_SHEAR_NATIVE_IDS.playDetail_pic} style={yang_shi.image} onError={chu_li_cuo_wu} />
    </TouchableOpacity>
  )
}


// const styles = StyleSheet.create({
//   playInfoImg: {

//   },
// })

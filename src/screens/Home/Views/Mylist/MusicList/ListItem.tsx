import { memo, useEffect, useRef } from 'react'
import { View, TouchableOpacity } from 'react-native'
import { LIST_ITEM_HEIGHT } from '@/config/constant'
// import { BorderWidths } from '@/theme'
import { Icon } from '@/components/common/Icon'
import { createStyle, type RowInfo } from '@/utils/tools'
import { useTheme } from '@/store/theme/hook'
import { useAssertApiSupport } from '@/store/common/hook'
import { scaleSizeH } from '@/utils/pixelRatio'
import Text from '@/components/common/Text'
import Badge from '@/components/common/Badge'
import Image from '@/components/common/Image'
import { getDesignTokens } from '@/theme/design'
import { prefetchMusicUrl } from '@/core/player/player'

export const ITEM_HEIGHT = scaleSizeH(LIST_ITEM_HEIGHT)


export default memo(({ item: tiao_mu, index: suo_yin, activeIndex: ji_huo_suo_yin, onPress: xiang_ying_an_xia, onShowMenu: xiang_ying_xian_shi_cai_dan, onLongPress: xiang_ying_chang_an_xia, isSelected: shi_fou_xuan_zhong, rowInfo: hang_xin_xi, isShowAlbumName: shi_fou_xian_shi_zhuan_ji_ming_cheng, isShowInterval: shi_fou_xian_shi_chang }: {
  item: LX.Music.MusicInfo
  index: number
  activeIndex: number
  onPress: (item: LX.Music.MusicInfo, index: number) => void
  onLongPress: (item: LX.Music.MusicInfo, index: number) => void
  onShowMenu: (item: LX.Music.MusicInfo, index: number, position: { x: number, y: number, w: number, h: number }) => void
  isSelected: boolean
  rowInfo: RowInfo
  isShowAlbumName: boolean
  isShowInterval: boolean
}) => {
  const zhu_ti = useTheme()
  const yan_se_zu = getDesignTokens(zhu_ti)

  const shi_fou_bian_liang_supported = useAssertApiSupport(tiao_mu.source)
  const geng_duo_an_niu_yin_yong = useRef<TouchableOpacity>(null)
  const yu_re_ding_shi_qi_yin_yong = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => () => {
    if (yu_re_ding_shi_qi_yin_yong.current != null) {
      clearTimeout(yu_re_ding_shi_qi_yin_yong.current)
      yu_re_ding_shi_qi_yin_yong.current = null
    }
  }, [])
  const chu_li_an_xia_kai_shi = () => {
    if (yu_re_ding_shi_qi_yin_yong.current != null) clearTimeout(yu_re_ding_shi_qi_yin_yong.current)
    yu_re_ding_shi_qi_yin_yong.current = setTimeout(() => {
      yu_re_ding_shi_qi_yin_yong.current = null
      prefetchMusicUrl(tiao_mu)
    }, 90)
  }
  const chu_li_an_xia_jie_shu = () => {
    if (yu_re_ding_shi_qi_yin_yong.current != null) {
      clearTimeout(yu_re_ding_shi_qi_yin_yong.current)
      yu_re_ding_shi_qi_yin_yong.current = null
    }
  }
  const chu_li_xian_shi_cai_dan = () => {
    if (geng_duo_an_niu_yin_yong.current?.measure) {
      geng_duo_an_niu_yin_yong.current.measure((bian_liang_fx, bian_liang_fy, kuan_du, gao_du, xiang_su, bian_liang_py) => {
        // console.log(fx, fy, width, height, px, py)
        xiang_ying_xian_shi_cai_dan(tiao_mu, suo_yin, { x: Math.ceil(xiang_su), y: Math.ceil(bian_liang_py), w: Math.ceil(kuan_du), h: Math.ceil(gao_du) })
      })
    }
  }
  const ji_huo = ji_huo_suo_yin == suo_yin

  const ge_shou = `${tiao_mu.singer}${shi_fou_xian_shi_zhuan_ji_ming_cheng && tiao_mu.meta.albumName ? ` · ${tiao_mu.meta.albumName}` : ''}`

  return (
    <View style={{ ...yang_shi.listItem, width: hang_xin_xi.rowWidth, height: ITEM_HEIGHT, backgroundColor: shi_fou_xuan_zhong ? zhu_ti['c-primary-background-hover'] : 'rgba(0,0,0,0)', opacity: shi_fou_bian_liang_supported ? 1 : 0.5 }}>
      <TouchableOpacity style={yang_shi.listItemLeft} onPressIn={chu_li_an_xia_kai_shi} onPressOut={chu_li_an_xia_jie_shu} onPress={() => { xiang_ying_an_xia(tiao_mu, suo_yin) }} onLongPress={() => { xiang_ying_chang_an_xia(tiao_mu, suo_yin) }}>
        {
          <View style={yang_shi.artwork}>
            <Image url={tiao_mu.meta.picUrl} style={yang_shi.artwork} />
            {ji_huo ? <View style={yang_shi.activeCover}><Icon name="play-outline" size={14} color={yan_se_zu.accent} /></View> : null}
          </View>
        }
        <View style={yang_shi.itemInfo}>
          {/* <View style={styles.listItemTitle}> */}
          <Text size={16} color={yan_se_zu.text} numberOfLines={1}>{tiao_mu.name}</Text>
          {/* </View> */}
          <View style={yang_shi.listItemSingle}>
            <Badge>{tiao_mu.source.toUpperCase()}</Badge>
            <Text style={yang_shi.listItemSingleText} size={11} color={ji_huo ? zhu_ti['c-primary-alpha-200'] : zhu_ti['c-500']} numberOfLines={1}>
              {ge_shou}
            </Text>
          </View>
        </View>
        {
          shi_fou_xian_shi_chang ? (
            <Text size={12} color={ji_huo ? zhu_ti['c-primary-alpha-400'] : zhu_ti['c-250']} numberOfLines={1}>{tiao_mu.interval}</Text>
          ) : null
        }
      </TouchableOpacity>
      {/* <View style={styles.listItemRight}> */}
      <TouchableOpacity onPress={chu_li_xian_shi_cai_dan} ref={geng_duo_an_niu_yin_yong} style={yang_shi.moreButton}>
        <Icon name="dots-vertical" style={{ color: zhu_ti['c-350'] }} size={12} />
      </TouchableOpacity>
      {/* </View> */}
    </View>
  )
}, (shang_yi_shu_xing, xia_yi_shu_xing) => {
  return !!(shang_yi_shu_xing.item === xia_yi_shu_xing.item &&
    shang_yi_shu_xing.index === xia_yi_shu_xing.index &&
    shang_yi_shu_xing.isShowAlbumName === xia_yi_shu_xing.isShowAlbumName &&
    shang_yi_shu_xing.isShowInterval === xia_yi_shu_xing.isShowInterval &&
    shang_yi_shu_xing.activeIndex === xia_yi_shu_xing.activeIndex &&
    shang_yi_shu_xing.isSelected === xia_yi_shu_xing.isSelected
  )
})


const yang_shi = createStyle({
  listItem: {
    paddingLeft: 18,
    borderRadius: 0,
    // width: '50%',
    flexDirection: 'row',
    flexWrap: 'nowrap',
    // paddingLeft: 10,
    paddingRight: 2,
    alignItems: 'center',
    // borderBottomWidth: BorderWidths.normal,
  },
  listItemLeft: {
    flex: 1,
    flexGrow: 1,
    flexShrink: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  sn: {
    width: 38,
    // fontSize: 12,
    textAlign: 'center',
    // backgroundColor: 'rgba(0,0,0,0.2)',
    paddingLeft: 3,
    paddingRight: 3,
  },
  itemInfo: {
    paddingLeft: 12,
    flexGrow: 1,
    flexShrink: 1,
    // paddingTop: 10,
    // paddingBottom: 10,
    paddingRight: 2,
  },
  // listItemTitle: {
  //   flexGrow: 0,
  //   flexShrink: 1,
  // },
  listItemSingle: {
    paddingTop: 3,
    flexDirection: 'row',
    // alignItems: 'flex-end',
  },
  listItemSingleText: {
    // backgroundColor: 'rgba(0,0,0,0.2)',
    flexGrow: 0,
    flexShrink: 1,
    fontWeight: '300',
    // fontSize: 15,
  },
  // listItemBadge: {
  //   // fontSize: 10,
  //   paddingLeft: 5,
  //   paddingTop: 2,
  //   alignSelf: 'flex-start',
  // },
  listItemRight: {
    flexGrow: 0,
    flexShrink: 0,
    flexBasis: 'auto',
    justifyContent: 'center',
  },

  moreButton: {
    height: '80%',
    paddingLeft: 16,
    paddingRight: 16,
    // paddingTop: 10,
    // paddingBottom: 10,
    // backgroundColor: 'rgba(0,0,0,0.2)',
    justifyContent: 'center',
  },
  artwork: { width: 46, height: 46, borderRadius: 4 },
  activeCover: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: 4, backgroundColor: 'rgba(13, 13, 18, 0.55)', alignItems: 'center', justifyContent: 'center' },
})

import { memo, useEffect, useRef, useState } from 'react'
import { View, TouchableOpacity } from 'react-native'
// import Button from '@/components/common/Button'
import Text from '@/components/common/Text'
import Badge, { type BadgeType } from '@/components/common/Badge'
import { Icon } from '@/components/common/Icon'
import { useI18n } from '@/lang'
import { useTheme } from '@/store/theme/hook'
import { scaleSizeH } from '@/utils/pixelRatio'
import { LIST_ITEM_HEIGHT } from '@/config/constant'
import { createStyle, type RowInfo } from '@/utils/tools'
import Image from '@/components/common/Image'
import { getDesignTokens } from '@/theme/design'
import { getPicPath } from '@/core/music'
import { prefetchMusicUrl } from '@/core/player/player'

export const ITEM_HEIGHT = scaleSizeH(LIST_ITEM_HEIGHT)

const coverQueue = new Set<() => Promise<void>>()
let activeCovers = 0
const drainCovers = () => {
  for (const load of coverQueue) {
    if (activeCovers >= 4) break
    coverQueue.delete(load)
    activeCovers++
    void load().catch(() => {}).finally(() => {
      activeCovers--
      drainCovers()
    })
  }
}

const useQualityTag = (yin_yue_xin_xi: LX.Music.MusicInfoOnline) => {
  const fan_yi = useI18n()
  let xin_xi: { type: BadgeType | null, text: string } = { type: null, text: '' }
  if (yin_yue_xin_xi.meta._qualitys.flac ?? yin_yue_xin_xi.meta._qualitys.ape) {
    xin_xi.type = 'secondary'
    xin_xi.text = fan_yi('quality_lossless')
  } else if (yin_yue_xin_xi.meta._qualitys['320k']) {
    xin_xi.type = 'tertiary'
    xin_xi.text = fan_yi('quality_high_quality')
  }

  return xin_xi
}

export default memo(({ item: tiao_mu, index: suo_yin, showSource: xian_shi_lai_yuan, onPress: xiang_ying_an_xia, onLongPress: xiang_ying_chang_an_xia, onShowMenu: xiang_ying_xian_shi_cai_dan, isSelected: shi_fou_xuan_zhong, rowInfo: hang_xin_xi, isShowAlbumName: shi_fou_xian_shi_zhuan_ji_ming_cheng, isShowInterval: shi_fou_xian_shi_chang }: {
  item: LX.Music.MusicInfoOnline
  index: number
  showSource?: boolean
  onPress: (item: LX.Music.MusicInfoOnline, index: number) => void
  onLongPress: (item: LX.Music.MusicInfoOnline, index: number) => void
  onShowMenu: (item: LX.Music.MusicInfoOnline, index: number, position: { x: number, y: number, w: number, h: number }) => void
  isSelected: boolean
  rowInfo: RowInfo
  isShowAlbumName: boolean
  isShowInterval: boolean
}) => {
  const zhu_ti = useTheme()
  const yan_se_zu = getDesignTokens(zhu_ti)
  const [feng_mian_di_zhi, ji_he_feng_mian_di_zhi] = useState(tiao_mu.meta.picUrl)

  useEffect(() => {
    let shi_fou_ji_huo = true
    const dang_qian_feng_mian_di_zhi = tiao_mu.meta.picUrl
    ji_he_feng_mian_di_zhi(dang_qian_feng_mian_di_zhi)
    if (dang_qian_feng_mian_di_zhi) return () => { shi_fou_ji_huo = false }

    const load = async() => {
      const di_zhi = await getPicPath({ musicInfo: tiao_mu })
      if (!shi_fou_ji_huo || !di_zhi) return
      tiao_mu.meta.picUrl = di_zhi
      ji_he_feng_mian_di_zhi(di_zhi)
    }
    coverQueue.add(load)
    drainCovers()
    return () => {
      shi_fou_ji_huo = false
      coverQueue.delete(load)
    }
  }, [tiao_mu])

  const geng_duo_an_niu_yin_yong = useRef<TouchableOpacity>(null)
  const yu_re_ding_shi_qi_yin_yong = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => () => {
    if (yu_re_ding_shi_qi_yin_yong.current != null) {
      clearTimeout(yu_re_ding_shi_qi_yin_yong.current)
      yu_re_ding_shi_qi_yin_yong.current = null
    }
  }, [tiao_mu])
  const chu_li_an_xia_kai_shi = () => {
    if (yu_re_ding_shi_qi_yin_yong.current != null) clearTimeout(yu_re_ding_shi_qi_yin_yong.current)
    yu_re_ding_shi_qi_yin_yong.current = setTimeout(() => {
      yu_re_ding_shi_qi_yin_yong.current = null
      prefetchMusicUrl(tiao_mu)
    }, 20)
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
  const biao_qian_xin_xi = useQualityTag(tiao_mu)

  const ge_shou = `${tiao_mu.singer}${shi_fou_xian_shi_zhuan_ji_ming_cheng && tiao_mu.meta.albumName ? ` · ${tiao_mu.meta.albumName}` : ''}`

  return (
    <View style={{ ...yang_shi.listItem, width: hang_xin_xi.rowWidth, height: ITEM_HEIGHT, backgroundColor: shi_fou_xuan_zhong ? zhu_ti['c-primary-background-hover'] : 'rgba(0,0,0,0)' }}>
      <TouchableOpacity style={yang_shi.listItemLeft} onPressIn={chu_li_an_xia_kai_shi} onPressOut={chu_li_an_xia_jie_shu} onPress={() => { xiang_ying_an_xia(tiao_mu, suo_yin) }} onLongPress={() => { xiang_ying_chang_an_xia(tiao_mu, suo_yin) }}>
        <Image url={feng_mian_di_zhi} style={yang_shi.artwork} />
        <View style={yang_shi.itemInfo}>
          <Text numberOfLines={1} size={16} color={yan_se_zu.text}>{tiao_mu.name}</Text>
          <View style={yang_shi.listItemSingle}>
            { biao_qian_xin_xi.type ? <Badge type={biao_qian_xin_xi.type}>{biao_qian_xin_xi.text}</Badge> : null }
            { xian_shi_lai_yuan ? <Badge type="tertiary">{tiao_mu.source}</Badge> : null }
            <Text style={yang_shi.listItemSingleText} size={11} color={zhu_ti['c-500']} numberOfLines={1}>{ge_shou}</Text>
          </View>
        </View>
        {
          shi_fou_xian_shi_chang ? (
            <Text size={12} color={zhu_ti['c-250']} numberOfLines={1}>{tiao_mu.interval}</Text>
          ) : null
        }
      </TouchableOpacity>
     <TouchableOpacity onPress={chu_li_xian_shi_cai_dan} ref={geng_duo_an_niu_yin_yong} style={yang_shi.moreButton}>
        <Icon name="dots-vertical" style={{ color: zhu_ti['c-350'] }} size={12} />
      </TouchableOpacity>
    </View>
  )
}, (shang_yi_shu_xing, xia_yi_shu_xing) => {
  return !!(shang_yi_shu_xing.item === xia_yi_shu_xing.item &&
    shang_yi_shu_xing.index === xia_yi_shu_xing.index &&
    shang_yi_shu_xing.isShowAlbumName === xia_yi_shu_xing.isShowAlbumName &&
    shang_yi_shu_xing.isShowInterval === xia_yi_shu_xing.isShowInterval &&
    shang_yi_shu_xing.isSelected === xia_yi_shu_xing.isSelected &&
    shang_yi_shu_xing.showSource === xia_yi_shu_xing.showSource
  )
})

const yang_shi = createStyle({
  listItem: {
    paddingLeft: 18,
    borderRadius: 0,
    // width: '100%',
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
    paddingRight: 2,
    // paddingTop: 10,
    // paddingBottom: 10,
  },
  // listItemTitle: {
  //   // backgroundColor: 'rgba(0,0,0,0.2)',
  //   flexGrow: 0,
  //   flexShrink: 1,
  //   // fontSize: 15,
  // },
  listItemSingle: {
    paddingTop: 2,
    flexDirection: 'row',
    alignItems: 'center',
    // alignItems: 'flex-end',
    // backgroundColor: 'rgba(0,0,0,0.2)',
  },
  listItemTimeLabel: {
    marginRight: 5,
    fontWeight: '400',
  },
  listItemSingleText: {
    // fontSize: 13,
    // paddingTop: 2,
    flexGrow: 0,
    flexShrink: 1,
    fontWeight: '300',
  },
  listItemBadge: {
    // fontSize: 10,
    paddingLeft: 5,
    paddingTop: 2,
    alignSelf: 'flex-start',
  },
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
})


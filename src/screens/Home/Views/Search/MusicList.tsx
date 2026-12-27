import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react'
import { TouchableOpacity, View } from 'react-native'
import OnlineList, { type OnlineListType, type OnlineListProps } from '@/components/OnlineList'
import { search } from '@/core/search/music'
import searchMusicState, { type Source } from '@/store/search/music/state'
import Image from '@/components/common/Image'
import Text from '@/components/common/Text'
import { Icon } from '@/components/common/Icon'
import { searchArtist, type ArtistSearchResult } from '@/core/music/artist'
import { useTheme } from '@/store/theme/hook'
import { getDesignTokens } from '@/theme/design'
import commonState from '@/store/common/state'
import { navigations } from '@/navigation'
import { toast } from '@/utils/tools'

// export type MusicListProps = Pick<OnlineListProps,
// 'onLoadMore'
// | 'onPlayList'
// | 'onRefresh'
// >

export interface MusicListType {
  loadList: (text: string, source: Source) => void
}

export default forwardRef<MusicListType, {}>((shu_xing, yin_yong) => {
  const lie_biao_yin_yong = useRef<OnlineListType>(null)
  const sou_suo_xin_xi_yin_yong = useRef<{ text: string, source: Source }>({ text: '', source: 'kw' })
  const shi_fou_yi_xie_zai_yin_yong = useRef(false)
  const ge_shou_qing_qiu_yin_yong = useRef(0)
  const [ge_shou_jie_guo, ji_he_ge_shou_jie_guo] = useState<ArtistSearchResult | null>(null)
  const jia_zai_ge_shou = (wen_ben_2: string, lai_yuan_2: Source) => {
    const qing_qiu = ++ge_shou_qing_qiu_yin_yong.current
    ji_he_ge_shou_jie_guo(null)
    if (!wen_ben_2.trim()) return
    void searchArtist(wen_ben_2, lai_yuan_2).then(jie_guo_2 => {
      if (!shi_fou_yi_xie_zai_yin_yong.current && qing_qiu == ge_shou_qing_qiu_yin_yong.current) ji_he_ge_shou_jie_guo(jie_guo_2)
    }).catch(() => {})
  }
  useImperativeHandle(yin_yong, () => ({
    async loadList(wen_ben, lai_yuan) {
      sou_suo_xin_xi_yin_yong.current = { text: wen_ben, source: lai_yuan }
      jia_zai_ge_shou(wen_ben, lai_yuan)
      // const listDetailInfo = searchMusicState.listDetailInfo
      lie_biao_yin_yong.current?.setList([], false, lai_yuan == 'all')
      if (searchMusicState.searchText == wen_ben && searchMusicState.source == lai_yuan && searchMusicState.listInfos[searchMusicState.source]!.list.length) {
        requestAnimationFrame(() => {
          lie_biao_yin_yong.current?.setList(searchMusicState.listInfos[searchMusicState.source]!.list, false, lai_yuan == 'all')
        })
      } else {
        lie_biao_yin_yong.current?.setStatus('loading')
        const ye_ma_3 = 1
        sou_suo_xin_xi_yin_yong.current.text = wen_ben
        sou_suo_xin_xi_yin_yong.current.source = lai_yuan
        return search(wen_ben, ye_ma_3, lai_yuan).then((lie_biao_3) => {
          // const result = setListInfo(listDetail, id, page)
          if (shi_fou_yi_xie_zai_yin_yong.current) return
          requestAnimationFrame(() => {
            lie_biao_yin_yong.current?.setList(lie_biao_3, false, lai_yuan == 'all')
            lie_biao_yin_yong.current?.setStatus(searchMusicState.listInfos[searchMusicState.source]!.maxPage <= ye_ma_3 ? 'end' : 'idle')
          })
        }).catch(() => {
          lie_biao_yin_yong.current?.setStatus('error')
        })
      }
    },
  }), [])

  useEffect(() => {
    shi_fou_yi_xie_zai_yin_yong.current = false
    return () => {
      shi_fou_yi_xie_zai_yin_yong.current = true
    }
  }, [])


  const chu_li_shua_xin: OnlineListProps['onRefresh'] = () => {
    const ye_ma_2 = 1
    jia_zai_ge_shou(sou_suo_xin_xi_yin_yong.current.text, sou_suo_xin_xi_yin_yong.current.source)
    lie_biao_yin_yong.current?.setStatus('refreshing')
    search(sou_suo_xin_xi_yin_yong.current.text, ye_ma_2, sou_suo_xin_xi_yin_yong.current.source).then((lie_biao_2) => {
      // const result = setListInfo(listDetail, searchMusicState.listDetailInfo.id, page)
      if (shi_fou_yi_xie_zai_yin_yong.current) return
      lie_biao_yin_yong.current?.setList(lie_biao_2, false, sou_suo_xin_xi_yin_yong.current.source == 'all')
      lie_biao_yin_yong.current?.setStatus(searchMusicState.listInfos[sou_suo_xin_xi_yin_yong.current.source]!.maxPage <= ye_ma_2 ? 'end' : 'idle')
    }).catch(() => {
      lie_biao_yin_yong.current?.setStatus('error')
    })
  }
  const chu_li_jia_zai_geng_duo: OnlineListProps['onLoadMore'] = () => {
    lie_biao_yin_yong.current?.setStatus('loading')
    const xin_xi = searchMusicState.listInfos[sou_suo_xin_xi_yin_yong.current.source]!
    const ye_ma = xin_xi?.list.length ? xin_xi.page + 1 : 1
    search(sou_suo_xin_xi_yin_yong.current.text, ye_ma, sou_suo_xin_xi_yin_yong.current.source).then((lie_biao) => {
      // const result = setListInfo(listDetail, searchMusicState.listDetailInfo.id, page)
      if (shi_fou_yi_xie_zai_yin_yong.current) return
      lie_biao_yin_yong.current?.setList(lie_biao, true, sou_suo_xin_xi_yin_yong.current.source == 'all')
      lie_biao_yin_yong.current?.setStatus(xin_xi.maxPage <= ye_ma ? 'end' : 'idle')
    }).catch(() => {
      lie_biao_yin_yong.current?.setStatus('error')
    })
  }

  return <OnlineList
    ref={lie_biao_yin_yong}
    onRefresh={chu_li_shua_xin}
    onLoadMore={chu_li_jia_zai_geng_duo}
    ListHeaderComponent={ge_shou_jie_guo ? <ArtistSearchCard result={ge_shou_jie_guo} /> : null}
    checkHomePagerIdle
  />
})

const ArtistSearchCard = ({ result: jie_guo }: { result: ArtistSearchResult }) => {
  const zhu_ti = useTheme()
  const yan_se_zu = getDesignTokens(zhu_ti)
  const { artist: ge_shou, aliases: bian_liang_aliases, songCount: ge_qu_ji_shu, albumCount: zhuan_ji_shu } = jie_guo
  const da_kai_ge_shou = () => {
    const bian_liang_home_biao_shi = commonState.componentIds.home
    if (!bian_liang_home_biao_shi) return
    void navigations.pushArtistScreen(bian_liang_home_biao_shi, ge_shou).catch(() => { toast('歌手主页打开失败，请重试') })
  }
  const xiang_qing = [ge_shou.source == 'wy' ? '网易云音乐' : 'QQ音乐', ge_qu_ji_shu != null ? `${ge_qu_ji_shu} 首歌曲` : '', zhuan_ji_shu != null ? `${zhuan_ji_shu} 张专辑` : ''].filter(Boolean).join(' · ')
  return <View style={{ paddingHorizontal: 18, paddingTop: 4 }}>
    <TouchableOpacity accessibilityRole="button" accessibilityLabel={`打开 ${ge_shou.name} 的歌手主页`} onPress={da_kai_ge_shou} activeOpacity={0.72}
      style={{ minHeight: 92, flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: yan_se_zu.border }}>
      <Image url={ge_shou.avatar} style={{ width: 62, height: 62, borderRadius: 31, backgroundColor: yan_se_zu.surface }} />
      <View style={{ flex: 1, minWidth: 0, marginLeft: 15, marginRight: 10 }}>
        <Text size={12} color={yan_se_zu.muted} numberOfLines={1}>歌手主页 · {ge_shou.source == 'wy' ? '网易云音乐' : 'QQ音乐'}</Text>
        <Text size={16} numberOfLines={1} style={{ marginTop: 4, fontWeight: '600' }}>
          <Text size={16} color={yan_se_zu.accent} style={{ fontWeight: '600' }}>{ge_shou.name}</Text>
          {bian_liang_aliases[0] ? <Text size={14} color={yan_se_zu.muted}> ({bian_liang_aliases[0]})</Text> : null}
        </Text>
        <Text size={12} color={yan_se_zu.muted} numberOfLines={1} style={{ marginTop: 4 }}>{xiang_qing}</Text>
      </View>
      <Icon name="chevron-right" size={18} color={yan_se_zu.muted} />
    </TouchableOpacity>
  </View>
}


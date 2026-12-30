import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react'
import { ActivityIndicator, Animated, Easing, FlatList, Modal, Pressable, StyleSheet, TouchableOpacity, View } from 'react-native'
import Text from '@/components/common/Text'
import Image from '@/components/common/Image'
import { Icon } from '@/components/common/Icon'
import { getArtistIdentity, getTrackArtists, type Artist } from '@/core/music/artist'
import { useTheme } from '@/store/theme/hook'
import { getDesignTokens } from '@/theme/design'
import { navigations, useNavigationComponentDidDisappear } from '@/navigation'
import { toast } from '@/utils/tools'

export interface ArtistPickerRef { open: () => void }
export default forwardRef<ArtistPickerRef, { componentId: string, music?: LX.Music.MusicInfo | null }>(({ componentId: zu_jian_biao_shi, music: yin_yue }, yin_yong) => {
  const zhu_ti = useTheme()
  const yan_se_zu = getDesignTokens(zhu_ti)
  const [ke_jian, ji_he_ke_jian] = useState(false)
  const [ge_shou_lie_biao, ji_he_ge_shou_lie_biao] = useState<Artist[]>([])
  const [jia_zai_zhong, ji_he_jia_zai_zhong] = useState(false)
  const [cuo_wu_2, ji_he_cuo_wu] = useState('')
  const dong_hua = useRef(new Animated.Value(0)).current
  const ban_ben = useRef(0)
  const yi_da_kai = useRef(false)
  const bian_liang_closing = useRef(false)
  const guan_bi_chao_shi = useRef<ReturnType<typeof setTimeout> | null>(null)
  const yi_gua_zai = useRef(true)
  const qing_chu_guan_bi_chao_shi = useCallback(() => {
    if (guan_bi_chao_shi.current != null) {
      clearTimeout(guan_bi_chao_shi.current)
      guan_bi_chao_shi.current = null
    }
  }, [])
  const chong_zhi = useCallback(() => {
    qing_chu_guan_bi_chao_shi()
    ban_ben.current++
    yi_da_kai.current = false
    bian_liang_closing.current = false
    dong_hua.stopAnimation()
    dong_hua.setValue(0)
    if (yi_gua_zai.current) ji_he_ke_jian(false)
  }, [dong_hua, qing_chu_guan_bi_chao_shi])
  useEffect(() => {
    yi_gua_zai.current = true
    return () => {
      yi_gua_zai.current = false
      qing_chu_guan_bi_chao_shi()
      yi_da_kai.current = false
      bian_liang_closing.current = false
      dong_hua.stopAnimation()
    }
  }, [dong_hua, qing_chu_guan_bi_chao_shi])
  // Cancelling or changing songs invalidates the lookup, including single-artist auto navigation.
  useEffect(() => { chong_zhi() }, [yin_yue?.id, chong_zhi])
  useNavigationComponentDidDisappear(zu_jian_biao_shi, chong_zhi)
  const guan_bi = (bian_liang_after?: () => void) => {
    if (!yi_da_kai.current && !bian_liang_closing.current) return
    if (bian_liang_closing.current) return
    bian_liang_closing.current = true
    ban_ben.current++
    qing_chu_guan_bi_chao_shi()
    dong_hua.stopAnimation()
    let yi_wan_cheng_hui_diao = false
    const wan_cheng_guan_bi = (zhi_xing_hou_xu: boolean) => {
      if (yi_wan_cheng_hui_diao) return
      yi_wan_cheng_hui_diao = true
      qing_chu_guan_bi_chao_shi()
      yi_da_kai.current = false
      bian_liang_closing.current = false
      if (!yi_gua_zai.current) return
      ji_he_ke_jian(false)
      if (zhi_xing_hou_xu) bian_liang_after?.()
    }
    guan_bi_chao_shi.current = setTimeout(() => {
      wan_cheng_guan_bi(true)
    }, 320)
    Animated.timing(dong_hua, { toValue: 0, duration: 190, easing: Easing.in(Easing.cubic), useNativeDriver: true }).start(({ finished: yi_wan_cheng }) => {
      wan_cheng_guan_bi(yi_wan_cheng || Boolean(bian_liang_after))
    })
  }
  const bian_liang_navigate = (ge_shou: Artist) => { guan_bi(() => { void navigations.pushArtistScreen(zu_jian_biao_shi, ge_shou).catch(() => { toast('歌手页面打开失败，请重试') }) }) }
  const cha_zhao = async() => {
    if (!yin_yue) return
    const qing_qiu = ++ban_ben.current
    ji_he_jia_zai_zhong(true); ji_he_cuo_wu(''); ji_he_ge_shou_lie_biao([])
    try {
      const jie_guo = await getTrackArtists(yin_yue)
      if (qing_qiu != ban_ben.current || !yi_gua_zai.current) return
      if (jie_guo.length == 1) bian_liang_navigate(jie_guo[0])
      else {
        ji_he_ge_shou_lie_biao(jie_guo)
        // Portraits load independently so the choice panel responds immediately.
        void Promise.allSettled(jie_guo.map(getArtistIdentity)).then(tiao_mu_zu => {
          if (qing_qiu != ban_ben.current || !yi_gua_zai.current) return
          ji_he_ge_shou_lie_biao(tiao_mu_zu.map((tiao_mu_3, suo_yin) => tiao_mu_3.status == 'fulfilled' ? tiao_mu_3.value : jie_guo[suo_yin]))
        })
      }
    } catch (cuo_wu) {
      if (qing_qiu == ban_ben.current && yi_gua_zai.current) ji_he_cuo_wu(cuo_wu instanceof Error ? cuo_wu.message : '歌手资料获取失败，请重试')
    } finally { if (qing_qiu == ban_ben.current && yi_gua_zai.current) ji_he_jia_zai_zhong(false) }
  }
  useImperativeHandle(yin_yong, () => ({
    open() {
      if (!yin_yue || yi_da_kai.current) return
      yi_da_kai.current = true; bian_liang_closing.current = false
      dong_hua.setValue(0); ji_he_ke_jian(true)
      void cha_zhao()
    },
  }))
  return <Modal visible={ke_jian} transparent animationType="none" statusBarTranslucent hardwareAccelerated onRequestClose={() => { guan_bi() }}
    onShow={() => { if (yi_da_kai.current && !bian_liang_closing.current) Animated.timing(dong_hua, { toValue: 1, duration: 300, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start() }}>
    <View style={{ flex: 1, justifyContent: 'flex-end' }}>
      <Animated.View style={[StyleSheet.absoluteFillObject, { backgroundColor: '#00000099', opacity: dong_hua }]} />
      <Pressable accessibilityRole="button" accessibilityLabel="关闭歌手选择" style={StyleSheet.absoluteFillObject} onPress={() => { guan_bi() }} />
      <Animated.View accessibilityViewIsModal style={{ maxHeight: '70%', paddingBottom: 30, backgroundColor: yan_se_zu.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, opacity: dong_hua, transform: [{ translateY: dong_hua.interpolate({ inputRange: [0, 1], outputRange: [240, 0] }) }] }}>
        <View style={{ alignItems: 'center', paddingTop: 10 }}><View style={{ width: 32, height: 4, borderRadius: 2, backgroundColor: yan_se_zu.muted, opacity: 0.45 }} /></View>
        <View style={{ paddingLeft: 24, paddingRight: 12, paddingTop: 8, paddingBottom: 12, flexDirection: 'row', alignItems: 'center', borderBottomColor: yan_se_zu.border, borderBottomWidth: StyleSheet.hairlineWidth }}>
          <View style={{ flex: 1 }}><Text size={18} style={{ fontWeight: '600' }}>{ge_shou_lie_biao.length > 1 ? '该歌曲有多个歌手' : '歌手资料'}</Text>
            <Text size={12} color={yan_se_zu.muted} style={{ marginTop: 6 }}>{ge_shou_lie_biao.length > 1 ? '选择歌手，查看 TA 的音乐与专辑' : '正在寻找这首歌的创作者'}</Text></View>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel="关闭歌手选择" onPress={() => { guan_bi() }} style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}><Icon name="close" size={16} color={yan_se_zu.muted} /></TouchableOpacity>
        </View>
        {jia_zai_zhong ? <View style={{ alignItems: 'center', padding: 36 }}><ActivityIndicator color={yan_se_zu.text} /><Text size={13} color={yan_se_zu.muted} style={{ marginTop: 16 }}>正在获取歌手资料…</Text></View> : null}
        {cuo_wu_2 ? <View style={{ padding: 24 }}><Text size={13} color={yan_se_zu.muted}>{cuo_wu_2}</Text><TouchableOpacity accessibilityRole="button" onPress={() => { void cha_zhao() }} style={{ minHeight: 48, justifyContent: 'center', marginTop: 8 }}><Text size={14}>点击重试</Text></TouchableOpacity></View> : null}
        <FlatList data={ge_shou_lie_biao} keyExtractor={tiao_mu_2 => `${tiao_mu_2.source}_${tiao_mu_2.id}`} contentContainerStyle={{ paddingHorizontal: 24 }} renderItem={({ item: tiao_mu }) => <TouchableOpacity accessibilityRole="button" accessibilityLabel={`查看 ${tiao_mu.name} 的歌手主页`} onPress={() => { bian_liang_navigate(tiao_mu) }} activeOpacity={0.65} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 94, paddingVertical: 14 }}>
          <Image url={tiao_mu.avatar} style={{ width: 62, height: 62, borderRadius: 31, marginRight: 17 }} />
          <View style={{ flex: 1 }}><Text size={18} numberOfLines={2}>{tiao_mu.name}</Text><Text size={11} color={yan_se_zu.muted} style={{ marginTop: 7 }}>{tiao_mu.source == 'wy' ? '网易云音乐' : 'QQ音乐'} · 歌手</Text></View>
          <Icon name="chevron-right" size={18} color={yan_se_zu.muted} />
        </TouchableOpacity>} />
      </Animated.View>
    </View>
  </Modal>
})

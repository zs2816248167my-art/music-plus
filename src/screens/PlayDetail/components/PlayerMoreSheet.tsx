import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState, type ComponentProps } from 'react'
import { AccessibilityInfo, Animated, DeviceEventEmitter, Easing, KeyboardAvoidingView, Modal, PanResponder, Pressable, ScrollView, StyleSheet, TouchableOpacity, useWindowDimensions, View } from 'react-native'
import Text from '@/components/common/Text'
import Image from '@/components/common/Image'
import SheetIcon from 'react-native-vector-icons/Feather'
import { useTheme } from '@/store/theme/hook'
import { ThemeContext } from '@/store/theme/state'
import { useSettingValue } from '@/store/setting/hook'
import { updateSetting } from '@/core/common'
import { useTimeoutExitTimeInfo } from '@/core/player/timeoutExit'
import { formatPlayTime2 } from '@/utils/common'
import ImmersiveVisuals from '@/screens/Home/Views/Setting/settings/Player/ImmersiveVisuals'
import IsShowLyricTranslation from '@/screens/Home/Views/Setting/settings/Player/IsShowLyricTranslation'
import IsShowLyricRoma from '@/screens/Home/Views/Setting/settings/Player/IsShowLyricRoma'
import IsS2T from '@/screens/Home/Views/Setting/settings/Player/IsS2T'
import SettingVolume from './SettingPopup/settings/SettingVolume'
import SettingPlaybackRate from './SettingPopup/settings/SettingPlaybackRate'
import SettingSleepTimer from './SettingPopup/settings/SettingSleepTimer'
import SettingLrcFontSize from './SettingPopup/settings/SettingLrcFontSize'
import SettingLrcFontFamily from './SettingPopup/settings/SettingLrcFontFamily'
import SettingLrcAlign from './SettingPopup/settings/SettingLrcAlign'
import SettingQuality from './SettingPopup/settings/SettingQuality'
import LyricEditor from './LyricEditor'
import { getTrackListeningSummary, LIBRARY_EVENT, type ListeningTrackSummary } from '@/core/music/library'
import { Navigation } from 'react-native-navigation'

type Panel = 'main' | 'appearance' | 'typography' | 'sleep' | 'audio' | 'quality' | 'lyricEditor'
type IconName = ComponentProps<typeof SheetIcon>['name']
export interface PlayerMoreSheetRef { show: () => void }
interface Props { componentId?: string, music: LX.Player.MusicInfo, hasTrack: boolean, favorite: boolean, onAction: (action: string) => void }
const biao_ti_zu: Record<Panel, string> = { main: '播放设置', appearance: '歌词与粒子特效', typography: '歌词排版与翻译', sleep: '睡眠定时', audio: '音量与倍速播放', quality: '切换音质', lyricEditor: '编辑歌词' }
const ge_shi_hua_shou_ge_yi_bo_fang = (shi_jian_chuo: number | null) => {
  if (!shi_jian_chuo) return '暂无记录'
  const ri_qi = new Date(shi_jian_chuo)
  return `${ri_qi.getFullYear()}/${ri_qi.getMonth() + 1}/${ri_qi.getDate()}`
}

export default forwardRef<PlayerMoreSheetRef, Props>(({ componentId: zu_jian_biao_shi, music: yin_yue, hasTrack: you_qu_mu, favorite: shou_cang, onAction: xiang_ying_dong_zuo }, yin_yong) => {
  const { height: gao_du } = useWindowDimensions()
  const mian_ban_gao_du = gao_du * 0.74
  const zhu_ti = useTheme()
  const mian_ban_zhu_ti = useMemo(() => ({
    ...zhu_ti,
    isDark: true,
    'c-font': '#F0F0F2',
    'c-font-label': '#99999F',
    'c-content-background': '#1C1C1E',
    'c-primary-input-background': '#2B2B30',
  }), [zhu_ti])
  const [ke_jian, ji_he_ke_jian] = useState(false)
  const [mian_ban, ji_he_mian_ban] = useState<Panel>('main')
  const [jian_ting_zhong_zhai_yao, ji_he_jian_ting_zhong_zhai_yao] = useState<ListeningTrackSummary>({ firstPlayedAt: null, playCount: 0, listenedSeconds: 0 })
  const [bian_liang_system_bian_liang_reduced_dong_xiao, ji_he_bian_liang_system_bian] = useState(false)
  const bian_liang_respect_dong_xiao = useSettingValue('player.respectReducedMotion')
  const bian_liang_display_mo_shi = useSettingValue('player.lyricDisplayMode')
  const ge_ci_yan_se = useSettingValue('player.lyricColor')
  const yin_liang = useSettingValue('player.volume')
  const bo_fang_bei_su = useSettingValue('player.playbackRate')
  const yin_zhi = useSettingValue('player.playQuality')
  const shi_jian = useTimeoutExitTimeInfo()
  const bian_liang_translate = useRef(new Animated.Value(mian_ban_gao_du)).current
  const tou_ming_du = useRef(new Animated.Value(0)).current
  const bian_liang_closing = useRef(false)
  const ke_jian_yin_yong = useRef(false)
  const guan_bi_chao_shi_yin_yong = useRef<ReturnType<typeof setTimeout> | null>(null)
  const yi_gua_zai = useRef(true)
  const bian_liang_reduced_dong_xiao = bian_liang_respect_dong_xiao && bian_liang_system_bian_liang_reduced_dong_xiao

  const qing_chu_guan_bi_chao_shi = useCallback(() => {
    if (guan_bi_chao_shi_yin_yong.current != null) {
      clearTimeout(guan_bi_chao_shi_yin_yong.current)
      guan_bi_chao_shi_yin_yong.current = null
    }
  }, [])

  const qiang_zhi_fu_wei = useCallback(() => {
    qing_chu_guan_bi_chao_shi()
    bian_liang_translate.stopAnimation()
    tou_ming_du.stopAnimation()
    bian_liang_closing.current = false
    ke_jian_yin_yong.current = false
    if (yi_gua_zai.current) ji_he_ke_jian(false)
  }, [qing_chu_guan_bi_chao_shi, tou_ming_du, bian_liang_translate])

  useEffect(() => {
    let ji_huo_2 = true
    void AccessibilityInfo.isReduceMotionEnabled().then(shu_zhi_2 => { if (ji_huo_2) ji_he_bian_liang_system_bian(shu_zhi_2) })
    const zi = AccessibilityInfo.addEventListener('reduceMotionChanged', ji_he_bian_liang_system_bian)
    return () => { ji_huo_2 = false; zi.remove() }
  }, [])
  useEffect(() => {
    yi_gua_zai.current = true
    return () => {
      yi_gua_zai.current = false
      qing_chu_guan_bi_chao_shi()
      bian_liang_closing.current = false
      ke_jian_yin_yong.current = false
      bian_liang_translate.stopAnimation()
      tou_ming_du.stopAnimation()
    }
  }, [qing_chu_guan_bi_chao_shi, tou_ming_du, bian_liang_translate])
  useEffect(() => {
    if (!zu_jian_biao_shi) return
    const jian_ting = Navigation.events().registerComponentDidDisappearListener(({ componentId }) => {
      if (componentId == zu_jian_biao_shi) qiang_zhi_fu_wei()
    })
    return () => { jian_ting.remove() }
  }, [zu_jian_biao_shi, qiang_zhi_fu_wei])
  useEffect(() => {
    if (!ke_jian) return
    if (!you_qu_mu || !yin_yue.id) {
      ji_he_jian_ting_zhong_zhai_yao({ firstPlayedAt: null, playCount: 0, listenedSeconds: 0 })
      return
    }
    let ji_huo = true
    const jia_zai = () => {
      void getTrackListeningSummary(yin_yue.id ?? '').then(zhai_yao => { if (ji_huo) ji_he_jian_ting_zhong_zhai_yao(zhai_yao) })
    }
    jia_zai()
    const jian_ting_qi = DeviceEventEmitter.addListener(LIBRARY_EVENT, jia_zai)
    return () => { ji_huo = false; jian_ting_qi.remove() }
  }, [ke_jian, you_qu_mu, yin_yue.id])
  const guan_bi = useCallback((bian_liang_after?: () => void) => {
    if (!ke_jian_yin_yong.current && !bian_liang_closing.current) return
    if (bian_liang_closing.current) return
    bian_liang_closing.current = true
    qing_chu_guan_bi_chao_shi()
    bian_liang_translate.stopAnimation()
    tou_ming_du.stopAnimation()
    let yi_wan_cheng_hui_diao = false
    const wan_cheng_guan_bi = (zhi_xing_hou_xu: boolean) => {
      if (yi_wan_cheng_hui_diao) return
      yi_wan_cheng_hui_diao = true
      qing_chu_guan_bi_chao_shi()
      bian_liang_closing.current = false
      ke_jian_yin_yong.current = false
      if (!yi_gua_zai.current) return
      ji_he_ke_jian(false)
      if (zhi_xing_hou_xu) bian_liang_after?.()
    }
    const dong_hua_shi_chang = bian_liang_reduced_dong_xiao ? 0 : 230
    guan_bi_chao_shi_yin_yong.current = setTimeout(() => {
      wan_cheng_guan_bi(true)
    }, dong_hua_shi_chang + 160)
    Animated.parallel([
      Animated.timing(bian_liang_translate, { toValue: mian_ban_gao_du, duration: dong_hua_shi_chang, easing: Easing.in(Easing.cubic), useNativeDriver: true }),
      Animated.timing(tou_ming_du, { toValue: 0, duration: bian_liang_reduced_dong_xiao ? 0 : 200, useNativeDriver: true }),
    ]).start(({ finished: yi_wan_cheng }) => {
      // 即使关闭动画被手势或系统打断，也必须无条件复位关闭锁与 Modal 可见态，禁止残留透明遮罩。
      wan_cheng_guan_bi(yi_wan_cheng)
    })
  }, [qing_chu_guan_bi_chao_shi, tou_ming_du, bian_liang_reduced_dong_xiao, mian_ban_gao_du, bian_liang_translate])
  const guan_bi_yin_yong = useRef(guan_bi)
  guan_bi_yin_yong.current = guan_bi
  const pan = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => !bian_liang_closing.current,
    onMoveShouldSetPanResponder: (_, bian_liang_gesture_3) => !bian_liang_closing.current && bian_liang_gesture_3.dy > 6 && Math.abs(bian_liang_gesture_3.dy) > Math.abs(bian_liang_gesture_3.dx),
    onPanResponderTerminationRequest: () => false,
    onPanResponderMove: (_, bian_liang_gesture_2) => {
      if (bian_liang_closing.current) return
      bian_liang_translate.setValue(Math.max(0, bian_liang_gesture_2.dy))
    },
    onPanResponderRelease: (_, bian_liang_gesture) => {
      if (bian_liang_closing.current) return
      if (bian_liang_gesture.dy > 70 || bian_liang_gesture.vy > 0.65) guan_bi_yin_yong.current()
      else Animated.spring(bian_liang_translate, { toValue: 0, damping: 26, stiffness: 250, mass: 1, useNativeDriver: true }).start()
    },
    onPanResponderTerminate: () => {
      if (bian_liang_closing.current) return
      Animated.spring(bian_liang_translate, { toValue: 0, useNativeDriver: true }).start()
    },
  }), [bian_liang_translate])
  useImperativeHandle(yin_yong, () => ({
    show() {
      if (ke_jian_yin_yong.current || bian_liang_closing.current) return
      ke_jian_yin_yong.current = true
      ji_he_mian_ban('main'); bian_liang_translate.setValue(mian_ban_gao_du); tou_ming_du.setValue(0); ji_he_ke_jian(true)
    },
  }))
  const da_kai = () => {
    if (bian_liang_closing.current || !ke_jian_yin_yong.current) return
    if (bian_liang_reduced_dong_xiao) { bian_liang_translate.setValue(0); tou_ming_du.setValue(1); return }
    Animated.parallel([
      Animated.spring(bian_liang_translate, { toValue: 0, damping: 28, stiffness: 240, mass: 1, useNativeDriver: true }),
      Animated.timing(tou_ming_du, { toValue: 1, duration: 260, useNativeDriver: true }),
    ]).start()
  }
  const dong_zuo = (ming_cheng: string) => { guan_bi(() => { xiang_ying_dong_zuo(ming_cheng) }) }
  const hang = (tu_biao_2: IconName, biao_qian_2: string, xiang_ying_an_xia_2: () => void, shu_zhi?: string, yi_jin_yong = false) =>
    <TouchableOpacity key={biao_qian_2} accessibilityRole="button" accessibilityLabel={biao_qian_2} disabled={yi_jin_yong} onPress={xiang_ying_an_xia_2}
      style={[yang_shi.row, yi_jin_yong && yang_shi.disabled]}>
      <SheetIcon name={tu_biao_2} size={21} color="#E0E0E4" /><Text size={15} style={yang_shi.rowLabel}>{biao_qian_2}</Text>
      {shu_zhi ? <Text size={12} color="#8E8E94" numberOfLines={1} style={yang_shi.rowValue}>{shu_zhi}</Text> : null}
      <SheetIcon name="chevron-right" size={11} color="#77777D" />
    </TouchableOpacity>
  const ding_shi_qi_biao_qian = shi_jian.isPlayedStop ? '播完当前歌曲' : shi_jian.time >= 0 ? formatPlayTime2(shi_jian.time) : '未开启'
  return <ThemeContext.Provider value={mian_ban_zhu_ti}>
    <Modal visible={ke_jian} transparent animationType="none" statusBarTranslucent hardwareAccelerated onShow={da_kai}
      onRequestClose={() => { if (mian_ban != 'main') ji_he_mian_ban('main'); else guan_bi() }}>
      <KeyboardAvoidingView behavior="padding" style={yang_shi.overlay}>
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFillObject, { backgroundColor: '#000000', opacity: tou_ming_du.interpolate({ inputRange: [0, 1], outputRange: [0, 0.60] }) }]} />
        <Pressable accessibilityRole="button" accessibilityLabel="关闭播放菜单" style={StyleSheet.absoluteFillObject} onPress={() => { guan_bi() }} />
        <Animated.View accessibilityViewIsModal style={[yang_shi.sheet, { height: mian_ban_gao_du, transform: [{ translateY: bian_liang_translate }] }]}>
          <View {...pan.panHandlers} accessible accessibilityRole="button" accessibilityLabel="下拉关闭播放菜单"
            accessibilityActions={[{ name: 'activate', label: '关闭播放菜单' }]}
            onAccessibilityAction={() => { guan_bi() }} style={yang_shi.handleArea}><View style={yang_shi.handle} /></View>
          {mian_ban == 'main' ? <>
            <View {...pan.panHandlers} style={yang_shi.songHeader}>
              <Image url={yin_yue.pic} style={yang_shi.cover} />
              <View style={yang_shi.songText}><Text size={17} numberOfLines={1} style={yang_shi.songTitle}>{you_qu_mu ? yin_yue.name : '还没有播放的歌曲'}</Text>
                <Text size={14} numberOfLines={1} color="#909096" style={yang_shi.artist}>{you_qu_mu ? yin_yue.singer || '未知歌手' : '选择歌曲后开始聆听'}</Text></View>
              <TouchableOpacity accessibilityRole="button" accessibilityLabel={shou_cang ? '取消喜欢' : '喜欢当前歌曲'} disabled={!you_qu_mu}
                hitSlop={8}
                onPress={() => { xiang_ying_dong_zuo('favorite') }} style={[yang_shi.like, !you_qu_mu && yang_shi.disabled]}>
                <SheetIcon name="heart" size={17} color="#FF4C57" /><Text size={12} color={shou_cang ? '#FF4C57' : '#C4C4C9'}>{shou_cang ? '已喜欢' : '喜欢'}</Text>
              </TouchableOpacity>
            </View>
            {you_qu_mu ? <View style={yang_shi.listeningSummary} accessibilityLabel={`首次听歌 ${ge_shi_hua_shou_ge_yi_bo_fang(jian_ting_zhong_zhai_yao.firstPlayedAt)}，已听 ${jian_ting_zhong_zhai_yao.playCount} 遍`}>
              <View style={yang_shi.listeningStat}><Text size={11} color="#85858B">首次听歌</Text><Text size={13} style={yang_shi.listeningValue}>{ge_shi_hua_shou_ge_yi_bo_fang(jian_ting_zhong_zhai_yao.firstPlayedAt)}</Text></View>
              <View style={yang_shi.listeningStat}><Text size={11} color="#85858B">已听次数</Text><Text size={13} style={yang_shi.listeningValue}>{jian_ting_zhong_zhai_yao.playCount} 遍</Text></View>
            </View> : null}
            <ScrollView key="main" contentContainerStyle={yang_shi.body} keyboardShouldPersistTaps="handled">
              <View style={yang_shi.divider} />
              <View style={yang_shi.quickActions}>{([
                ['folder-plus', '收藏到歌单', () => { dong_zuo('addToPlaylist') }],
                ['download', '下载歌曲', () => { dong_zuo('download') }],
                ['share-2', '分享歌曲', () => { dong_zuo('share') }],
                ['clock', '睡眠定时', () => { ji_he_mian_ban('sleep') }],
              ] as const).map(([tu_biao, biao_qian, xiang_ying_an_xia]) => <TouchableOpacity key={biao_qian} accessibilityRole="button" accessibilityLabel={biao_qian}
                disabled={!you_qu_mu && biao_qian != '睡眠定时'} onPress={xiang_ying_an_xia} style={[yang_shi.quick, !you_qu_mu && biao_qian != '睡眠定时' && yang_shi.disabled]}>
                <SheetIcon name={tu_biao} size={26} color="#E7E7EB" /><Text size={12} style={yang_shi.quickLabel}>{biao_qian}</Text>
              </TouchableOpacity>)}</View>
              {hang('disc', `专辑：${yin_yue.album || '暂无专辑信息'}`, () => { dong_zuo('album') }, undefined, !you_qu_mu)}
              {hang('user', `歌手：${yin_yue.singer || '未知歌手'}`, () => { dong_zuo('artist') }, undefined, !you_qu_mu)}
              {hang('info', '查看歌曲百科', () => { dong_zuo('info') }, undefined, !you_qu_mu)}
              <View style={yang_shi.divider} />
              {hang('list', '播放列表', () => { dong_zuo('queue') })}
              {hang('headphones', '切换音质', () => { ji_he_mian_ban('quality') }, yin_zhi)}
              {hang('repeat', '手动换源', () => { dong_zuo('source') }, undefined, !you_qu_mu)}
              {hang('fast-forward', '音量与倍速播放', () => { ji_he_mian_ban('audio') }, `${Math.round(yin_liang * 100)}% · ${bo_fang_bei_su.toFixed(2)}x`)}
              <View style={yang_shi.divider} />
              {hang('align-center', '歌词显示', () => { updateSetting({ 'player.lyricDisplayMode': bian_liang_display_mo_shi == 'single' ? 'multiple' : 'single' }) }, bian_liang_display_mo_shi == 'single' ? '单句歌词' : '多排歌词')}
              {hang('sliders', '歌词颜色与粒子特效', () => { ji_he_mian_ban('appearance') }, ge_ci_yan_se)}
              {hang('type', '歌词排版与翻译', () => { ji_he_mian_ban('typography') })}
              {hang('edit-3', '编辑歌词', () => { ji_he_mian_ban('lyricEditor') }, undefined, !you_qu_mu)}
              {hang('clock', '睡眠定时', () => { ji_he_mian_ban('sleep') }, ding_shi_qi_biao_qian)}
            </ScrollView>
          </> : <>
            <View style={yang_shi.panelHeader}><TouchableOpacity accessibilityRole="button" accessibilityLabel="返回播放菜单" style={yang_shi.back} onPress={() => { ji_he_mian_ban('main') }}>
              <SheetIcon name="chevron-left" size={20} color="#EEEEF2" /></TouchableOpacity><Text size={17} style={yang_shi.panelTitle}>{biao_ti_zu[mian_ban]}</Text>
              <TouchableOpacity accessibilityRole="button" accessibilityLabel="关闭播放菜单" onPress={() => { guan_bi() }} style={yang_shi.back}><SheetIcon name="x" size={15} color="#99999F" /></TouchableOpacity></View>
            <ScrollView key={mian_ban} contentContainerStyle={yang_shi.settingsBody} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
              {mian_ban == 'appearance' ? <ImmersiveVisuals /> : null}
              {mian_ban == 'typography' ? <><SettingLrcFontFamily /><SettingLrcFontSize direction="vertical" native /><SettingLrcAlign native /><IsShowLyricTranslation /><IsShowLyricRoma /><IsS2T /></> : null}
              {mian_ban == 'audio' ? <><SettingVolume /><SettingPlaybackRate /></> : null}
              {mian_ban == 'sleep' ? <SettingSleepTimer /> : null}
              {mian_ban == 'quality' ? <SettingQuality /> : null}
              {mian_ban == 'lyricEditor' ? <LyricEditor /> : null}
            </ScrollView>
          </>}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  </ThemeContext.Provider>
})

const yang_shi = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end' },
  sheet: { backgroundColor: '#1C1C1E', borderTopLeftRadius: 22, borderTopRightRadius: 22, overflow: 'hidden', paddingBottom: 20 },
  handleArea: { height: 22, alignItems: 'center', justifyContent: 'center' },
  handle: { width: 34, height: 4, borderRadius: 2, backgroundColor: '#3E3E42' },
  songHeader: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 24, paddingTop: 4, paddingBottom: 15, gap: 13 },
  cover: { width: 56, height: 56, borderRadius: 7 },
  songText: { flex: 1 },
  songTitle: { fontWeight: '600' },
  artist: { marginTop: 6 },
  listeningSummary: { flexDirection: 'row', gap: 26, paddingHorizontal: 24, paddingBottom: 10 },
  listeningStat: { minWidth: 100 },
  listeningValue: { marginTop: 3, color: '#D8D8DD' },
  like: { minHeight: 32, borderRadius: 18, borderWidth: 1, borderColor: '#5E5E64', paddingHorizontal: 11, flexDirection: 'row', gap: 5, alignItems: 'center' },
  body: { paddingHorizontal: 23, paddingBottom: 24 },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: '#303034', marginVertical: 7 },
  quickActions: { flexDirection: 'row', paddingVertical: 10 },
  quick: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 68 },
  quickLabel: { marginTop: 12 },
  row: { minHeight: 54, flexDirection: 'row', alignItems: 'center', gap: 17 },
  rowLabel: { flex: 1 },
  rowValue: { maxWidth: '38%' },
  disabled: { opacity: 0.35 },
  panelHeader: { minHeight: 48, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingBottom: 8 },
  back: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  panelTitle: { flex: 1, textAlign: 'center', fontWeight: '500' },
  settingsBody: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 36 },
})

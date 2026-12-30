import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { DeviceEventEmitter, ScrollView, TouchableOpacity, View } from 'react-native'
import commonState from '@/store/common/state'
import Text from '@/components/common/Text'
import { Icon } from '@/components/common/Icon'
import CheckBox from '@/components/common/CheckBox'
import Button from '@/screens/Home/Views/Setting/components/Button'
import { useTheme } from '@/store/theme/hook'
import { useSettingValue } from '@/store/setting/hook'
import { updateSetting } from '@/core/common'
import { confirmDialog, createStyle, toast } from '@/utils/tools'
import { getDesignTokens } from '@/theme/design'
import { useI18n } from '@/lang'
import {
  clearListeningHistory,
  getListeningReport,
  LIBRARY_EVENT,
  type ListeningReport,
  type ListeningReportPeriod,
} from '@/core/music/library'

const bian_liang_periods: ListeningReportPeriod[] = ['day', 'week', 'month', 'year']
const bian_liang_language_biao_qian_zu: Record<string, string> = { zh: 'ui_recommend_language_zh', yue: 'ui_recommend_language_yue', en: 'ui_recommend_language_en', ja: 'ui_recommend_language_ja', ko: 'ui_recommend_language_ko' }
const feng_ge_biao_qian_zu: Record<string, string> = {
  rock: 'report_style_rock',
  rap: 'report_style_rap',
  rnb: 'report_style_rnb',
  electronic: 'report_style_electronic',
  folk: 'report_style_folk',
  jazz: 'report_style_jazz',
  classical: 'report_style_classical',
  anime: 'report_style_anime',
  instrumental: 'report_style_instrumental',
  pop: 'report_style_pop',
  country: 'report_style_country',
  metal: 'report_style_metal',
}

const ge_shi_hua_shi_chang = (miao_zu: number, fan_yi_3: ReturnType<typeof useI18n>) => {
  const fen_zhong_zu = Math.max(0, Math.round(miao_zu / 60))
  const xiao_shi_zu = Math.floor(fen_zhong_zu / 60)
  const bian_liang_rest = fen_zhong_zu % 60
  if (xiao_shi_zu) return fan_yi_3('report_duration_hours_minutes', { hours: xiao_shi_zu, minutes: bian_liang_rest })
  return fan_yi_3('report_duration_minutes', { minutes: fen_zhong_zu })
}

const ge_shi_hua_ri_qi = (shu_zhi_5: string) => shu_zhi_5.slice(5).replace('-', '/')
const ge_shi_hua_shi_jian_chuo_ri_qi = (shu_zhi_4: number) => {
  const ri_qi = new Date(shu_zhi_4)
  return `${ri_qi.getMonth() + 1}/${ri_qi.getDate()}`
}

const Metric = ({ label: biao_qian, value: shu_zhi_3, detail: xiang_qing }: { label: string, value: string, detail?: string }) => {
  const yan_se_zu_3 = getDesignTokens(useTheme())
  return (
    <View style={[yang_shi.metric, { backgroundColor: yan_se_zu_3.surface, borderColor: yan_se_zu_3.border }]}>
      <Text size={12} color={yan_se_zu_3.muted}>{biao_qian}</Text>
      <Text size={20} style={yang_shi.metricValue} numberOfLines={1}>{shu_zhi_3}</Text>
      {xiang_qing ? <Text size={12} color={yan_se_zu_3.muted} numberOfLines={1}>{xiang_qing}</Text> : null}
    </View>
  )
}

const EmptyState = () => {
  const fan_yi_2 = useI18n()
  const yan_se_zu_2 = getDesignTokens(useTheme())
  return <Text size={13} color={yan_se_zu_2.muted} style={yang_shi.empty}>{fan_yi_2('report_empty')}</Text>
}

export default () => {
  const fan_yi = useI18n()
  const yan_se_zu = getDesignTokens(useTheme())
  const yi_qi_yong = useSettingValue('player.isListeningStatsEnabled')
  const [bian_liang_period, ji_he_bian_liang_period] = useState<ListeningReportPeriod>('week')
  const [bao_gao, ji_he_bao_gao] = useState<ListeningReport | null>(null)
  const [jia_zai_zhong, ji_he_jia_zai_zhong] = useState(true)
  const yi_gua_zai_yin_yong = useRef(true)
  const qing_qiu_xu_hao_yin_yong = useRef(0)
  const dai_shua_xin_yin_yong = useRef(false)
  const bao_gao_yin_yong = useRef<ListeningReport | null>(null)
  bao_gao_yin_yong.current = bao_gao

  useEffect(() => {
    yi_gua_zai_yin_yong.current = true
    return () => { yi_gua_zai_yin_yong.current = false }
  }, [])

  const jia_zai = useCallback((jing_mo = false) => {
    const qing_qiu_xu_hao = ++qing_qiu_xu_hao_yin_yong.current
    dai_shua_xin_yin_yong.current = false
    if (!jing_mo || !bao_gao_yin_yong.current) ji_he_jia_zai_zhong(true)
    void getListeningReport(bian_liang_period).then(shu_zhi_2 => {
      if (yi_gua_zai_yin_yong.current && qing_qiu_xu_hao_yin_yong.current == qing_qiu_xu_hao) {
        ji_he_bao_gao(shu_zhi_2)
      }
    }).finally(() => {
      if (yi_gua_zai_yin_yong.current && qing_qiu_xu_hao_yin_yong.current == qing_qiu_xu_hao) {
        ji_he_jia_zai_zhong(false)
      }
    })
  }, [bian_liang_period])

  useEffect(() => { jia_zai(false) }, [jia_zai])
  useEffect(() => {
    const chu_li_shu_ju_bian_geng = () => {
      if (commonState.navActiveId == 'nav_report') jia_zai(true)
      else dai_shua_xin_yin_yong.current = true
    }
    const chu_li_dao_hang = (biao_shi: string) => {
      if (biao_shi == 'nav_report' && dai_shua_xin_yin_yong.current) jia_zai(true)
    }
    const jian_ting_qi = DeviceEventEmitter.addListener(LIBRARY_EVENT, chu_li_shu_ju_bian_geng)
    global.state_event.on('navActiveIdUpdated', chu_li_dao_hang)
    return () => {
      jian_ting_qi.remove()
      global.state_event.off('navActiveIdUpdated', chu_li_dao_hang)
    }
  }, [jia_zai])

  const zui_da_xiao_shi = useMemo(() => Math.max(1, ...(bao_gao?.hourDistribution ?? [])), [bao_gao])
  const bian_liang_period_biao_qian = fan_yi(`report_period_${bian_liang_period}` as Parameters<typeof fan_yi>[0])
  const chu_li_qing_kong = async() => {
    if (!await confirmDialog({ title: fan_yi('report_clear_title'), message: fan_yi('report_clear_message'), confirmButtonText: fan_yi('report_clear_confirm') })) return
    await clearListeningHistory()
    toast(fan_yi('report_clear_success'))
    jia_zai()
  }

  return (
    <ScrollView contentContainerStyle={yang_shi.content}>
      <View style={yang_shi.header}>
        <View style={yang_shi.titleRow}>
          <Icon name="leaderboard" size={22} color={yan_se_zu.accent} />
          <Text size={22} style={yang_shi.title}>{fan_yi('report_title')}</Text>
        </View>
        <Text size={13} color={yan_se_zu.muted}>{fan_yi('report_local_only')}</Text>
      </View>

      <View style={[yang_shi.periods, { borderColor: yan_se_zu.border, backgroundColor: yan_se_zu.surface }]} accessibilityRole="tablist">
        {bian_liang_periods.map(tiao_mu_2 => {
          const ji_huo = tiao_mu_2 == bian_liang_period
          return <TouchableOpacity key={tiao_mu_2} style={[yang_shi.period, ji_huo && { backgroundColor: yan_se_zu.accent }]} onPress={() => { ji_he_bian_liang_period(tiao_mu_2) }} accessibilityRole="tab" accessibilityState={{ selected: ji_huo }}>
            <Text size={13} color={ji_huo ? yan_se_zu.onAccent : yan_se_zu.muted}>{fan_yi(`report_period_${tiao_mu_2}` as Parameters<typeof fan_yi>[0])}</Text>
          </TouchableOpacity>
        })}
      </View>

      <View style={yang_shi.actions}>
        <CheckBox check={yi_qi_yong} label={fan_yi('report_enable_stats')} onChange={shu_zhi => { updateSetting({ 'player.isListeningStatsEnabled': shu_zhi }) }} />
        <Button onPress={() => { void chu_li_qing_kong() }}>{fan_yi('report_clear_history')}</Button>
      </View>

      {(!bao_gao && jia_zai_zhong) || !bao_gao ? <Text size={13} color={yan_se_zu.muted} style={yang_shi.loading}>{fan_yi('loading')}</Text> : (
        <>
          <Text size={14} color={yan_se_zu.muted} style={yang_shi.range}>{bian_liang_period_biao_qian} · {ge_shi_hua_shi_jian_chuo_ri_qi(bao_gao.startAt)} - {ge_shi_hua_shi_jian_chuo_ri_qi(bao_gao.endAt - 1)}</Text>
          {!bao_gao.hasEvents ? <EmptyState /> : (
            <>
              <View style={yang_shi.metrics}>
                <Metric label={fan_yi('report_listened_time')} value={ge_shi_hua_shi_chang(bao_gao.listenedSeconds, fan_yi)} />
                <Metric label={fan_yi('report_play_count')} value={String(bao_gao.playCount)} detail={fan_yi('report_unique_songs', { count: bao_gao.uniqueSongCount })} />
                <Metric label={fan_yi('report_top_artist')} value={bao_gao.topArtist?.name ?? fan_yi('report_no_data')} detail={bao_gao.topArtist ? fan_yi('report_play_count_short', { count: bao_gao.topArtist.playCount }) : undefined} />
                <Metric label={fan_yi('report_top_song')} value={bao_gao.topSong?.track.name ?? fan_yi('report_no_data')} detail={bao_gao.topSong?.track.singer} />
                <Metric label={fan_yi('report_language')} value={bao_gao.topLanguage ? fan_yi((bian_liang_language_biao_qian_zu[bao_gao.topLanguage.id] ?? 'report_no_data') as Parameters<typeof fan_yi>[0]) : fan_yi('report_no_data')} />
                <Metric label={fan_yi('report_style')} value={bao_gao.topStyle ? fan_yi((feng_ge_biao_qian_zu[bao_gao.topStyle.id] ?? 'report_no_data') as Parameters<typeof fan_yi>[0]) : fan_yi('report_no_data')} />
              </View>

              <View style={[yang_shi.section, { borderTopColor: yan_se_zu.border }]}>
                <Text size={16} style={yang_shi.sectionTitle}>{fan_yi('report_time_distribution')}</Text>
                <View style={yang_shi.chart}>
                  {bao_gao.hourDistribution.map((ji_shu, xiao_shi) => <View key={xiao_shi} style={yang_shi.barColumn}>
                    <View style={[yang_shi.bar, { height: Math.max(3, Math.round(ji_shu / zui_da_xiao_shi * 72)), backgroundColor: yan_se_zu.accent }]} />
                    <Text size={9} color={yan_se_zu.muted}>{xiao_shi % 3 == 0 ? `${xiao_shi}` : ''}</Text>
                  </View>)}
                </View>
              </View>

              <View style={[yang_shi.section, { borderTopColor: yan_se_zu.border }]}>
                <Text size={16} style={yang_shi.sectionTitle}>{fan_yi('report_preference_change')}</Text>
                {bao_gao.trend.slice(-14).map(tiao_mu => <View key={tiao_mu.date} style={yang_shi.trendRow}>
                  <Text size={12} color={yan_se_zu.muted} style={yang_shi.trendDate}>{ge_shi_hua_ri_qi(tiao_mu.date)}</Text>
                  <View style={yang_shi.trendMain}>
                    <Text size={13} numberOfLines={1}>{tiao_mu.favoriteSong || fan_yi('report_no_data')}</Text>
                    <Text size={11} color={yan_se_zu.muted}>{fan_yi('report_trend_detail', { plays: tiao_mu.playCount, duration: ge_shi_hua_shi_chang(tiao_mu.listenedSeconds, fan_yi) })}</Text>
                  </View>
                </View>)}
              </View>
            </>
          )}
        </>
      )}
    </ScrollView>
  )
}

const yang_shi = createStyle({
  content: { paddingHorizontal: 18, paddingTop: 16, paddingBottom: 36 },
  header: { marginBottom: 14 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  title: { fontWeight: '600' },
  periods: { flexDirection: 'row', borderWidth: 1, borderRadius: 6, padding: 3, marginBottom: 14 },
  period: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 36, borderRadius: 4 },
  actions: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  range: { marginBottom: 12 },
  loading: { paddingVertical: 28 },
  empty: { paddingVertical: 32 },
  metrics: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  metric: { width: '31.8%', minHeight: 88, borderWidth: 1, borderRadius: 6, padding: 10 },
  metricValue: { fontWeight: '600', marginTop: 6, marginBottom: 2 },
  section: { borderTopWidth: 1, marginTop: 24, paddingTop: 18 },
  sectionTitle: { fontWeight: '600', marginBottom: 12 },
  chart: { height: 100, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  barColumn: { width: 9, height: 96, alignItems: 'center', justifyContent: 'flex-end' },
  bar: { width: 7, minHeight: 3, borderRadius: 2, opacity: 0.9 },
  trendRow: { minHeight: 50, flexDirection: 'row', alignItems: 'center' },
  trendDate: { width: 48 },
  trendMain: { flex: 1, paddingLeft: 10 },
})

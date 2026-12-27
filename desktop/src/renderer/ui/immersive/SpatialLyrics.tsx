import { Compass, Disc3, Music2, Pencil, Play, RotateCcw } from 'lucide-react'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import type { ImmersiveConfig, LyricResult, Track } from '../../../shared/ipcTypes'
import { jian_shao_dong_xiao } from '../motion/li_ti_qing_xie'
import { activeLyricIndex } from '../utils'
import type { LyricRotation, LyricSpin, StageCamera } from './starfieldEngine'
import { advanceLyricSpin, lyricReleaseSpin, rotateLyric, wrapLyricAngle } from './starfieldEngine'

interface Ge_ci_hang_xiang {
  time: number
  text: string
  translation?: string
  roma?: string
}

export interface SpatialLyricsProps {
  track: Track | null
  lyric: LyricResult | null
  customLyric?: string
  time: number
  duration: number
  playing: boolean
  immersive: ImmersiveConfig
  camera?: StageCamera
  layoutMode?: 'split' | 'fullscreen'
  onSeek: (seconds: number) => void
  onTogglePlay?: () => void
  onInteraction?: () => void
  onRotationChange?: (rotation: LyricRotation) => void
  onOpenLyricEditor?: () => void
  onSwitchView?: () => void
}

const jian_fan_dui_zhao_biao: ReadonlyArray<[string, string]> = [
  ['爱', '愛'], ['风', '風'], ['云', '雲'], ['梦', '夢'], ['听', '聽'], ['说', '說'], ['话', '話'], ['语', '語'],
  ['谁', '誰'], ['请', '請'], ['让', '讓'], ['这', '這'], ['个', '個'], ['们', '們'], ['来', '來'], ['时', '時'],
  ['间', '間'], ['开', '開'], ['关', '關'], ['门', '門'], ['长', '長'], ['远', '遠'], ['声', '聲'], ['乐', '樂'],
  ['欢', '歡'], ['伤', '傷'], ['泪', '淚'], ['痛', '痛'], ['别', '別'], ['离', '離'], ['归', '歸'], ['灯', '燈'],
  ['电', '電'], ['画', '畫'], ['书', '書'], ['写', '寫'], ['读', '讀'], ['见', '見'], ['觉', '覺'], ['亲', '親'],
  ['轻', '輕'], ['车', '車'], ['东', '東'], ['边', '邊'], ['过', '過'], ['还', '還'], ['变', '變'], ['传', '傳'],
  ['处', '處'], ['头', '頭'], ['线', '線'], ['结', '結'], ['给', '給'], ['终', '終'], ['绪', '緒'], ['绝', '絕'],
  ['续', '續'], ['红', '紅'], ['蓝', '藍'], ['黄', '黃'], ['绿', '綠'], ['净', '淨'], ['静', '靜'], ['温', '溫'],
  ['热', '熱'], ['灿', '燦'], ['烂', '爛'], ['闪', '閃'], ['烁', '爍'], ['银', '銀'], ['镜', '鏡'], ['钟', '鐘'],
  ['阳', '陽'], ['阴', '陰'], ['尘', '塵'], ['岁', '歲'], ['残', '殘'], ['旧', '舊'], ['颜', '顏'], ['愿', '願'],
  ['飞', '飛'], ['鸟', '鳥'], ['鱼', '魚'], ['龙', '龍'], ['华', '華'], ['国', '國'], ['学', '學'], ['实', '實'],
  ['现', '現'], ['观', '觀'], ['认', '認'], ['记', '記'], ['讲', '講'], ['该', '該'], ['难', '難'], ['双', '雙'],
  ['对', '對'], ['无', '無'], ['为', '為'], ['与', '與'], ['从', '從'], ['当', '當'], ['会', '會'], ['体', '體'],
  ['发', '發'], ['后', '後'], ['里', '裡'], ['万', '萬'], ['千', '千'], ['亿', '億'], ['点', '點'], ['欢', '歡'],
  ['怀', '懷'], ['恋', '戀'], ['拥', '擁'], ['择', '擇'], ['挡', '擋'], ['换', '換'], ['挥', '揮'], ['挣', '掙'],
  ['扎', '紮'], ['拥', '擁'], ['错', '錯'], ['错', '錯'], ['问', '問'], ['题', '題'], ['答', '答'], ['词', '詞'],
  ['译', '譯'], ['诗', '詩'], ['歌', '歌'], ['曲', '曲'], ['韵', '韻'], ['节', '節'], ['灵', '靈'], ['魂', '魂'],
  ['独', '獨'], ['孤', '孤'], ['寂', '寂'], ['寞', '寞'], ['忧', '憂'], ['郁', '鬱'], ['叹', '嘆'], ['唤', '喚'],
  ['响', '響'], ['回', '回'], ['转', '轉'], ['轮', '輪'], ['轨', '軌'], ['际', '際'], ['界', '界'], ['岛', '島'],
  ['湾', '灣'], ['桥', '橋'], ['树', '樹'], ['叶', '葉'], ['花', '花'], ['樱', '櫻'], ['蔷', '薔'], ['薇', '薇'],
  ['满', '滿'], ['洒', '灑'], ['落', '落'], ['飘', '飄'], ['荡', '蕩'], ['涌', '湧'], ['浪', '浪'], ['涛', '濤'],
  ['浅', '淺'], ['浓', '濃'], ['淡', '淡'], ['彻', '徹'], ['释', '釋'], ['绽', '綻'], ['缠', '纏'], ['绕', '繞'],
  ['梦', '夢'], ['醒', '醒'], ['醉', '醉'], ['痴', '癡'], ['狂', '狂'], ['执', '執'], ['着', '著'], ['留', '留'],
  ['追', '追'], ['寻', '尋'], ['觅', '覓'], ['遇', '遇'], ['见', '見'], ['逢', '逢'], ['盼', '盼'], ['望', '望'],
]
const jian_fan_ying_she = new Map<string, string>(jian_fan_dui_zhao_biao)
const jian_ti_zhuan_fan_ti = (yuan_wen_ben: string) =>
  yuan_wen_ben.replace(/[\u3400-\u9fff]/g, (dan_zi) => jian_fan_ying_she.get(dan_zi) || dan_zi)

const jie_xi_lrc_wen_ben = (ge_ci_wen_ben?: string) => {
  if (!ge_ci_wen_ben) return [] as Array<{ time: number; text: string }>
  const jie_xi_jie_guo: Array<{ time: number; text: string }> = []
  for (const dan_hang of ge_ci_wen_ben.split(/\r?\n/)) {
    const pi_pei_lie_biao = [...dan_hang.matchAll(/\[(\d{1,2}):(\d{2})(?:[.:](\d{1,3}))?\](.*)/g)]
    for (const pi_pei_xiang of pi_pei_lie_biao) {
      const hang_nei_rong = pi_pei_xiang[4].trim()
      if (hang_nei_rong) {
        jie_xi_jie_guo.push({
          time: Number(pi_pei_xiang[1]) * 60 + Number(pi_pei_xiang[2]) + Number(`0.${pi_pei_xiang[3] || '0'}`),
          text: hang_nei_rong,
        })
      }
    }
  }
  return jie_xi_jie_guo.sort((qian_xiang, hou_xiang) => qian_xiang.time - hou_xiang.time)
}

const he_bing_kong_jian_ge_ci = (
  zhu_ge_ci_wen_ben: string | undefined,
  yi_wen_wen_ben: string | undefined,
  luo_ma_yin_wen_ben: string | undefined,
  qi_yong_jian_zhuan_fan: boolean,
): Ge_ci_hang_xiang[] => {
  const zhu_ge_ci_lie_biao = jie_xi_lrc_wen_ben(zhu_ge_ci_wen_ben)
  const yi_wen_lie_biao = jie_xi_lrc_wen_ben(yi_wen_wen_ben)
  const luo_ma_yin_lie_biao = jie_xi_lrc_wen_ben(luo_ma_yin_wen_ben)
  return zhu_ge_ci_lie_biao.map((ge_ci_hang) => ({
    time: ge_ci_hang.time,
    text: qi_yong_jian_zhuan_fan ? jian_ti_zhuan_fan_ti(ge_ci_hang.text) : ge_ci_hang.text,
    translation: yi_wen_lie_biao.find((yi_wen_hang) => Math.abs(yi_wen_hang.time - ge_ci_hang.time) < 0.35)?.text,
    roma: luo_ma_yin_lie_biao.find((luo_ma_hang) => Math.abs(luo_ma_hang.time - ge_ci_hang.time) < 0.35)?.text,
  }))
}

const ge_shi_hua_shi_jian_biao = (miao_shu: number | undefined) => {
  if (miao_shu === undefined || !Number.isFinite(miao_shu) || miao_shu < 0) return '--:--'
  return `${Math.floor(miao_shu / 60)}:${String(Math.floor(miao_shu % 60)).padStart(2, '0')}`
}

export default function SpatialLyrics({
  track: dang_qian_qu_mu,
  lyric: ge_ci_jie_guo,
  customLyric: zi_ding_yi_ge_ci,
  time: bo_fang_shi_jian,
  duration: zong_shi_chang,
  playing: zheng_zai_bo_fang,
  immersive: chen_jin_pei_zhi,
  camera: wu_tai_xiang_ji = { scale: 1, pitch: 0, yaw: 0 },
  layoutMode: bu_ju_mo_shi = 'fullscreen',
  onSeek: tiao_zhuan_shi_jian,
  onInteraction: chu_fa_jiao_hu,
  onRotationChange: xuan_zhuan_bian_hua_hui_diao,
  onOpenLyricEditor: da_kai_ge_ci_bian_ji,
  onSwitchView: qie_huan_shi_tu,
}: SpatialLyricsProps) {
  const ge_ci_hang_lie_biao = useMemo(
    () => he_bing_kong_jian_ge_ci(zi_ding_yi_ge_ci || ge_ci_jie_guo?.lyric, ge_ci_jie_guo?.tlyric, ge_ci_jie_guo?.rlyric, chen_jin_pei_zhi.s2t),
    [zi_ding_yi_ge_ci, chen_jin_pei_zhi.s2t, ge_ci_jie_guo?.lyric, ge_ci_jie_guo?.rlyric, ge_ci_jie_guo?.tlyric],
  )
  const dang_qian_hang_suo_yin = activeLyricIndex(ge_ci_hang_lie_biao, bo_fang_shi_jian)
  const qu_mu_wei_yi_jian = dang_qian_qu_mu ? `${dang_qian_qu_mu.source}:${dang_qian_qu_mu.id}` : ''

  const [xuan_zhuan_zi_tai, she_zhi_xuan_zhuan_zi_tai] = useState<LyricRotation>({ pitch: 0, yaw: 0 })
  const [zheng_zai_xuan_zhuan, she_zhi_zheng_zai_xuan_zhuan] = useState(false)
  const xuan_zhuan_zi_tai_yin_yong = useRef<LyricRotation>({ pitch: 0, yaw: 0 })
  xuan_zhuan_zi_tai_yin_yong.current = xuan_zhuan_zi_tai
  useEffect(() => {
    xuan_zhuan_bian_hua_hui_diao?.(xuan_zhuan_zi_tai)
  }, [xuan_zhuan_bian_hua_hui_diao, xuan_zhuan_zi_tai])

  const [zheng_zai_liu_lan, she_zhi_zheng_zai_liu_lan] = useState(false)
  const [liu_lan_hang_suo_yin, she_zhi_liu_lan_hang_suo_yin] = useState(dang_qian_hang_suo_yin)
  const [tuo_dong_liu_lan_zhong, she_zhi_tuo_dong_liu_lan_zhong] = useState(false)
  const [gui_dao_pian_yi, she_zhi_gui_dao_pian_yi] = useState(0)
  const [shi_fou_shun_yi, she_zhi_shi_fou_shun_yi] = useState(true)

  const gen_rong_qi_yin_yong = useRef<HTMLDivElement>(null)
  const shi_kou_yin_yong = useRef<HTMLDivElement>(null)
  const hang_jie_dian_yin_yong = useRef<Array<HTMLButtonElement | null>>([])
  const shang_ci_qu_mu_jian = useRef<string>(qu_mu_wei_yi_jian)
  const shang_ci_ge_ci_lie_biao = useRef<Ge_ci_hang_xiang[]>(ge_ci_hang_lie_biao)
  const dang_qian_suo_yin_yin_yong = useRef(dang_qian_hang_suo_yin)
  dang_qian_suo_yin_yin_yong.current = dang_qian_hang_suo_yin

  const tuo_zhuai_yin_yong = useRef<{
    x: number
    y: number
    qi_shi_x: number
    qi_shi_y: number
    qi_shi_hang_suo_yin: number
    su_du_x: number
    su_du_y: number
    shang_ci_shi_ke: number
    yi_yi_dong: boolean
    ming_zhong_ge_ci: boolean
    suo_ding_mo_shi: 'browse' | 'rotate' | null
  } | null>(null)
  const guan_xing_yin_yong = useRef<LyricSpin | null>(null)
  const guan_xing_zhen_yin_yong = useRef<number | undefined>()
  const liu_lan_ding_shi_qi_yin_yong = useRef<number | undefined>()

  const ji_huo_hang_suo_yin = zheng_zai_liu_lan
    ? Math.max(0, Math.min(ge_ci_hang_lie_biao.length - 1, liu_lan_hang_suo_yin))
    : Math.max(0, Math.min(ge_ci_hang_lie_biao.length - 1, dang_qian_hang_suo_yin))
  const ji_huo_suo_yin_yin_yong = useRef(ji_huo_hang_suo_yin)
  ji_huo_suo_yin_yin_yong.current = ji_huo_hang_suo_yin

  // 分栏模式采用 Apple Music 经典左对齐（用户显式选右对齐时尊重右对齐），全屏纯歌词遵循用户对齐设置。
  const sheng_xiao_dui_qi: 'left' | 'center' | 'right' =
    bu_ju_mo_shi === 'split'
      ? chen_jin_pei_zhi.lyricAlign === 'right'
        ? 'right'
        : 'left'
      : chen_jin_pei_zhi.lyricAlign

  const yun_xu_kong_jian_xuan_zhuan = useCallback(() => {
    if (!chen_jin_pei_zhi.lyricMotionEnabled || !chen_jin_pei_zhi.visualEffectsEnabled) return false
    if (chen_jin_pei_zhi.respectReducedMotion && jian_shao_dong_xiao()) return false
    if (document.documentElement.dataset.motion === 'minimal' || document.documentElement.getAttribute('data-3d') === 'off') {
      return false
    }
    return true
  }, [chen_jin_pei_zhi.lyricMotionEnabled, chen_jin_pei_zhi.respectReducedMotion, chen_jin_pei_zhi.visualEffectsEnabled])

  const qu_xiao_guan_xing = useCallback(() => {
    if (guan_xing_zhen_yin_yong.current) {
      window.cancelAnimationFrame(guan_xing_zhen_yin_yong.current)
      guan_xing_zhen_yin_yong.current = undefined
    }
    guan_xing_yin_yong.current = null
  }, [])

  useEffect(() => {
    if (!zheng_zai_liu_lan) she_zhi_liu_lan_hang_suo_yin(dang_qian_hang_suo_yin)
  }, [zheng_zai_liu_lan, dang_qian_hang_suo_yin])

  useEffect(
    () => () => {
      if (liu_lan_ding_shi_qi_yin_yong.current) window.clearTimeout(liu_lan_ding_shi_qi_yin_yong.current)
      qu_xiao_guan_xing()
    },
    [qu_xiao_guan_xing],
  )

  // 仅在用户浏览操作变化时重置 5 秒自动归位定时器，避免歌词正常播放切句不断延后归位。
  useEffect(() => {
    if (liu_lan_ding_shi_qi_yin_yong.current) {
      window.clearTimeout(liu_lan_ding_shi_qi_yin_yong.current)
      liu_lan_ding_shi_qi_yin_yong.current = undefined
    }
    if (!zheng_zai_liu_lan || tuo_dong_liu_lan_zhong) return
    liu_lan_ding_shi_qi_yin_yong.current = window.setTimeout(() => {
      she_zhi_zheng_zai_liu_lan(false)
      she_zhi_liu_lan_hang_suo_yin(dang_qian_suo_yin_yin_yong.current)
    }, 5000)
  }, [zheng_zai_liu_lan, tuo_dong_liu_lan_zhong, liu_lan_hang_suo_yin])

  const ce_liang_gui_dao_pian_yi = useCallback((shun_yi = false) => {
    const shi_kou_yuan_su = shi_kou_yin_yong.current
    const mu_biao_hang = hang_jie_dian_yin_yong.current[ji_huo_suo_yin_yin_yong.current]
    if (!shi_kou_yuan_su || !mu_biao_hang) return
    if (shi_kou_yuan_su.scrollTop !== 0) shi_kou_yuan_su.scrollTop = 0
    const shi_kou_gao_du = shi_kou_yuan_su.clientHeight
    const hang_zhong_xin = mu_biao_hang.offsetTop + mu_biao_hang.offsetHeight / 2
    const mu_biao_pian_yi = Math.round(shi_kou_gao_du * 0.48 - hang_zhong_xin)
    if (shun_yi) she_zhi_shi_fou_shun_yi(true)
    she_zhi_gui_dao_pian_yi(mu_biao_pian_yi)
    if (shun_yi) {
      window.requestAnimationFrame(() => she_zhi_shi_fou_shun_yi(false))
    }
  }, [])

  // 布局阶段同步处理切歌/歌词替换重置及最新行位测量，杜绝绘制前跳动与陈旧偏移。
  useLayoutEffect(() => {
    const yi_qie_ge = shang_ci_qu_mu_jian.current !== qu_mu_wei_yi_jian
    const ge_ci_yi_bian = shang_ci_ge_ci_lie_biao.current !== ge_ci_hang_lie_biao
    if (yi_qie_ge) {
      shang_ci_qu_mu_jian.current = qu_mu_wei_yi_jian
      tuo_zhuai_yin_yong.current = null
      qu_xiao_guan_xing()
      if (liu_lan_ding_shi_qi_yin_yong.current) {
        window.clearTimeout(liu_lan_ding_shi_qi_yin_yong.current)
        liu_lan_ding_shi_qi_yin_yong.current = undefined
      }
      she_zhi_zheng_zai_liu_lan(false)
      she_zhi_tuo_dong_liu_lan_zhong(false)
      she_zhi_zheng_zai_xuan_zhuan(false)
      she_zhi_xuan_zhuan_zi_tai({ pitch: 0, yaw: 0 })
    }
    if (ge_ci_yi_bian) {
      shang_ci_ge_ci_lie_biao.current = ge_ci_hang_lie_biao
      hang_jie_dian_yin_yong.current.length = ge_ci_hang_lie_biao.length
    }
    if (chen_jin_pei_zhi.lyricDisplayMode === 'single' || ge_ci_hang_lie_biao.length === 0) return
    ce_liang_gui_dao_pian_yi(yi_qie_ge || ge_ci_yi_bian || shi_fou_shun_yi)
  }, [
    ce_liang_gui_dao_pian_yi,
    qu_xiao_guan_xing,
    qu_mu_wei_yi_jian,
    ge_ci_hang_lie_biao,
    ji_huo_hang_suo_yin,
    chen_jin_pei_zhi.lyricDisplayMode,
    chen_jin_pei_zhi.lyricFontSize,
    chen_jin_pei_zhi.lyricFontFamily,
    chen_jin_pei_zhi.showTranslation,
    chen_jin_pei_zhi.showRoma,
    sheng_xiao_dui_qi,
    bu_ju_mo_shi,
    shi_fou_shun_yi,
  ])

  const you_duo_hang_shi_kou = chen_jin_pei_zhi.lyricDisplayMode !== 'single' && ge_ci_hang_lie_biao.length > 0
  useEffect(() => {
    if (!you_duo_hang_shi_kou) return undefined
    const shi_kou_yuan_su = shi_kou_yin_yong.current
    if (!shi_kou_yuan_su || typeof ResizeObserver === 'undefined') return undefined
    let shang_ci_kuan = shi_kou_yuan_su.clientWidth
    let shang_ci_gao = shi_kou_yuan_su.clientHeight
    const guan_cha_qi = new ResizeObserver(() => {
      if (!shi_kou_yuan_su) return
      const xin_kuan = shi_kou_yuan_su.clientWidth
      const xin_gao = shi_kou_yuan_su.clientHeight
      if (xin_kuan === shang_ci_kuan && xin_gao === shang_ci_gao) return
      shang_ci_kuan = xin_kuan
      shang_ci_gao = xin_gao
      ce_liang_gui_dao_pian_yi(true)
    })
    guan_cha_qi.observe(shi_kou_yuan_su)
    return () => guan_cha_qi.disconnect()
  }, [you_duo_hang_shi_kou, ce_liang_gui_dao_pian_yi])

  const qi_dong_guan_xing_xuan_zhuan = (su_du_x: number, su_du_y: number) => {
    if (!yun_xu_kong_jian_xuan_zhuan()) {
      she_zhi_zheng_zai_xuan_zhuan(false)
      return
    }
    qu_xiao_guan_xing()
    const chu_shi_guan_xing = lyricReleaseSpin(xuan_zhuan_zi_tai_yin_yong.current, su_du_x, su_du_y)
    if (chu_shi_guan_xing.yawSpeed === 0 && chu_shi_guan_xing.pitchSpeed === 0) {
      she_zhi_zheng_zai_xuan_zhuan(false)
      return
    }
    she_zhi_zheng_zai_xuan_zhuan(true)
    guan_xing_yin_yong.current = chu_shi_guan_xing
    let shang_ci_shi_ke = performance.now()
    const zhen_tui_jin = (dang_qian_shi_ke: number) => {
      const dang_qian_guan_xing = guan_xing_yin_yong.current
      if (!dang_qian_guan_xing) {
        she_zhi_zheng_zai_xuan_zhuan(false)
        return
      }
      const xia_yi_zhuang_tai = advanceLyricSpin(dang_qian_guan_xing, (dang_qian_shi_ke - shang_ci_shi_ke) / 1000)
      shang_ci_shi_ke = dang_qian_shi_ke
      guan_xing_yin_yong.current = xia_yi_zhuang_tai
      she_zhi_xuan_zhuan_zi_tai(xia_yi_zhuang_tai.rotation)
      if (xia_yi_zhuang_tai.pitchSpeed !== 0 || xia_yi_zhuang_tai.yawSpeed !== 0) {
        guan_xing_zhen_yin_yong.current = window.requestAnimationFrame(zhen_tui_jin)
      } else {
        guan_xing_yin_yong.current = null
        guan_xing_zhen_yin_yong.current = undefined
        she_zhi_zheng_zai_xuan_zhuan(false)
      }
    }
    guan_xing_zhen_yin_yong.current = window.requestAnimationFrame(zhen_tui_jin)
  }

  const hui_zheng_shi_jiao = useCallback(() => {
    qu_xiao_guan_xing()
    const qi_dian = xuan_zhuan_zi_tai_yin_yong.current
    if (!yun_xu_kong_jian_xuan_zhuan() || (Math.abs(qi_dian.yaw) < 0.5 && Math.abs(qi_dian.pitch) < 0.5)) {
      she_zhi_zheng_zai_xuan_zhuan(false)
      she_zhi_xuan_zhuan_zi_tai({ pitch: 0, yaw: 0 })
      chu_fa_jiao_hu?.()
      return
    }
    she_zhi_zheng_zai_xuan_zhuan(true)
    const kai_shi = performance.now()
    const chi_xu = 420
    const qi_shi_yaw = wrapLyricAngle(qi_dian.yaw)
    const qi_shi_pitch = wrapLyricAngle(qi_dian.pitch)
    const zhen_hui_zheng = (dang_qian: number) => {
      const fan_yi = Math.min(1, Math.max(0, (dang_qian - kai_shi) / chi_xu))
      const jian_ming = 1 - Math.pow(1 - fan_yi, 3)
      she_zhi_xuan_zhuan_zi_tai({
        yaw: qi_shi_yaw * (1 - jian_ming),
        pitch: qi_shi_pitch * (1 - jian_ming),
      })
      if (fan_yi < 1) {
        guan_xing_zhen_yin_yong.current = window.requestAnimationFrame(zhen_hui_zheng)
      } else {
        guan_xing_zhen_yin_yong.current = undefined
        she_zhi_zheng_zai_xuan_zhuan(false)
        she_zhi_xuan_zhuan_zi_tai({ pitch: 0, yaw: 0 })
      }
    }
    guan_xing_zhen_yin_yong.current = window.requestAnimationFrame(zhen_hui_zheng)
    chu_fa_jiao_hu?.()
  }, [qu_xiao_guan_xing, yun_xu_kong_jian_xuan_zhuan, chu_fa_jiao_hu])

  const chu_li_zhi_zhen_an_xia = (shi_jian: PointerEvent<HTMLDivElement>) => {
    const mu_biao_yuan_su = shi_jian.target as HTMLElement
    if (mu_biao_yuan_su.closest('.lyric-browse-guide, .empty-lyric-actions, .spatial-reset-pill')) return
    qu_xiao_guan_xing()
    she_zhi_zheng_zai_xuan_zhuan(false)
    tuo_zhuai_yin_yong.current = {
      x: shi_jian.clientX,
      y: shi_jian.clientY,
      qi_shi_x: shi_jian.clientX,
      qi_shi_y: shi_jian.clientY,
      qi_shi_hang_suo_yin: ji_huo_hang_suo_yin,
      su_du_x: 0,
      su_du_y: 0,
      shang_ci_shi_ke: shi_jian.timeStamp,
      yi_yi_dong: false,
      ming_zhong_ge_ci: Boolean(mu_biao_yuan_su.closest('.spatial-lyric-row')),
      suo_ding_mo_shi: null,
    }
    chu_fa_jiao_hu?.()
  }

  const chu_li_zhi_zhen_yi_dong = (shi_jian: PointerEvent<HTMLDivElement>) => {
    const tuo_zhuai_zhuang_tai = tuo_zhuai_yin_yong.current
    if (!tuo_zhuai_zhuang_tai) return
    const wei_yi_x = shi_jian.clientX - tuo_zhuai_zhuang_tai.x
    const wei_yi_y = shi_jian.clientY - tuo_zhuai_zhuang_tai.y
    const dt_miao = Math.max(0.004, (shi_jian.timeStamp - tuo_zhuai_zhuang_tai.shang_ci_shi_ke) / 1000)
    const zong_heng_cha = Math.abs(shi_jian.clientX - tuo_zhuai_zhuang_tai.qi_shi_x)
    const zong_zong_cha = Math.abs(shi_jian.clientY - tuo_zhuai_zhuang_tai.qi_shi_y)
    if (!tuo_zhuai_zhuang_tai.yi_yi_dong && Math.hypot(zong_heng_cha, zong_zong_cha) > 6) {
      tuo_zhuai_zhuang_tai.yi_yi_dong = true
      // 命中歌词文字且明显纵向拖时浏览歌词；其余任意方向（包括横拖/斜拖/空白处任意方向）全向 360° 自由旋转星空与歌词！
      const ke_zong_xiang_liu_lan =
        tuo_zhuai_zhuang_tai.ming_zhong_ge_ci && ge_ci_hang_lie_biao.length > 0 && zong_zong_cha > zong_heng_cha * 1.25
      tuo_zhuai_zhuang_tai.suo_ding_mo_shi = ke_zong_xiang_liu_lan ? 'browse' : 'rotate'
      if (tuo_zhuai_zhuang_tai.suo_ding_mo_shi === 'rotate') she_zhi_zheng_zai_xuan_zhuan(true)
      shi_jian.currentTarget.setPointerCapture(shi_jian.pointerId)
    }
    if (!tuo_zhuai_zhuang_tai.yi_yi_dong) return

    if (tuo_zhuai_zhuang_tai.suo_ding_mo_shi === 'browse') {
      const mu_biao_hang_suo_yin = Math.max(
        0,
        Math.min(
          ge_ci_hang_lie_biao.length - 1,
          Math.round((tuo_zhuai_zhuang_tai.qi_shi_y - shi_jian.clientY) / 56 + tuo_zhuai_zhuang_tai.qi_shi_hang_suo_yin),
        ),
      )
      she_zhi_tuo_dong_liu_lan_zhong(true)
      she_zhi_zheng_zai_liu_lan(true)
      she_zhi_liu_lan_hang_suo_yin(mu_biao_hang_suo_yin)
    } else if (tuo_zhuai_zhuang_tai.suo_ding_mo_shi === 'rotate' && yun_xu_kong_jian_xuan_zhuan()) {
      she_zhi_xuan_zhuan_zi_tai((jiu_zi_tai) => rotateLyric(jiu_zi_tai, wei_yi_x, wei_yi_y))
    }
    const shun_shi_x = wei_yi_x / dt_miao
    const shun_shi_y = wei_yi_y / dt_miao
    tuo_zhuai_zhuang_tai.su_du_x = tuo_zhuai_zhuang_tai.su_du_x * 0.4 + shun_shi_x * 0.6
    tuo_zhuai_zhuang_tai.su_du_y = tuo_zhuai_zhuang_tai.su_du_y * 0.4 + shun_shi_y * 0.6
    tuo_zhuai_zhuang_tai.shang_ci_shi_ke = shi_jian.timeStamp
    tuo_zhuai_zhuang_tai.x = shi_jian.clientX
    tuo_zhuai_zhuang_tai.y = shi_jian.clientY
  }

  const chu_li_zhi_zhen_tai_qi = (shi_jian: PointerEvent<HTMLDivElement>) => {
    const tuo_zhuai_zhuang_tai = tuo_zhuai_yin_yong.current
    tuo_zhuai_yin_yong.current = null
    she_zhi_tuo_dong_liu_lan_zhong(false)
    if (shi_jian.currentTarget.hasPointerCapture(shi_jian.pointerId)) {
      shi_jian.currentTarget.releasePointerCapture(shi_jian.pointerId)
    }
    if (tuo_zhuai_zhuang_tai?.suo_ding_mo_shi === 'rotate') {
      const ting_dun_hao_miao = shi_jian.timeStamp - tuo_zhuai_zhuang_tai.shang_ci_shi_ke
      if (shi_jian.type === 'pointerup' && ting_dun_hao_miao < 90) {
        qi_dong_guan_xing_xuan_zhuan(tuo_zhuai_zhuang_tai.su_du_x, tuo_zhuai_zhuang_tai.su_du_y)
      } else {
        qu_xiao_guan_xing()
        she_zhi_zheng_zai_xuan_zhuan(false)
      }
    }
  }

  useEffect(() => {
    const gen_yuan_su = gen_rong_qi_yin_yong.current
    if (!gen_yuan_su || !ge_ci_hang_lie_biao.length) return undefined
    const chu_li_gun_lun = (shi_jian: globalThis.WheelEvent) => {
      shi_jian.preventDefault()
      const bu_chang = shi_jian.deltaY > 0 ? 1 : -1
      she_zhi_zheng_zai_liu_lan(true)
      she_zhi_liu_lan_hang_suo_yin((yuan_suo_yin) =>
        Math.max(0, Math.min(ge_ci_hang_lie_biao.length - 1, yuan_suo_yin + bu_chang)),
      )
      chu_fa_jiao_hu?.()
    }
    gen_yuan_su.addEventListener('wheel', chu_li_gun_lun, { passive: false })
    return () => gen_yuan_su.removeEventListener('wheel', chu_li_gun_lun)
  }, [ge_ci_hang_lie_biao.length, chu_fa_jiao_hu])

  const xuan_zhong_ge_ci_hang = ge_ci_hang_lie_biao[ji_huo_hang_suo_yin]
  const zi_ti_zu =
    chen_jin_pei_zhi.lyricFontFamily === 'serif'
      ? 'Georgia, "Noto Serif SC", serif'
      : chen_jin_pei_zhi.lyricFontFamily === 'mono'
        ? 'ui-monospace, Consolas, monospace'
        : chen_jin_pei_zhi.lyricFontFamily === 'rounded'
          ? '"Trebuchet MS", "Microsoft YaHei UI", sans-serif'
          : 'inherit'

  const wu_tai_yang_shi = {
    transform: `perspective(1100px) rotateX(${xuan_zhuan_zi_tai.pitch + wu_tai_xiang_ji.pitch}deg) rotateY(${xuan_zhuan_zi_tai.yaw + wu_tai_xiang_ji.yaw}deg) scale(${wu_tai_xiang_ji.scale})`,
  }

  const ji_zhun_zi_hao =
    bu_ju_mo_shi === 'fullscreen'
      ? Math.min(48, Math.max(22, chen_jin_pei_zhi.lyricFontSize * 1.12))
      : Math.min(40, Math.max(18, chen_jin_pei_zhi.lyricFontSize))

  const shi_fou_pian_li_shi_jiao = Math.abs(xuan_zhuan_zi_tai.yaw) > 2 || Math.abs(xuan_zhuan_zi_tai.pitch) > 2

  return (
    <div
      ref={gen_rong_qi_yin_yong}
      className={`spatial-lyrics ${chen_jin_pei_zhi.lyricDisplayMode === 'single' ? 'spatial-lyrics-single' : 'spatial-lyrics-multiple'} ${zheng_zai_liu_lan ? 'is-browsing' : ''} ${tuo_dong_liu_lan_zhong ? 'is-dragging-browse' : ''} ${zheng_zai_xuan_zhuan ? 'is-rotating' : ''}`}
      data-layout={bu_ju_mo_shi}
      data-align={sheng_xiao_dui_qi}
      onPointerDown={chu_li_zhi_zhen_an_xia}
      onPointerMove={chu_li_zhi_zhen_yi_dong}
      onPointerUp={chu_li_zhi_zhen_tai_qi}
      onPointerCancel={chu_li_zhi_zhen_tai_qi}
      onDoubleClick={(shi_jian) => {
        if (!(shi_jian.target as HTMLElement).closest('button') && shi_fou_pian_li_shi_jiao) {
          hui_zheng_shi_jiao()
        }
      }}
    >
      <div className={`spatial-lyrics-stage ${zheng_zai_xuan_zhuan ? 'is-instant' : ''}`} style={wu_tai_yang_shi}>
        {ge_ci_hang_lie_biao.length === 0 ? (
          <div className="spatial-lyrics-empty">
            <span className="empty-lyric-orbit" aria-hidden="true">
              <Music2 size={24} />
            </span>
            <strong>{dang_qian_qu_mu?.name || '未选择歌曲'}</strong>
            <span className="empty-lyric-artist">{dang_qian_qu_mu?.singer || '星空静候下一段旋律'}</span>
            <p>暂无滚动歌词 · 沉浸聆听纯音星空</p>
            <div className="empty-lyric-actions">
              {dang_qian_qu_mu && da_kai_ge_ci_bian_ji && (
                <button type="button" className="empty-lyric-btn primary" onClick={da_kai_ge_ci_bian_ji}>
                  <Pencil size={13} /> 编辑 / 导入歌词
                </button>
              )}
              {bu_ju_mo_shi === 'fullscreen' && qie_huan_shi_tu && (
                <button type="button" className="empty-lyric-btn" onClick={qie_huan_shi_tu}>
                  <Disc3 size={14} /> 返回黑胶唱片
                </button>
              )}
            </div>
          </div>
        ) : chen_jin_pei_zhi.lyricDisplayMode === 'single' ? (
          <div className="single-lyric-focus" data-align={sheng_xiao_dui_qi}>
            <div className="single-lyric-previous" style={{ fontFamily: zi_ti_zu, textAlign: sheng_xiao_dui_qi }}>
              {ge_ci_hang_lie_biao[ji_huo_hang_suo_yin - 1]?.text || '\u00a0'}
            </div>
            <div
              className={`single-lyric-current ${chen_jin_pei_zhi.reactiveVisuals.outlineHighlight ? 'lyric-outline-highlight' : ''}`}
              style={{
                color: chen_jin_pei_zhi.lyricColor,
                fontSize: `${Math.round(ji_zhun_zi_hao * 1.18)}px`,
                fontFamily: zi_ti_zu,
                textAlign: sheng_xiao_dui_qi,
              }}
            >
              {xuan_zhong_ge_ci_hang?.text || dang_qian_qu_mu?.name || '暂无歌词'}
            </div>
            {chen_jin_pei_zhi.showTranslation && xuan_zhong_ge_ci_hang?.translation && (
              <div className="single-lyric-translation" style={{ fontFamily: zi_ti_zu, textAlign: sheng_xiao_dui_qi }}>
                {xuan_zhong_ge_ci_hang.translation}
              </div>
            )}
            {chen_jin_pei_zhi.showRoma && xuan_zhong_ge_ci_hang?.roma && (
              <div className="single-lyric-roma" style={{ fontFamily: zi_ti_zu, textAlign: sheng_xiao_dui_qi }}>
                {xuan_zhong_ge_ci_hang.roma}
              </div>
            )}
            <div className="single-lyric-next" style={{ fontFamily: zi_ti_zu, textAlign: sheng_xiao_dui_qi }}>
              {ge_ci_hang_lie_biao[ji_huo_hang_suo_yin + 1]?.text || '\u00a0'}
            </div>
          </div>
        ) : (
          <div
            className="spatial-lyrics-viewport"
            ref={shi_kou_yin_yong}
            onScroll={(shi_jian) => {
              if (shi_jian.currentTarget.scrollTop !== 0) shi_jian.currentTarget.scrollTop = 0
            }}
          >
            <div
              className={`spatial-lyric-track ${shi_fou_shun_yi || tuo_dong_liu_lan_zhong ? 'is-instant' : ''}`}
              style={{ transform: `translate3d(0, ${gui_dao_pian_yi}px, 0)` }}
            >
              {ge_ci_hang_lie_biao.map((ge_ci_hang, hang_suo_yin) => {
                const hang_pian_yi = hang_suo_yin - ji_huo_hang_suo_yin
                const hang_ju_li = Math.min(6, Math.abs(hang_pian_yi))
                const shi_fou_jiao_dian = hang_pian_yi === 0
                const jie_duan =
                  hang_pian_yi === 0 ? 'current' : hang_pian_yi < 0 ? 'past' : hang_pian_yi === 1 ? 'next' : 'future'
                const ke_jian_pan_ju_jiao = Math.abs(hang_pian_yi) <= (zheng_zai_liu_lan ? 5 : 4)
                return (
                  <button
                    type="button"
                    tabIndex={ke_jian_pan_ju_jiao ? 0 : -1}
                    ref={(jie_dian) => {
                      hang_jie_dian_yin_yong.current[hang_suo_yin] = jie_dian
                    }}
                    key={`${ge_ci_hang.time}-${hang_suo_yin}`}
                    className={`spatial-lyric-row ${shi_fou_jiao_dian ? 'is-current' : ''} ${shi_fou_jiao_dian && chen_jin_pei_zhi.reactiveVisuals.outlineHighlight ? 'lyric-outline-highlight' : ''}`}
                    data-phase={jie_duan}
                    data-distance={hang_ju_li}
                    style={
                      {
                        '--distance': hang_ju_li,
                        color: shi_fou_jiao_dian ? chen_jin_pei_zhi.lyricColor : undefined,
                        fontSize: `${ji_zhun_zi_hao}px`,
                        fontFamily: zi_ti_zu,
                        textAlign: sheng_xiao_dui_qi,
                      } as CSSProperties
                    }
                    onClick={() => {
                      she_zhi_zheng_zai_liu_lan(false)
                      tiao_zhuan_shi_jian(ge_ci_hang.time)
                      chu_fa_jiao_hu?.()
                    }}
                  >
                    <span className="lyric-main-text">{ge_ci_hang.text}</span>
                    {chen_jin_pei_zhi.showTranslation && ge_ci_hang.translation && (
                      <small className="lyric-translation">{ge_ci_hang.translation}</small>
                    )}
                    {chen_jin_pei_zhi.showRoma && ge_ci_hang.roma && <small className="lyric-roma">{ge_ci_hang.roma}</small>}
                  </button>
                )
              })}
            </div>
          </div>
        )}
      </div>

      {zheng_zai_liu_lan && ge_ci_hang_lie_biao.length > 0 && (
        <div className="lyric-browse-guide" role="toolbar" aria-label="歌词浏览定位">
          <span className="lyric-time-marker">{ge_shi_hua_shi_jian_biao(xuan_zhong_ge_ci_hang?.time)}</span>
          <span className="lyric-guide-line" aria-hidden="true" />
          <div className="lyric-guide-actions">
            <button
              type="button"
              className="lyric-guide-play"
              title="从此句开始播放"
              aria-label="从此句开始播放"
              onClick={() => {
                if (xuan_zhong_ge_ci_hang) tiao_zhuan_shi_jian(xuan_zhong_ge_ci_hang.time)
                she_zhi_zheng_zai_liu_lan(false)
              }}
            >
              <Play size={13} fill="currentColor" />
            </button>
            <button
              type="button"
              className="lyric-guide-reset"
              title="回到当前播放句"
              aria-label="回到当前播放句"
              onClick={() => {
                she_zhi_zheng_zai_liu_lan(false)
                she_zhi_liu_lan_hang_suo_yin(dang_qian_hang_suo_yin)
              }}
            >
              <RotateCcw size={13} />
            </button>
          </div>
        </div>
      )}
      {shi_fou_pian_li_shi_jiao && (
        <button
          type="button"
          className="spatial-reset-pill"
          title="双击空白或点击此处回正 360° 视角"
          onClick={hui_zheng_shi_jiao}
        >
          <Compass size={13} />
          <span>回正视角</span>
          <small>{Math.round(xuan_zhuan_zi_tai.yaw)}°</small>
        </button>
      )}
      {zong_shi_chang > 0 && zheng_zai_bo_fang && <span className="spatial-lyrics-progress" aria-hidden="true" />}
    </div>
  )
}

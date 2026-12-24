import { RotateCcw, SkipForward } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent, type WheelEvent } from 'react'
import type { ImmersiveConfig, LyricResult, Track } from '../../../shared/ipcTypes'
import { activeLyricIndex } from '../utils'
import type { LyricRotation, LyricSpin, StageCamera } from './starfieldEngine'
import { advanceLyricSpin, lyricReleaseSpin, rotateLyric } from './starfieldEngine'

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
  onSeek: (seconds: number) => void
  onTogglePlay?: () => void
  onInteraction?: () => void
  onRotationChange?: (rotation: LyricRotation) => void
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

export default function SpatialLyrics({
  track: dang_qian_qu_mu,
  lyric: ge_ci_jie_guo,
  customLyric: zi_ding_yi_ge_ci,
  time: bo_fang_shi_jian,
  duration: zong_shi_chang,
  playing: zheng_zai_bo_fang,
  immersive: chen_jin_pei_zhi,
  camera: wu_tai_xiang_ji = { scale: 1, pitch: 0, yaw: 0 },
  onSeek: tiao_zhuan_shi_jian,
  onInteraction: chu_fa_jiao_hu,
  onRotationChange: xuan_zhuan_bian_hua_hui_diao,
}: SpatialLyricsProps) {
  const ge_ci_hang_lie_biao = useMemo(
    () => he_bing_kong_jian_ge_ci(zi_ding_yi_ge_ci || ge_ci_jie_guo?.lyric, ge_ci_jie_guo?.tlyric, ge_ci_jie_guo?.rlyric, chen_jin_pei_zhi.s2t),
    [zi_ding_yi_ge_ci, chen_jin_pei_zhi.s2t, ge_ci_jie_guo?.lyric, ge_ci_jie_guo?.rlyric, ge_ci_jie_guo?.tlyric],
  )
  const dang_qian_hang_suo_yin = activeLyricIndex(ge_ci_hang_lie_biao, bo_fang_shi_jian)
  const [xuan_zhuan_zi_tai, she_zhi_xuan_zhuan_zi_tai] = useState<LyricRotation>({ pitch: 0, yaw: 0 })
  useEffect(() => {
    xuan_zhuan_bian_hua_hui_diao?.(xuan_zhuan_zi_tai)
  }, [xuan_zhuan_bian_hua_hui_diao, xuan_zhuan_zi_tai])
  const [zheng_zai_liu_lan, she_zhi_zheng_zai_liu_lan] = useState(false)
  const [liu_lan_hang_suo_yin, she_zhi_liu_lan_hang_suo_yin] = useState(dang_qian_hang_suo_yin)
  const tuo_zhuai_yin_yong = useRef<{
    x: number
    y: number
    qi_shi_x: number
    qi_shi_y: number
    su_du_x: number
    su_du_y: number
    yi_yi_dong: boolean
    ming_zhong_ge_ci: boolean
  } | null>(null)
  const guan_xing_yin_yong = useRef<LyricSpin | null>(null)
  const guan_xing_zhen_yin_yong = useRef<number | undefined>()
  const liu_lan_ding_shi_qi_yin_yong = useRef<number | undefined>()
  const ji_huo_hang_suo_yin = zheng_zai_liu_lan ? Math.max(0, liu_lan_hang_suo_yin) : Math.max(0, dang_qian_hang_suo_yin)

  useEffect(() => {
    if (!zheng_zai_liu_lan) she_zhi_liu_lan_hang_suo_yin(dang_qian_hang_suo_yin)
  }, [zheng_zai_liu_lan, dang_qian_hang_suo_yin])

  useEffect(
    () => () => {
      if (liu_lan_ding_shi_qi_yin_yong.current) window.clearTimeout(liu_lan_ding_shi_qi_yin_yong.current)
      if (guan_xing_zhen_yin_yong.current) window.cancelAnimationFrame(guan_xing_zhen_yin_yong.current)
    },
    [],
  )

  useEffect(() => {
    if (!zheng_zai_liu_lan) return
    if (liu_lan_ding_shi_qi_yin_yong.current) window.clearTimeout(liu_lan_ding_shi_qi_yin_yong.current)
    liu_lan_ding_shi_qi_yin_yong.current = window.setTimeout(() => {
      she_zhi_zheng_zai_liu_lan(false)
      she_zhi_liu_lan_hang_suo_yin(dang_qian_hang_suo_yin)
    }, 5000)
  }, [zheng_zai_liu_lan, liu_lan_hang_suo_yin, dang_qian_hang_suo_yin])

  const qi_dong_guan_xing_xuan_zhuan = (su_du_x: number, su_du_y: number) => {
    guan_xing_yin_yong.current = lyricReleaseSpin(xuan_zhuan_zi_tai, su_du_x, su_du_y)
    let shang_ci_shi_ke = performance.now()
    const zhen_tui_jin = (dang_qian_shi_ke: number) => {
      const dang_qian_guan_xing = guan_xing_yin_yong.current
      if (!dang_qian_guan_xing) return
      const xia_yi_zhuang_tai = advanceLyricSpin(dang_qian_guan_xing, (dang_qian_shi_ke - shang_ci_shi_ke) / 1000)
      shang_ci_shi_ke = dang_qian_shi_ke
      guan_xing_yin_yong.current = xia_yi_zhuang_tai
      she_zhi_xuan_zhuan_zi_tai(xia_yi_zhuang_tai.rotation)
      if (
        xia_yi_zhuang_tai.pitchSpeed ||
        xia_yi_zhuang_tai.yawSpeed ||
        Math.abs(xia_yi_zhuang_tai.rotation.pitch) > 0.3 ||
        Math.abs(xia_yi_zhuang_tai.rotation.yaw) > 0.3
      ) {
        guan_xing_zhen_yin_yong.current = window.requestAnimationFrame(zhen_tui_jin)
      } else {
        guan_xing_yin_yong.current = null
        she_zhi_xuan_zhuan_zi_tai({ pitch: 0, yaw: 0 })
      }
    }
    if (guan_xing_zhen_yin_yong.current) window.cancelAnimationFrame(guan_xing_zhen_yin_yong.current)
    guan_xing_zhen_yin_yong.current = window.requestAnimationFrame(zhen_tui_jin)
  }

  const chu_li_zhi_zhen_an_xia = (shi_jian: PointerEvent<HTMLDivElement>) => {
    const mu_biao_yuan_su = shi_jian.target as HTMLElement
    tuo_zhuai_yin_yong.current = {
      x: shi_jian.clientX,
      y: shi_jian.clientY,
      qi_shi_x: shi_jian.clientX,
      qi_shi_y: shi_jian.clientY,
      su_du_x: 0,
      su_du_y: 0,
      yi_yi_dong: false,
      ming_zhong_ge_ci: Boolean(mu_biao_yuan_su.closest('.spatial-lyric-row')),
    }
    chu_fa_jiao_hu?.()
  }

  const chu_li_zhi_zhen_yi_dong = (shi_jian: PointerEvent<HTMLDivElement>) => {
    const tuo_zhuai_zhuang_tai = tuo_zhuai_yin_yong.current
    if (!tuo_zhuai_zhuang_tai) return
    const wei_yi_x = shi_jian.clientX - tuo_zhuai_zhuang_tai.x
    const wei_yi_y = shi_jian.clientY - tuo_zhuai_zhuang_tai.y
    if (
      !tuo_zhuai_zhuang_tai.yi_yi_dong &&
      Math.hypot(shi_jian.clientX - tuo_zhuai_zhuang_tai.qi_shi_x, shi_jian.clientY - tuo_zhuai_zhuang_tai.qi_shi_y) > 6
    ) {
      tuo_zhuai_zhuang_tai.yi_yi_dong = true
      shi_jian.currentTarget.setPointerCapture(shi_jian.pointerId)
    }
    if (!tuo_zhuai_zhuang_tai.yi_yi_dong) return
    if (tuo_zhuai_zhuang_tai.ming_zhong_ge_ci) {
      const mu_biao_hang_suo_yin = Math.max(
        0,
        Math.min(
          ge_ci_hang_lie_biao.length - 1,
          Math.round((tuo_zhuai_zhuang_tai.qi_shi_y - shi_jian.clientY) / 58 + dang_qian_hang_suo_yin),
        ),
      )
      she_zhi_zheng_zai_liu_lan(true)
      she_zhi_liu_lan_hang_suo_yin(mu_biao_hang_suo_yin)
    } else if (chen_jin_pei_zhi.lyricMotionEnabled) {
      she_zhi_xuan_zhuan_zi_tai((jiu_zi_tai) => rotateLyric(jiu_zi_tai, wei_yi_x, wei_yi_y))
    }
    tuo_zhuai_zhuang_tai.su_du_x = wei_yi_x
    tuo_zhuai_zhuang_tai.su_du_y = wei_yi_y
    tuo_zhuai_zhuang_tai.x = shi_jian.clientX
    tuo_zhuai_zhuang_tai.y = shi_jian.clientY
  }

  const chu_li_zhi_zhen_tai_qi = (shi_jian: PointerEvent<HTMLDivElement>) => {
    const tuo_zhuai_zhuang_tai = tuo_zhuai_yin_yong.current
    tuo_zhuai_yin_yong.current = null
    if (shi_jian.currentTarget.hasPointerCapture(shi_jian.pointerId)) {
      shi_jian.currentTarget.releasePointerCapture(shi_jian.pointerId)
    }
    if (tuo_zhuai_zhuang_tai?.yi_yi_dong && !tuo_zhuai_zhuang_tai.ming_zhong_ge_ci && chen_jin_pei_zhi.lyricMotionEnabled) {
      qi_dong_guan_xing_xuan_zhuan(tuo_zhuai_zhuang_tai.su_du_x, tuo_zhuai_zhuang_tai.su_du_y)
    }
  }

  const chu_li_gun_lun = (shi_jian: WheelEvent<HTMLDivElement>) => {
    if (!ge_ci_hang_lie_biao.length) return
    shi_jian.preventDefault()
    she_zhi_zheng_zai_liu_lan(true)
    she_zhi_liu_lan_hang_suo_yin((yuan_suo_yin) =>
      Math.max(0, Math.min(ge_ci_hang_lie_biao.length - 1, yuan_suo_yin + (shi_jian.deltaY > 0 ? 1 : -1))),
    )
    chu_fa_jiao_hu?.()
  }

  const xuan_zhong_ge_ci_hang = ge_ci_hang_lie_biao[ji_huo_hang_suo_yin]
  const ke_jian_ge_ci_hang =
    chen_jin_pei_zhi.lyricDisplayMode === 'single'
      ? []
      : ge_ci_hang_lie_biao.slice(Math.max(0, ji_huo_hang_suo_yin - 4), Math.min(ge_ci_hang_lie_biao.length, ji_huo_hang_suo_yin + 5))
  const zi_ti_zu =
    chen_jin_pei_zhi.lyricFontFamily === 'serif'
      ? 'Georgia, serif'
      : chen_jin_pei_zhi.lyricFontFamily === 'mono'
        ? 'ui-monospace, monospace'
        : chen_jin_pei_zhi.lyricFontFamily === 'rounded'
          ? 'Trebuchet MS, sans-serif'
          : 'inherit'
  const wu_tai_yang_shi = {
    transform: `perspective(1100px) rotateX(${xuan_zhuan_zi_tai.pitch + wu_tai_xiang_ji.pitch}deg) rotateY(${xuan_zhuan_zi_tai.yaw + wu_tai_xiang_ji.yaw}deg) scale(${wu_tai_xiang_ji.scale})`,
  }

  return (
    <div
      className={`spatial-lyrics ${chen_jin_pei_zhi.lyricDisplayMode === 'single' ? 'spatial-lyrics-single' : 'spatial-lyrics-multiple'} ${zheng_zai_liu_lan ? 'is-browsing' : ''}`}
      onPointerDown={chu_li_zhi_zhen_an_xia}
      onPointerMove={chu_li_zhi_zhen_yi_dong}
      onPointerUp={chu_li_zhi_zhen_tai_qi}
      onPointerCancel={chu_li_zhi_zhen_tai_qi}
      onWheel={chu_li_gun_lun}
    >
      <div className="spatial-lyrics-stage" style={wu_tai_yang_shi}>
        {chen_jin_pei_zhi.lyricDisplayMode === 'single' ? (
          <div className="single-lyric-focus">
            <div className="single-lyric-previous">{ge_ci_hang_lie_biao[Math.max(0, ji_huo_hang_suo_yin - 1)]?.text || ' '}</div>
            <div
              className={`single-lyric-current ${chen_jin_pei_zhi.reactiveVisuals.outlineHighlight ? 'lyric-outline-highlight' : ''}`}
              style={{
                color: chen_jin_pei_zhi.lyricColor,
                fontSize: `${chen_jin_pei_zhi.lyricFontSize}px`,
                fontFamily: zi_ti_zu,
                textAlign: chen_jin_pei_zhi.lyricAlign,
              }}
            >
              {xuan_zhong_ge_ci_hang?.text || dang_qian_qu_mu?.name || '暂无歌词'}
            </div>
            {chen_jin_pei_zhi.showTranslation && xuan_zhong_ge_ci_hang?.translation && (
              <div className="single-lyric-translation">{xuan_zhong_ge_ci_hang.translation}</div>
            )}
            {chen_jin_pei_zhi.showRoma && xuan_zhong_ge_ci_hang?.roma && (
              <div className="single-lyric-roma">{xuan_zhong_ge_ci_hang.roma}</div>
            )}
          </div>
        ) : ge_ci_hang_lie_biao.length > 0 ? (
          <div className="spatial-lyric-list">
            {ke_jian_ge_ci_hang.map((ge_ci_hang, pian_yi_suo_yin) => {
              const hang_suo_yin = Math.max(0, ji_huo_hang_suo_yin - 4) + pian_yi_suo_yin
              const hang_ju_li = hang_suo_yin - ji_huo_hang_suo_yin
              const shi_fou_jiao_dian = hang_ju_li === 0
              return (
                <button
                  type="button"
                  key={`${ge_ci_hang.time}-${hang_suo_yin}`}
                  className={`spatial-lyric-row ${shi_fou_jiao_dian ? 'is-current' : ''}`}
                  style={
                    {
                      '--distance': Math.abs(hang_ju_li),
                      color: shi_fou_jiao_dian ? chen_jin_pei_zhi.lyricColor : undefined,
                      fontSize: `${chen_jin_pei_zhi.lyricFontSize * (shi_fou_jiao_dian ? 1.08 : 0.82)}px`,
                      fontFamily: zi_ti_zu,
                      textAlign: chen_jin_pei_zhi.lyricAlign,
                    } as CSSProperties
                  }
                  onClick={() => {
                    she_zhi_zheng_zai_liu_lan(false)
                    tiao_zhuan_shi_jian(ge_ci_hang.time)
                    chu_fa_jiao_hu?.()
                  }}
                >
                  <span>{ge_ci_hang.text}</span>
                  {chen_jin_pei_zhi.showTranslation && ge_ci_hang.translation && <small>{ge_ci_hang.translation}</small>}
                  {chen_jin_pei_zhi.showRoma && ge_ci_hang.roma && <small className="lyric-roma">{ge_ci_hang.roma}</small>}
                </button>
              )
            })}
          </div>
        ) : (
          <div className="spatial-lyrics-empty" style={{ textAlign: 'center', fontSize: 16 }}>
            暂无歌词
          </div>
        )}
      </div>
      {zheng_zai_liu_lan && (
        <div className="lyric-browse-tools">
          <span className="lyric-time-marker">
            {xuan_zhong_ge_ci_hang
              ? `${Math.floor(xuan_zhong_ge_ci_hang.time / 60)}:${String(Math.floor(xuan_zhong_ge_ci_hang.time % 60)).padStart(2, '0')}`
              : '--:--'}
          </span>
          <button
            type="button"
            onClick={() => {
              if (xuan_zhong_ge_ci_hang) tiao_zhuan_shi_jian(xuan_zhong_ge_ci_hang.time)
              she_zhi_zheng_zai_liu_lan(false)
            }}
          >
            <SkipForward size={14} /> 播放此句
          </button>
          <button
            type="button"
            onClick={() => {
              she_zhi_zheng_zai_liu_lan(false)
              she_zhi_liu_lan_hang_suo_yin(dang_qian_hang_suo_yin)
              tiao_zhuan_shi_jian(bo_fang_shi_jian)
            }}
          >
            <RotateCcw size={14} /> 回到当前
          </button>
        </div>
      )}
      {zong_shi_chang > 0 && zheng_zai_bo_fang && <span className="spatial-lyrics-progress" aria-hidden="true" />}
    </div>
  )
}

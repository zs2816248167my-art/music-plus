import { RotateCcw, SkipForward } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent, type WheelEvent } from 'react'
import type { ImmersiveConfig, LyricResult, Track } from '../../../shared/ipcTypes'
import { activeLyricIndex } from '../utils'
import type { LyricRotation, LyricSpin, StageCamera } from './starfieldEngine'
import { advanceLyricSpin, lyricReleaseSpin, rotateLyric } from './starfieldEngine'

interface LyricLine { time: number; text: string; translation?: string; roma?: string }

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

const S2T_PAIRS: ReadonlyArray<[string, string]> = [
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
const S2T_MAP = new Map<string, string>(S2T_PAIRS)
const convertS2T = (text: string) => text.replace(/[\u3400-\u9fff]/g, (character) => S2T_MAP.get(character) || character)

const parseLrc = (text?: string) => {
  if (!text) return [] as Array<{ time: number; text: string }>
  const result: Array<{ time: number; text: string }> = []
  for (const line of text.split(/\r?\n/)) {
    const matches = [...line.matchAll(/\[(\d{1,2}):(\d{2})(?:[.:](\d{1,3}))?\](.*)/g)]
    for (const match of matches) {
      const content = match[4].trim()
      if (content) result.push({ time: Number(match[1]) * 60 + Number(match[2]) + Number(`0.${match[3] || '0'}`), text: content })
    }
  }
  return result.sort((a, b) => a.time - b.time)
}

const mergeLyrics = (mainText: string | undefined, translationText: string | undefined, romaText: string | undefined, s2t: boolean): LyricLine[] => {
  const main = parseLrc(mainText)
  const translations = parseLrc(translationText)
  const roma = parseLrc(romaText)
  return main.map((line) => ({ time: line.time, text: s2t ? convertS2T(line.text) : line.text, translation: translations.find((item) => Math.abs(item.time - line.time) < 0.35)?.text, roma: roma.find((item) => Math.abs(item.time - line.time) < 0.35)?.text }))
}

export default function SpatialLyrics({ track, lyric, customLyric, time, duration, playing, immersive, camera = { scale: 1, pitch: 0, yaw: 0 }, onSeek, onInteraction, onRotationChange }: SpatialLyricsProps) {
  const lines = useMemo(() => mergeLyrics(customLyric || lyric?.lyric, lyric?.tlyric, lyric?.rlyric, immersive.s2t), [customLyric, immersive.s2t, lyric?.lyric, lyric?.rlyric, lyric?.tlyric])
  const currentIndex = activeLyricIndex(lines, time)
  const [rotation, setRotation] = useState<LyricRotation>({ pitch: 0, yaw: 0 })
  useEffect(() => { onRotationChange?.(rotation) }, [onRotationChange, rotation])
  const [browsing, setBrowsing] = useState(false)
  const [browseIndex, setBrowseIndex] = useState(currentIndex)
  const dragRef = useRef<{ x: number; y: number; startX: number; startY: number; velocityX: number; velocityY: number; moved: boolean; lyricHit: boolean } | null>(null)
  const spinRef = useRef<LyricSpin | null>(null)
  const spinFrameRef = useRef<number | undefined>()
  const browseTimerRef = useRef<number | undefined>()
  const activeIndex = browsing ? Math.max(0, browseIndex) : Math.max(0, currentIndex)

  useEffect(() => { if (!browsing) setBrowseIndex(currentIndex) }, [browsing, currentIndex])
  useEffect(() => () => { if (browseTimerRef.current) window.clearTimeout(browseTimerRef.current); if (spinFrameRef.current) window.cancelAnimationFrame(spinFrameRef.current) }, [])
  useEffect(() => {
    if (!browsing) return
    if (browseTimerRef.current) window.clearTimeout(browseTimerRef.current)
    browseTimerRef.current = window.setTimeout(() => { setBrowsing(false); setBrowseIndex(currentIndex) }, 5000)
  }, [browsing, browseIndex, currentIndex])

  const startSpin = (velocityX: number, velocityY: number) => {
    spinRef.current = lyricReleaseSpin(rotation, velocityX, velocityY)
    let previous = performance.now()
    const tick = (now: number) => {
      const spin = spinRef.current
      if (!spin) return
      const next = advanceLyricSpin(spin, (now - previous) / 1000)
      previous = now
      spinRef.current = next
      setRotation(next.rotation)
      if (next.pitchSpeed || next.yawSpeed || Math.abs(next.rotation.pitch) > 0.3 || Math.abs(next.rotation.yaw) > 0.3) spinFrameRef.current = window.requestAnimationFrame(tick)
      else { spinRef.current = null; setRotation({ pitch: 0, yaw: 0 }) }
    }
    if (spinFrameRef.current) window.cancelAnimationFrame(spinFrameRef.current)
    spinFrameRef.current = window.requestAnimationFrame(tick)
  }

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement
    dragRef.current = { x: event.clientX, y: event.clientY, startX: event.clientX, startY: event.clientY, velocityX: 0, velocityY: 0, moved: false, lyricHit: Boolean(target.closest('.spatial-lyric-row')) }
    onInteraction?.()
  }
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current
    if (!drag) return
    const dx = event.clientX - drag.x
    const dy = event.clientY - drag.y
    if (!drag.moved && Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) > 6) {
      drag.moved = true
      event.currentTarget.setPointerCapture(event.pointerId)
    }
    if (!drag.moved) return
    if (drag.lyricHit) {
      const next = Math.max(0, Math.min(lines.length - 1, Math.round((drag.startY - event.clientY) / 58 + currentIndex)))
      setBrowsing(true)
      setBrowseIndex(next)
    } else if (immersive.lyricMotionEnabled) setRotation((value) => rotateLyric(value, dx, dy))
    drag.velocityX = dx
    drag.velocityY = dy
    drag.x = event.clientX
    drag.y = event.clientY
  }
  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current
    dragRef.current = null
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId)
    if (drag?.moved && !drag.lyricHit && immersive.lyricMotionEnabled) startSpin(drag.velocityX, drag.velocityY)
  }
  const onWheel = (event: WheelEvent<HTMLDivElement>) => {
    if (!lines.length) return
    event.preventDefault()
    setBrowsing(true)
    setBrowseIndex((value) => Math.max(0, Math.min(lines.length - 1, value + (event.deltaY > 0 ? 1 : -1))))
    onInteraction?.()
  }

  const selected = lines[activeIndex]
  const displayLines = immersive.lyricDisplayMode === 'single' ? [] : lines.slice(Math.max(0, activeIndex - 4), Math.min(lines.length, activeIndex + 5))
  const fontFamily = immersive.lyricFontFamily === 'serif' ? 'Georgia, serif' : immersive.lyricFontFamily === 'mono' ? 'ui-monospace, monospace' : immersive.lyricFontFamily === 'rounded' ? 'Trebuchet MS, sans-serif' : 'inherit'
  const stageStyle = { transform: `perspective(1100px) rotateX(${rotation.pitch + camera.pitch}deg) rotateY(${rotation.yaw + camera.yaw}deg) scale(${camera.scale})` }

  return <div className={`spatial-lyrics ${immersive.lyricDisplayMode === 'single' ? 'spatial-lyrics-single' : 'spatial-lyrics-multiple'} ${browsing ? 'is-browsing' : ''}`} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp} onWheel={onWheel}>
    <div className="spatial-lyrics-stage" style={stageStyle}>
      {immersive.lyricDisplayMode === 'single' ? <div className="single-lyric-focus">
        <div className="single-lyric-previous">{lines[Math.max(0, activeIndex - 1)]?.text || ' '}</div>
        <div className={`single-lyric-current ${immersive.reactiveVisuals.outlineHighlight ? 'lyric-outline-highlight' : ''}`} style={{ color: immersive.lyricColor, fontSize: `${immersive.lyricFontSize}px`, fontFamily, textAlign: immersive.lyricAlign }}>{selected?.text || track?.name || '暂无歌词'}</div>
        {immersive.showTranslation && selected?.translation && <div className="single-lyric-translation">{selected.translation}</div>}
        {immersive.showRoma && selected?.roma && <div className="single-lyric-roma">{selected.roma}</div>}
      </div> : lines.length > 0 ? <div className="spatial-lyric-list">
        {displayLines.map((line, offset) => {
          const index = Math.max(0, activeIndex - 4) + offset
          const distance = index - activeIndex
          const focus = distance === 0
          return <button type="button" key={`${line.time}-${index}`} className={`spatial-lyric-row ${focus ? 'is-current' : ''}`} style={{ '--distance': Math.abs(distance), color: focus ? immersive.lyricColor : undefined, fontSize: `${immersive.lyricFontSize * (focus ? 1.08 : 0.82)}px`, fontFamily, textAlign: immersive.lyricAlign } as CSSProperties} onClick={() => { setBrowsing(false); onSeek(line.time); onInteraction?.() }}><span>{line.text}</span>{immersive.showTranslation && line.translation && <small>{line.translation}</small>}{immersive.showRoma && line.roma && <small className="lyric-roma">{line.roma}</small>}</button>
        })}
      </div> : <div className="spatial-lyrics-empty" style={{ textAlign: 'center', fontSize: 16 }}>暂无歌词</div>}
    </div>
    {browsing && <div className="lyric-browse-tools"><span className="lyric-time-marker">{selected ? `${Math.floor(selected.time / 60)}:${String(Math.floor(selected.time % 60)).padStart(2, '0')}` : '--:--'}</span><button type="button" onClick={() => { if (selected) onSeek(selected.time); setBrowsing(false) }}><SkipForward size={14} /> 播放此句</button><button type="button" onClick={() => { setBrowsing(false); setBrowseIndex(currentIndex); onSeek(time) }}><RotateCcw size={14} /> 回到当前</button></div>}
    {duration > 0 && playing && <span className="spatial-lyrics-progress" aria-hidden="true" />}
  </div>
}

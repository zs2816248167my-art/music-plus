import { useState } from 'react'
import CoverFlow3D from '../components/CoverFlow3D'
import { chuang_jian_qing_xie_shi_jian } from '../motion/li_ti_qing_xie'
import { Calendar, Compass, Headphones, Heart, Play, Radio, RefreshCw, Sparkles } from 'lucide-react'
import type { OnlineMusicSource, RecommendationMode, RecommendResult, Track } from '../../../shared/ipcTypes'
import CoverImage from '../components/CoverImage'
import { CardGridSkeleton, HeroCardsSkeleton, TrackListSkeleton } from '../components/Skeleton'
import StateView from '../components/StateView'
import TrackRow from '../components/TrackRow'
import VirtualTrackList from '../components/VirtualTrackList'
import { sources } from '../utils'

export interface RecommendPageProps {
  heroMode?: 'coverflow' | 'grid'
  onHeroModeChange?: (mode: 'coverflow' | 'grid') => void
  enable3DEffects?: boolean
  source: OnlineMusicSource
  recommendationMode?: RecommendationMode
  onRecommendationModeChange?: (mode: RecommendationMode) => void
  result?: RecommendResult | null
  loading?: boolean
  error?: string
  playing?: Track | null
  isPlaying?: boolean
  favoriteTracks?: Track[]
  isFavorite?: (track: Track) => boolean
  onSourceChange: (source: OnlineMusicSource) => void
  onRefresh: (force?: boolean) => void
  onPlay: (track: Track, list?: Track[]) => void
  onStartFM?: () => void
  fmMode?: boolean
  onPlayLove?: () => void
  onOpenPlaylist?: (id: string, source: OnlineMusicSource) => void
  onPrefetchDetail?: (id: string, source: OnlineMusicSource) => void
  onOpenReport?: () => void
  onPrefetch?: (track: Track, priority?: 'high' | 'normal') => void
  onVisibleTracksChange?: (tracks: Track[], start: number, end: number) => void
  onFavorite?: (track: Track) => void
  onDownload?: (track: Track) => void
  onComments?: (track: Track) => void
  onArtistClick?: (artist: string) => void
  onMore?: (track: Track) => void
  onDislike?: (track: Track) => void
  proxyImage?: (url: string) => Promise<string>
}

const yu_zhong_ming_cheng_ying_she: Record<string, string> = {
  zh: '华语',
  yue: '粤语',
  en: '欧美',
  ja: '日语',
  ko: '韩语',
}
const feng_ge_ming_cheng_ying_she: Record<string, string> = {
  rock: '摇滚',
  hiphop: '说唱',
  electronic: '电子',
  folk: '民谣',
  classical: '古典',
  jazz: '爵士',
  rnb: 'R&B',
  ost: '原声',
  pop: '流行',
}

const tui_jian_mo_shi_xuan_xiang: Array<{ id: RecommendationMode; label: string; tip: string }> = [
  { id: 'taste', label: '贴近口味', tip: '保留更多常听风格与熟悉歌手，稳定耐听' },
  { id: 'balanced', label: '均衡发现', tip: '跨歌手相似与熟悉口味均衡配比（默认）' },
  { id: 'discovery', label: '大胆破圈', tip: '严控已听歌手占比，重点挖掘新歌手与新曲风' },
]

export default function RecommendPage({
  heroMode: wai_bu_mo_shi,
  onHeroModeChange: qie_huan_mo_shi,
  enable3DEffects: li_ti = true,
  source: dang_qian_ping_tai,
  recommendationMode: tui_jian_mo_shi = 'balanced',
  onRecommendationModeChange: qie_huan_tui_jian_mo_shi,
  result: tui_jian_jie_guo,
  loading: jia_zai_zhong = false,
  error: cuo_wu_xin_xi,
  playing: zheng_zai_bo_fang_qu_mu,
  isPlaying: shi_fou_bo_fang_zhong = false,
  favoriteTracks: xi_huan_qu_mu_lie_biao = [],
  isFavorite: pan_duan_shi_fou_xi_huan,
  onSourceChange: qie_huan_ping_tai,
  onRefresh: shua_xin_tui_jian,
  onPlay: bo_fang_qu_mu,
  onStartFM: kai_qi_man_you_fm,
  fmMode: man_you_fm_mo_shi = false,
  onPlayLove: bo_fang_hong_xin_man_you,
  onOpenPlaylist: da_kai_ge_dan,
  onPrefetchDetail: yu_qu_ge_dan_xiang_qing,
  onOpenReport: da_kai_ting_ge_bao_gao,
  onPrefetch: yu_qu_qu_mu,
  onVisibleTracksChange: ke_jian_qu_mu_bian_geng,
  onFavorite: qie_huan_xi_huan,
  onDownload: xia_zai_qu_mu,
  onComments: da_kai_ping_lun,
  onArtistClick: dian_ji_ge_shou,
  onMore: geng_duo_cao_zuo,
  onDislike: biao_ji_bu_xi_huan,
  proxyImage: dai_li_tu_pian,
}: RecommendPageProps) {
  const [ben_di_mo_shi, she_zhi_mo_shi] = useState(wai_bu_mo_shi ?? 'coverflow')
  const mo_shi = qie_huan_mo_shi && wai_bu_mo_shi ? wai_bu_mo_shi : ben_di_mo_shi
  if (cuo_wu_xin_xi) return <StateView kind="error" description={cuo_wu_xin_xi} onRetry={() => shua_xin_tui_jian()} />

  const shou_xuan_yu_zhong_wen_an = tui_jian_jie_guo?.topLanguage
    ? yu_zhong_ming_cheng_ying_she[tui_jian_jie_guo.topLanguage] || '华语'
    : '精选'
  const shou_xuan_feng_ge_wen_an = tui_jian_jie_guo?.topStyle
    ? feng_ge_ming_cheng_ying_she[tui_jian_jie_guo.topStyle] || '每日听歌画像'
    : '根据近期播放整理'

  const zhu_tui_ka_pian_lie_biao = tui_jian_jie_guo
    ? [
        {
          bian_shi: 'daily',
          hui_zhang: '每日推荐',
          tu_biao: Calendar,
          biao_ti: `今日 ${Math.max(tui_jian_jie_guo.songs.length, 1)} 首推荐`,
          fu_biao_ti: tui_jian_jie_guo.songs[0] ? `从《${tui_jian_jie_guo.songs[0].name}》听起` : '基于真实听歌偏好',
          feng_mian: tui_jian_jie_guo.songs[0]?.img || tui_jian_jie_guo.playlists[0]?.cover,
          dian_ji_hui_diao: () => {
            if (tui_jian_jie_guo.songs.length) bo_fang_qu_mu(tui_jian_jie_guo.songs[0], tui_jian_jie_guo.songs)
            else if (tui_jian_jie_guo.playlists[0]) {
              da_kai_ge_dan?.(tui_jian_jie_guo.playlists[0].id, tui_jian_jie_guo.playlists[0].source)
            }
          },
        },
        {
          bian_shi: 'fm',
          hui_zhang: '私人漫游 FM',
          tu_biao: Radio,
          biao_ti: man_you_fm_mo_shi ? '漫游中' : '开启实时调权',
          fu_biao_ti: '边听边学，越听越懂你',
          feng_mian: tui_jian_jie_guo.songs[1]?.img || tui_jian_jie_guo.playlists[0]?.cover,
          dian_ji_hui_diao: () => kai_qi_man_you_fm?.(),
        },
        {
          bian_shi: 'love',
          hui_zhang: '红心漫游',
          tu_biao: Heart,
          biao_ti: '我喜欢的旋律',
          fu_biao_ti: xi_huan_qu_mu_lie_biao.length
            ? `已收藏 ${xi_huan_qu_mu_lie_biao.length} 首红心歌曲`
            : '收藏歌曲后开启红心漫游',
          feng_mian: xi_huan_qu_mu_lie_biao[0]?.img || tui_jian_jie_guo.playlists[1]?.cover,
          dian_ji_hui_diao: () => bo_fang_hong_xin_man_you?.(),
        },
        {
          bian_shi: 'radar',
          hui_zhang: '时段场景雷达',
          tu_biao: Compass,
          biao_ti:
            tui_jian_jie_guo.timeBucket === 'morning'
              ? '清晨通勤'
              : tui_jian_jie_guo.timeBucket === 'daytime'
                ? '白天专注'
                : tui_jian_jie_guo.timeBucket === 'evening'
                  ? '傍晚放松'
                  : '深夜独处',
          fu_biao_ti: `${shou_xuan_yu_zhong_wen_an} · ${shou_xuan_feng_ge_wen_an}`,
          feng_mian: tui_jian_jie_guo.playlists[0]?.cover || tui_jian_jie_guo.songs[2]?.img,
          dian_ji_hui_diao: () => {
            if (tui_jian_jie_guo.playlists[0]) {
              da_kai_ge_dan?.(tui_jian_jie_guo.playlists[0].id, tui_jian_jie_guo.playlists[0].source)
            }
          },
        },
        {
          bian_shi: 'report',
          hui_zhang: '听歌报告',
          tu_biao: Sparkles,
          biao_ti: '本地听歌画像',
          fu_biao_ti: '24 小时时段与偏好趋势',
          feng_mian: tui_jian_jie_guo.playlists[2]?.cover || tui_jian_jie_guo.songs[3]?.img,
          dian_ji_hui_diao: () => da_kai_ting_ge_bao_gao?.(),
        },
      ]
    : []

  return (
    <div>
      <div className="section-head recommend-head">
        <div>
          <h1>为我推荐</h1>
          <p>根据真实播放与收藏整理的每日推荐与精选歌单</p>
        </div>
        <div className="toolbar">
          <div className="segmented" role="group" aria-label="推荐探索模式">
            {tui_jian_mo_shi_xuan_xiang.map((xuan_xiang) => (
              <button
                key={xuan_xiang.id}
                type="button"
                title={xuan_xiang.tip}
                aria-pressed={tui_jian_mo_shi === xuan_xiang.id}
                className={tui_jian_mo_shi === xuan_xiang.id ? 'active' : ''}
                onClick={() => qie_huan_tui_jian_mo_shi?.(xuan_xiang.id)}
              >
                {xuan_xiang.label}
              </button>
            ))}
          </div>
          <div className="segmented" role="group" aria-label="主推展示方式">
            {(['coverflow', 'grid'] as const).map((xiang) => (
              <button key={xiang} type="button" aria-pressed={mo_shi === xiang} className={mo_shi === xiang ? 'active' : ''}
                onClick={() => {
                  she_zhi_mo_shi(xiang)
                  qie_huan_mo_shi?.(xiang)
                }}
              >{xiang === 'coverflow' ? '3D 舞台' : '网格海报'}</button>
            ))}
          </div>
          <div className="segmented">
            {sources.map((ping_tai_xiang) => (
              <button
                className={ping_tai_xiang.id === dang_qian_ping_tai ? 'active' : ''}
                key={ping_tai_xiang.id}
                onClick={() => qie_huan_ping_tai(ping_tai_xiang.id)}
              >
                {ping_tai_xiang.name}
              </button>
            ))}
          </div>
          <button className="btn" onClick={() => shua_xin_tui_jian()}>
            <RefreshCw size={14} /> 刷新
          </button>
        </div>
      </div>

      {jia_zai_zhong || !tui_jian_jie_guo ? (
        <>
          <HeroCardsSkeleton />
          <div className="section-head" style={{ marginTop: 28 }}>
            <h2>推荐歌单</h2>
          </div>
          <CardGridSkeleton columns={6} />
          <div className="section-head" style={{ marginTop: 28 }}>
            <h2>猜你喜欢</h2>
          </div>
          <TrackListSkeleton />
        </>
      ) : (
        <>
          {mo_shi === 'coverflow' ? (
            <CoverFlow3D
              proxyImage={dai_li_tu_pian}
              enable3D={li_ti}
              items={[
                ...zhu_tui_ka_pian_lie_biao.map((ka_pian) => ({
                  id: ka_pian.bian_shi, badge: ka_pian.hui_zhang, icon: ka_pian.tu_biao,
                  title: ka_pian.biao_ti, subtitle: ka_pian.fu_biao_ti, cover: ka_pian.feng_mian,
                  active: ka_pian.bian_shi === 'fm' && man_you_fm_mo_shi, onClick: ka_pian.dian_ji_hui_diao,
                })),
                ...tui_jian_jie_guo.playlists.slice(0, 2).map((ge_dan) => ({
                  id: ge_dan.source + ':' + ge_dan.id, badge: '推荐歌单', title: ge_dan.name,
                  subtitle: ge_dan.author || '精选歌单', cover: ge_dan.cover,
                  onClick: () => da_kai_ge_dan?.(ge_dan.id, ge_dan.source),
                })),
              ]}
            />
          ) : (
            <div className="hero-grid">
              {zhu_tui_ka_pian_lie_biao.map((ka_pian) => {
                const Ka_pian_tu_biao = ka_pian.tu_biao
                return (
                  <button
                    {...chuang_jian_qing_xie_shi_jian({ disabled: !li_ti })}
                    className={`hero-card ${li_ti ? 'tilt-3d' : ''} ${ka_pian.bian_shi === 'fm' && man_you_fm_mo_shi ? 'fm-active' : ''}`}
                    key={ka_pian.bian_shi}
                    onClick={ka_pian.dian_ji_hui_diao}
                  >
                    <div className="hero-card-bg">
                      <CoverImage src={ka_pian.feng_mian} alt={ka_pian.biao_ti} proxyImage={dai_li_tu_pian} />
                    </div>
                    <span className="hero-card-badge tilt-layer-mid">
                      <Ka_pian_tu_biao size={12} /> {ka_pian.hui_zhang}
                    </span>
                    <div className="hero-card-content tilt-layer-top">
                      <div style={{ minWidth: 0 }}>
                        <h3>{ka_pian.biao_ti}</h3>
                        <p>{ka_pian.fu_biao_ti}</p>
                      </div>
                      <span className="hero-play-btn">
                        <Play size={15} fill="currentColor" />
                      </span>
                    </div>
                  </button>
                )
              })}
            </div>
          )}

          <div className="section-head" style={{ marginTop: 28 }}>
            <h2>推荐歌单</h2>
          </div>
          <div className="card-grid">
            {tui_jian_jie_guo.playlists.map((ge_dan_xiang) => (
              <button
                className={li_ti ? 'playlist-card tilt-3d' : 'playlist-card'}
                {...chuang_jian_qing_xie_shi_jian({ maxDeg: 5, disabled: !li_ti })}
                key={`${ge_dan_xiang.source}:${ge_dan_xiang.id}`}
                onClick={() => da_kai_ge_dan?.(ge_dan_xiang.id, ge_dan_xiang.source)}
                onMouseEnter={() => yu_qu_ge_dan_xiang_qing?.(ge_dan_xiang.id, ge_dan_xiang.source)}
              >
                <div className="cover-wrap">
                  <CoverImage src={ge_dan_xiang.cover} alt={ge_dan_xiang.name} proxyImage={dai_li_tu_pian} />
                  {ge_dan_xiang.playCount && (
                    <span className="cover-playcount">
                      <Headphones size={11} />
                      {ge_dan_xiang.playCount}
                    </span>
                  )}
                  <span className="icon-btn">
                    <Play size={15} fill="currentColor" />
                  </span>
                </div>
                <h3>{ge_dan_xiang.name}</h3>
                <p>
                  {ge_dan_xiang.author ||
                    (ge_dan_xiang.total ? `${ge_dan_xiang.total} 首歌曲` : ge_dan_xiang.playCount ? `播放 ${ge_dan_xiang.playCount}` : '精选歌单')}
                </p>
              </button>
            ))}
          </div>

          <div className="section-head" style={{ marginTop: 28 }}>
            <h2>猜你喜欢 / 每日推荐</h2>
            <div className="toolbar">
              <button className="btn" onClick={() => shua_xin_tui_jian(true)}>
                <RefreshCw size={14} /> 换一批
              </button>
              <button
                className="btn primary"
                disabled={!tui_jian_jie_guo.songs.length}
                onClick={() => tui_jian_jie_guo.songs.length && bo_fang_qu_mu(tui_jian_jie_guo.songs[0], tui_jian_jie_guo.songs)}
              >
                <Play size={14} fill="currentColor" /> 播放全部
              </button>
            </div>
          </div>
          <VirtualTrackList
            items={tui_jian_jie_guo.songs}
            itemKey={(qu_mu) => `${qu_mu.source}:${qu_mu.id}`}
            onVisibleRangeChange={ke_jian_qu_mu_bian_geng ? (qi_shi, jie_shu) => ke_jian_qu_mu_bian_geng(tui_jian_jie_guo.songs, qi_shi, jie_shu) : undefined}
            renderItem={(qu_mu) => {
              const shi_fou_dang_qian =
                zheng_zai_bo_fang_qu_mu?.id === qu_mu.id && zheng_zai_bo_fang_qu_mu?.source === qu_mu.source
              return (
                <TrackRow
                  key={`${qu_mu.source}:${qu_mu.id}`}
                  track={qu_mu}
                  active={shi_fou_dang_qian}
                  playing={shi_fou_bo_fang_zhong && shi_fou_dang_qian}
                  liked={pan_duan_shi_fou_xi_huan?.(qu_mu)}
                  onPlay={() => bo_fang_qu_mu(qu_mu, tui_jian_jie_guo.songs)}
                  onDoubleClick={() => bo_fang_qu_mu(qu_mu, tui_jian_jie_guo.songs)}
                  onPrefetch={yu_qu_qu_mu ? (you_xian_ji) => yu_qu_qu_mu(qu_mu, you_xian_ji) : undefined}
                  onFavorite={qie_huan_xi_huan ? () => qie_huan_xi_huan(qu_mu) : undefined}
                  onDownload={xia_zai_qu_mu ? () => xia_zai_qu_mu(qu_mu) : undefined}
                  onComments={da_kai_ping_lun ? () => da_kai_ping_lun(qu_mu) : undefined}
                  onArtistClick={dian_ji_ge_shou}
                  onMore={geng_duo_cao_zuo ? () => geng_duo_cao_zuo(qu_mu) : undefined}
                  reason={
                    tui_jian_jie_guo.reasonsByTrackId?.[`${qu_mu.source}:${qu_mu.id}`]?.[0] ??
                    tui_jian_jie_guo.reasonsByTrackId?.[qu_mu.id]?.[0]
                  }
                  onDislike={biao_ji_bu_xi_huan ? () => biao_ji_bu_xi_huan(qu_mu) : undefined}
                  proxyImage={dai_li_tu_pian}
                />
              )
            }}
          />
        </>
      )}
    </div>
  )
}

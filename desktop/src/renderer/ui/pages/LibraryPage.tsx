import { FolderOpen, HardDrive, Play, RotateCcw, Trash2, Upload } from 'lucide-react'
import type { DownloadRecord, Track } from '../../../shared/ipcTypes'
import StateView from '../components/StateView'
import TrackRow from '../components/TrackRow'
import VirtualTrackList from '../components/VirtualTrackList'

export type LibraryTab = 'recent' | 'local' | 'downloads'
export interface LibraryPageProps {
  tab: LibraryTab
  recentTracks: Track[]
  localTracks: Track[]
  downloads: DownloadRecord[]
  playing?: Track | null
  isPlaying?: boolean
  onTabChange: (tab: LibraryTab) => void
  onClearRecent?: () => void
  onImportLocal?: () => void
  onRemoveLocal?: (track: Track) => void
  onPlay: (track: Track) => void
  onRetryDownload?: (record: DownloadRecord) => void
  onCancelDownload?: (record: DownloadRecord) => void
  onRemoveDownload?: (record: DownloadRecord, deleteFile?: boolean) => void
  onOpenDownload?: (record: DownloadRecord) => void
  onShowDownload?: (record: DownloadRecord) => void
  onSelectDownloadDir?: () => void
  proxyImage?: (url: string) => Promise<string>
  isFavorite?: (track: Track) => boolean
  onPrefetch?: (track: Track, priority?: 'high' | 'normal') => void
  onVisibleTracksChange?: (tracks: Track[], start: number, end: number) => void
  onFavorite?: (track: Track) => void
  onDownload?: (track: Track) => void
  onComments?: (track: Track) => void
  onArtistClick?: (artist: string) => void
  onMore?: (track: Track) => void
}

const shi_fou_dang_qian_qu_mu = (bo_fang_qu_mu: Track | null | undefined, mu_biao_qu_mu: Track) =>
  bo_fang_qu_mu?.id === mu_biao_qu_mu.id && bo_fang_qu_mu?.source === mu_biao_qu_mu.source

const xia_zai_zhuang_tai_wen_an: Record<DownloadRecord['status'], string> = {
  downloading: '下载中',
  completed: '已完成',
  failed: '下载失败',
  canceled: '已取消',
}

export default function LibraryPage(shu_xing: LibraryPageProps) {
  const {
    tab: dang_qian_ye_qian,
    recentTracks: zui_jin_bo_fang_lie_biao,
    localTracks: ben_di_qu_mu_lie_biao,
    downloads: xia_zai_ji_lu_lie_biao,
    playing: zheng_zai_bo_fang_qu_mu,
    isPlaying: shi_fou_bo_fang_zhong = false,
    onTabChange: qie_huan_ye_qian,
    onClearRecent: qing_kong_zui_jin_bo_fang,
    onImportLocal: dao_ru_ben_di_yin_pin,
    onRemoveLocal: yi_chu_ben_di_qu_mu,
    onPlay: bo_fang_qu_mu,
    onCancelDownload: qu_xiao_xia_zai,
    onRemoveDownload: shan_chu_xia_zai_ji_lu,
    onOpenDownload: bo_fang_xia_zai_wen_jian,
    onShowDownload: da_kai_xia_zai_mu_lu,
    onSelectDownloadDir: xuan_ze_xia_zai_mu_lu,
    proxyImage: dai_li_tu_pian,
    isFavorite: pan_duan_shi_fou_xi_huan,
    onPrefetch: yu_qu_qu_mu,
    onVisibleTracksChange: ke_jian_qu_mu_bian_geng,
    onFavorite: qie_huan_xi_huan,
    onDownload: xia_zai_qu_mu,
    onComments: da_kai_ping_lun,
    onArtistClick: dian_ji_ge_shou,
    onMore: geng_duo_cao_zuo,
  } = shu_xing

  const xuan_ran_qu_mu_hang = (qu_mu: Track) => (
    <TrackRow
      key={`${qu_mu.source}:${qu_mu.id}`}
      track={qu_mu}
      active={shi_fou_dang_qian_qu_mu(zheng_zai_bo_fang_qu_mu, qu_mu)}
      playing={shi_fou_bo_fang_zhong && shi_fou_dang_qian_qu_mu(zheng_zai_bo_fang_qu_mu, qu_mu)}
      liked={pan_duan_shi_fou_xi_huan?.(qu_mu)}
      proxyImage={dai_li_tu_pian}
      onPlay={() => bo_fang_qu_mu(qu_mu)}
      onPrefetch={yu_qu_qu_mu ? (you_xian_ji) => yu_qu_qu_mu(qu_mu, you_xian_ji) : undefined}
      onFavorite={qie_huan_xi_huan ? () => qie_huan_xi_huan(qu_mu) : undefined}
      onDownload={dang_qian_ye_qian !== 'local' && qu_mu.source !== 'local' && xia_zai_qu_mu ? () => xia_zai_qu_mu(qu_mu) : undefined}
      onComments={da_kai_ping_lun ? () => da_kai_ping_lun(qu_mu) : undefined}
      onArtistClick={dian_ji_ge_shou}
      onMore={geng_duo_cao_zuo ? () => geng_duo_cao_zuo(qu_mu) : undefined}
      onRemove={dang_qian_ye_qian === 'local' && yi_chu_ben_di_qu_mu ? () => yi_chu_ben_di_qu_mu(qu_mu) : undefined}
    />
  )

  return (
    <div>
      <div className="section-head">
        <div>
          <h1>本地与下载</h1>
          <p>管理最近播放、本地音频和下载任务。</p>
        </div>
        <div className="segmented">
          {(['recent', 'local', 'downloads'] as const).map((ye_qian_xiang) => (
            <button
              type="button"
              className={dang_qian_ye_qian === ye_qian_xiang ? 'active' : ''}
              key={ye_qian_xiang}
              onClick={() => qie_huan_ye_qian(ye_qian_xiang)}
            >
              {ye_qian_xiang === 'recent' ? '最近播放' : ye_qian_xiang === 'local' ? '本地音乐' : '下载管理'}
            </button>
          ))}
        </div>
      </div>
      {dang_qian_ye_qian === 'recent' &&
        (zui_jin_bo_fang_lie_biao.length === 0 ? (
          <StateView />
        ) : (
          <>
            {qing_kong_zui_jin_bo_fang && (
              <div className="toolbar" style={{ justifyContent: 'flex-end', marginBottom: 10 }}>
                <button type="button" className="btn" onClick={qing_kong_zui_jin_bo_fang}>
                  <Trash2 size={14} /> 清空记录
                </button>
              </div>
            )}
            <VirtualTrackList
              items={zui_jin_bo_fang_lie_biao}
              itemKey={(qu_mu) => `${qu_mu.source}:${qu_mu.id}`}
              renderItem={xuan_ran_qu_mu_hang}
              onVisibleRangeChange={
                ke_jian_qu_mu_bian_geng
                  ? (qi_shi, jie_shu) => ke_jian_qu_mu_bian_geng(zui_jin_bo_fang_lie_biao, qi_shi, jie_shu)
                  : undefined
              }
            />
          </>
        ))}
      {dang_qian_ye_qian === 'local' && (
        <>
          <div className="toolbar" style={{ justifyContent: 'flex-end', marginBottom: 10 }}>
            <button type="button" className="btn primary" disabled={!dao_ru_ben_di_yin_pin} onClick={dao_ru_ben_di_yin_pin}>
              <Upload size={14} /> 导入本地音频
            </button>
          </div>
          {ben_di_qu_mu_lie_biao.length === 0 ? (
            <StateView title="还没有本地音乐" description="下载歌曲或导入音频文件后即可在此播放。" />
          ) : (
            <VirtualTrackList
              items={ben_di_qu_mu_lie_biao}
              itemKey={(qu_mu) => `${qu_mu.source}:${qu_mu.id}`}
              renderItem={xuan_ran_qu_mu_hang}
            />
          )}
        </>
      )}
      {dang_qian_ye_qian === 'downloads' && (
        <>
          <div className="toolbar" style={{ justifyContent: 'flex-end', marginBottom: 10 }}>
            <button type="button" className="btn" disabled={!xuan_ze_xia_zai_mu_lu} onClick={xuan_ze_xia_zai_mu_lu}>
              <FolderOpen size={14} /> 选择下载目录
            </button>
          </div>
          {xia_zai_ji_lu_lie_biao.length === 0 ? (
            <StateView title="没有下载任务" description="在歌曲操作菜单中选择下载后，任务会显示在这里。" />
          ) : (
            <div className="track-list">
              {xia_zai_ji_lu_lie_biao.map((xia_zai_ji_lu) => {
                const jin_du_bai_fen_bi =
                  xia_zai_ji_lu.status === 'completed'
                    ? 100
                    : Math.round(
                        Math.min(1, Math.max(0, Number.isFinite(xia_zai_ji_lu.progress) ? xia_zai_ji_lu.progress : 0)) * 100,
                      )
                const yi_wan_cheng = xia_zai_ji_lu.status === 'completed'
                return (
                  <div className="track-row download-row" key={xia_zai_ji_lu.id} data-status={xia_zai_ji_lu.status}>
                    <div className="track-cover">
                      <HardDrive size={16} />
                    </div>
                    <div className="track-main">
                      <strong>{xia_zai_ji_lu.track.name}</strong>
                      <span>
                        {xia_zai_ji_lu.track.singer} · {xia_zai_ji_lu.quality}
                      </span>
                      <div
                        className="download-progress"
                        role="progressbar"
                        aria-label={`${xia_zai_ji_lu.track.name} 下载进度`}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={jin_du_bai_fen_bi}
                      >
                        <i style={{ width: `${jin_du_bai_fen_bi}%` }} />
                      </div>
                      {xia_zai_ji_lu.status === 'failed' && (
                        <p className="download-error">失败原因：{xia_zai_ji_lu.error || '未返回具体原因，请重新下载。'}</p>
                      )}
                    </div>
                    <div className="download-status">
                      {xia_zai_zhuang_tai_wen_an[xia_zai_ji_lu.status]}
                      <small>{jin_du_bai_fen_bi}%</small>
                    </div>
                    <div className="track-actions">
                      <button
                        type="button"
                        className="icon-btn"
                        disabled={!yi_wan_cheng || !bo_fang_xia_zai_wen_jian}
                        onClick={() => bo_fang_xia_zai_wen_jian?.(xia_zai_ji_lu)}
                        title="播放"
                        aria-label={`播放 ${xia_zai_ji_lu.track.name}`}
                      >
                        <Play size={15} />
                      </button>
                      <button
                        type="button"
                        className="icon-btn"
                        disabled={!yi_wan_cheng || !da_kai_xia_zai_mu_lu}
                        onClick={() => da_kai_xia_zai_mu_lu?.(xia_zai_ji_lu)}
                        title="打开所在文件夹"
                        aria-label="打开所在文件夹"
                      >
                        <FolderOpen size={15} />
                      </button>
                      {(xia_zai_ji_lu.status === 'failed' || xia_zai_ji_lu.status === 'canceled') && (
                        <button type="button" className="icon-btn" disabled={!shu_xing.onRetryDownload} onClick={() => shu_xing.onRetryDownload?.(xia_zai_ji_lu)} title="重新下载" aria-label="重新下载">
                          <RotateCcw size={15} />
                        </button>
                      )}
                      {xia_zai_ji_lu.status === 'downloading' ? (
                        <button
                          type="button"
                          className="icon-btn"
                          disabled={!qu_xiao_xia_zai}
                          onClick={() => qu_xiao_xia_zai?.(xia_zai_ji_lu)}
                          title="取消下载"
                          aria-label="取消下载"
                        >
                          <Trash2 size={15} />
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="icon-btn"
                          disabled={!shan_chu_xia_zai_ji_lu}
                          onClick={() => shan_chu_xia_zai_ji_lu?.(xia_zai_ji_lu, true)}
                          title="删除下载"
                          aria-label="删除下载"
                        >
                          <Trash2 size={15} />
                        </button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </>
      )}
    </div>
  )
}

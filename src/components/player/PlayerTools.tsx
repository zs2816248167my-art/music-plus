import { useEffect, useRef, useState } from 'react'
import { DeviceEventEmitter, Linking, Modal, ScrollView, TouchableOpacity, View } from 'react-native'
import Text from '@/components/common/Text'
import { useTheme } from '@/store/theme/hook'
import playerState from '@/store/player/state'
import { getOfficialSongInfo, type OfficialSongInfo } from '@/core/music/officialInfo'
import { getMusicUrl } from '@/core/music'
import { getData, saveData } from '@/plugins/storage'
import { filterFileName } from '@/utils'
import { downloader, forgetDownloadJob, getDownloadJobs, saveDownloadJob, type DownloadStatus, type DownloadJob, type Folder } from '@/core/music/library'

const shi_jian = 'lx_showPlayerTool'
export const showPlayerTool = (lei_xing_2: 'info' | 'download') => { DeviceEventEmitter.emit(shi_jian, lei_xing_2) }
const wen_jian_jia_jian_ming = 'musicplus_download_folder'
const cuo_wu_xiao_xi = (cuo_wu_8: unknown) => cuo_wu_8 instanceof Error ? cuo_wu_8.message : String(cuo_wu_8)

export default () => {
  const zhu_ti = useTheme()
  const [shi_tu, ji_he_shi_tu] = useState<'info' | 'download' | null>(null)
  const [qu_mu, ji_he_qu_mu] = useState<LX.Music.MusicInfo | null>(null)
  const [xiang_qing, ji_he_xiang_qing] = useState<OfficialSongInfo | null>(null)
  const [cuo_wu_7, ji_he_cuo_wu] = useState('')
  const [jia_zai_zhong, ji_he_jia_zai_zhong] = useState(false)
  const [wen_jian_jia, ji_he_wen_jian_jia] = useState<Folder | null>(null)
  const [zuo_ye_2, ji_he_zuo_ye] = useState<DownloadJob | null>(null)
  const [zhuang_tai, ji_he_zhuang_tai] = useState<DownloadStatus | null>(null)
  const ban_ben = useRef(0)
  const xin_xi = async(ge_qu_2: LX.Music.MusicInfo) => {
    const qing_qiu_2 = ++ban_ben.current
    ji_he_xiang_qing(null); ji_he_cuo_wu(''); ji_he_jia_zai_zhong(true)
    try { const shu_ju = await getOfficialSongInfo(ge_qu_2); if (ban_ben.current == qing_qiu_2) ji_he_xiang_qing(shu_ju) } catch (cuo_wu_6: unknown) { if (ban_ben.current == qing_qiu_2) ji_he_cuo_wu(cuo_wu_xiao_xi(cuo_wu_6) || '歌曲资料加载失败') } finally { if (ban_ben.current == qing_qiu_2) ji_he_jia_zai_zhong(false) }
  }
  useEffect(() => {
    const jian_ting_qi = DeviceEventEmitter.addListener(shi_jian, (lei_xing: 'info' | 'download') => {
      const bian_liang_original = playerState.playMusicInfo.musicInfo
      if (!bian_liang_original) return
      const ge_qu = 'progress' in bian_liang_original ? bian_liang_original.metadata.musicInfo : bian_liang_original
      ji_he_qu_mu(ge_qu); ji_he_shi_tu(lei_xing); ji_he_cuo_wu(''); ji_he_zhuang_tai(null); ji_he_jia_zai_zhong(false)
      if (lei_xing == 'info') void xin_xi(ge_qu)
      else {
        const qing_qiu = ++ban_ben.current
        ji_he_zuo_ye(null)
        void Promise.all([getDownloadJobs(), getData<Folder>(wen_jian_jia_jian_ming)]).then(([yi_bao_cun, xuan_zhong_2]) => {
          if (qing_qiu != ban_ben.current) return
          ji_he_zuo_ye(yi_bao_cun.find(zuo_ye => zuo_ye.musicId == ge_qu.id) ?? null)
          ji_he_wen_jian_jia(xuan_zhong_2 ?? null)
        })
      }
    })
    return () => { jian_ting_qi.remove() }
  }, [])
  useEffect(() => {
    if (shi_tu != 'download' || !zuo_ye_2) return
    let ji_huo = true
    const bian_liang_poll = () => {
      void downloader.query(zuo_ye_2.id).then(shu_zhi_3 => { if (ji_huo) ji_he_zhuang_tai(shu_zhi_3) }).catch((cuo_wu_5: unknown) => { if (ji_huo) ji_he_cuo_wu(cuo_wu_xiao_xi(cuo_wu_5)) })
    }
    bian_liang_poll()
    const ding_shi_qi = setInterval(bian_liang_poll, 1000)
    return () => { ji_huo = false; clearInterval(ding_shi_qi) }
  }, [shi_tu, zuo_ye_2])
  const xia_zai = async() => {
    if (!qu_mu || !wen_jian_jia || jia_zai_zhong) return
    ji_he_jia_zai_zhong(true); ji_he_cuo_wu(''); ji_he_zhuang_tai(null)
    try {
      const di_zhi = await getMusicUrl({ musicInfo: qu_mu, quality: '128k', allowToggleSource: false })
      if (!/^https?:\/\//i.test(di_zhi) || /\.m3u8(?:\?|$)/i.test(di_zhi)) throw new Error('当前音源未提供可下载的音频文件')
      const bian_liang_extension = di_zhi.match(/\.(mp3|m4a|flac|wav|ogg|aac)(?:\?|$)/i)?.[1]?.toLowerCase() ?? 'mp3'
      const bian_liang_filename = `${filterFileName(`${qu_mu.name} - ${qu_mu.singer}`).slice(0, 100)}-${Date.now()}.${bian_liang_extension}`
      const biao_shi = await downloader.start(di_zhi, bian_liang_filename, qu_mu.name, wen_jian_jia.uri)
      const ren_wu = { id: biao_shi, musicId: qu_mu.id, filename: bian_liang_filename, title: qu_mu.name, folderName: wen_jian_jia.name, music: qu_mu }
      await saveDownloadJob(ren_wu)
      ji_he_zuo_ye(ren_wu)
    } catch (cuo_wu_4: unknown) { ji_he_cuo_wu(cuo_wu_xiao_xi(cuo_wu_4) || '下载失败') } finally { ji_he_jia_zai_zhong(false) }
  }
  const xuan_ze_wen_jian_jia = async() => {
    try {
      const xuan_zhong = await downloader.chooseFolder()
      if (!xuan_zhong) return
      await saveData(wen_jian_jia_jian_ming, xuan_zhong)
      ji_he_wen_jian_jia(xuan_zhong)
    } catch (cuo_wu_3: unknown) { ji_he_cuo_wu(cuo_wu_xiao_xi(cuo_wu_3)) }
  }
  const guan_bi = () => { ban_ben.current++; ji_he_shi_tu(null) }
  const an_niu = (biao_qian_2: string, dong_zuo: () => void, yi_jin_yong = false) => <TouchableOpacity disabled={yi_jin_yong} onPress={dong_zuo}
    style={{ minHeight: 48, paddingHorizontal: 16, justifyContent: 'center', opacity: yi_jin_yong ? 0.4 : 1 }}><Text size={14}>{biao_qian_2}</Text></TouchableOpacity>
  const bai_fen_bi = zhuang_tai && zhuang_tai.total > 0 ? Math.floor(zhuang_tai.bytes * 100 / zhuang_tai.total) : null
  return <Modal visible={shi_tu !== null} transparent animationType="slide" onRequestClose={guan_bi}>
    <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: '#0008' }}>
      <TouchableOpacity accessibilityLabel="关闭歌曲面板" style={{ flex: 1 }} onPress={guan_bi} />
      <View style={{ maxHeight: '74%', backgroundColor: zhu_ti['c-content-background'], borderTopLeftRadius: 18, borderTopRightRadius: 18, paddingHorizontal: 20, paddingBottom: 28 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 64 }}><Text size={18} style={{ flex: 1 }}>{shi_tu == 'info' ? '歌曲信息' : '下载歌曲'}</Text>{an_niu('关闭', guan_bi)}</View>
        <ScrollView>
          <Text size={17} style={{ marginBottom: 18 }}>{qu_mu?.name}</Text>
          {shi_tu == 'info' ? <>
            {jia_zai_zhong ? <Text color={zhu_ti['c-font-label']}>正在获取官方歌曲资料…</Text> : null}
            {xiang_qing ? <>
              {Object.entries({ 歌曲: xiang_qing.name, 歌手: xiang_qing.artist, 专辑: xiang_qing.album, 时长: xiang_qing.duration, 发行时间: xiang_qing.published, 发行公司: xiang_qing.company, 语种: xiang_qing.language, 资料来源: xiang_qing.source }).filter(([, shu_zhi_2]) => shu_zhi_2).map(([biao_qian, shu_zhi]) =>
                <View key={biao_qian} style={{ paddingVertical: 10 }}><Text size={12} color={zhu_ti['c-font-label']}>{biao_qian}</Text><Text size={15} style={{ marginTop: 5 }}>{shu_zhi}</Text></View>)}
              {an_niu('打开官方歌曲页', () => { void Linking.openURL(xiang_qing.url).catch(() => { ji_he_cuo_wu('无法打开浏览器') }) })}
            </> : null}
            {cuo_wu_7 && qu_mu ? an_niu('重新获取', () => { void xin_xi(qu_mu) }) : null}
          </> : <>
            <Text size={13} color={zhu_ti['c-font-label']} style={{ marginBottom: 14 }}>保存到：{zuo_ye_2?.folderName ?? wen_jian_jia?.name ?? '尚未选择文件夹'}</Text>
            {an_niu('选择保存文件夹', () => { void xuan_ze_wen_jian_jia() })}
            {qu_mu?.source == 'local' ? <Text>本地歌曲已保存在设备中，无需重复下载。</Text> : <>
              {jia_zai_zhong ? <Text>正在获取下载地址…</Text> : null}
              {zuo_ye_2 ? <>
                <Text size={13} selectable>{zuo_ye_2.filename}</Text>
                <Text style={{ marginVertical: 16 }}>{zhuang_tai?.status == 8 ? '下载完成' : zhuang_tai?.status == 16 ? `下载失败（${zhuang_tai.reason}）` : zhuang_tai?.status == 4 ? '等待网络或系统恢复' : `下载中${bai_fen_bi !== null ? ` · ${bai_fen_bi}%` : '…'}`}</Text>
                {zhuang_tai?.bytes ? <Text size={12} color={zhu_ti['c-font-label']}>{(zhuang_tai.bytes / 1024 / 1024).toFixed(2)} MB{zhuang_tai.total > 0 ? ` / ${(zhuang_tai.total / 1024 / 1024).toFixed(2)} MB` : ''}</Text> : null}
                {zhuang_tai?.status == 8 ? an_niu('打开文件', () => { void downloader.open(zuo_ye_2.id).catch((cuo_wu_2: unknown) => { ji_he_cuo_wu(cuo_wu_xiao_xi(cuo_wu_2)) }) })
                  : zhuang_tai?.status != 16 ? an_niu('取消下载', () => { void downloader.cancel(zuo_ye_2.id).then(async() => { ji_he_zuo_ye(null); ji_he_zhuang_tai(null); await forgetDownloadJob(zuo_ye_2.id) }).catch((cuo_wu: unknown) => { ji_he_cuo_wu(cuo_wu_xiao_xi(cuo_wu)) }) }) : an_niu('重试下载', () => { void xia_zai() })}
              </> : an_niu('开始下载', () => { void xia_zai() }, jia_zai_zhong || !wen_jian_jia)}
            </>}
          </>}
          {cuo_wu_7 ? <Text color={zhu_ti['c-font-label']} style={{ paddingVertical: 14 }}>{cuo_wu_7}</Text> : null}
        </ScrollView>
      </View>
    </View>
  </Modal>
}

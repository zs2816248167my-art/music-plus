import { useEffect, useState } from 'react'
import { DeviceEventEmitter, FlatList, Modal, TouchableOpacity, View } from 'react-native'
import Text from '@/components/common/Text'
import { Icon } from '@/components/common/Icon'
import { useTheme } from '@/store/theme/hook'
import { useSettingValue } from '@/store/setting/hook'
import { usePlayInfo, usePlayMusicInfo } from '@/store/player/hook'
import playerState from '@/store/player/state'
import { getListMusics } from '@/core/list'
import { playQueuedItem, togglePlay } from '@/core/player/player'
import { removeTempPlayList } from '@/core/player/tempPlayList'

const shi_jian = 'lx_showPlaybackQueue'
export const showPlaybackQueue = () => { DeviceEventEmitter.emit(shi_jian) }
interface QueueRow { key: string, music: LX.Music.MusicInfo, index: number, kind: 'current' | 'later' | 'list', listId: string | null }
const yin_yue = (shu_zhi: LX.Player.PlayMusic) => 'progress' in shu_zhi ? shu_zhi.metadata.musicInfo : shu_zhi

// One host in Home, shared by the mini player and the native detail screen.
export default () => {
  const zhu_ti = useTheme()
  const dang_qian = usePlayMusicInfo()
  const xin_xi = usePlayInfo()
  const mo_shi = useSettingValue('player.togglePlayMethod')
  const [ke_jian, ji_he_ke_jian] = useState(false)
  const [hang_zu, ji_he_hang_zu] = useState<QueueRow[]>([])
  useEffect(() => { const jian_ting_qi = DeviceEventEmitter.addListener(shi_jian, () => { ji_he_ke_jian(true) }); return () => { jian_ting_qi.remove() } }, [])
  useEffect(() => {
    if (!ke_jian) return
    let ji_huo = true
    let qing_qiu = 0
    const geng_xin = () => {
      const biao_shi = ++qing_qiu
      const lie_biao_shi = playerState.playInfo.playerListId
      void (lie_biao_shi ? getListMusics(lie_biao_shi) : Promise.resolve([])).then(lie_biao => {
        if (!ji_huo || qing_qiu != biao_shi) return
        const zhuang_tai = playerState.playMusicInfo
        const jie_guo: QueueRow[] = zhuang_tai.musicInfo ? [{ key: 'current', music: yin_yue(zhuang_tai.musicInfo), index: -1, kind: 'current', listId: zhuang_tai.listId }] : []
        playerState.tempPlayList.forEach((tiao_mu_8, suo_yin_2) => jie_guo.push({ key: `later_${suo_yin_2}`, music: yin_yue(tiao_mu_8.musicInfo), index: suo_yin_2, kind: 'later', listId: tiao_mu_8.listId }))
        const suo_yin = zhuang_tai.isTempPlay ? playerState.playInfo.playerPlayIndex : lie_biao.findIndex(tiao_mu_7 => tiao_mu_7.id == zhuang_tai.musicInfo?.id)
        const bian_liang_following = lie_biao.map((tiao_mu_6, wei_zhi) => ({ key: `list_${wei_zhi}`, music: tiao_mu_6, index: wei_zhi, kind: 'list' as const, listId: lie_biao_shi }))
        if (mo_shi == 'random') {
          const yi_bo_fang = new Set(playerState.playedList.filter(tiao_mu_5 => tiao_mu_5.listId == lie_biao_shi).map(tiao_mu_4 => tiao_mu_4.musicInfo.id))
          jie_guo.push(...bian_liang_following.filter(tiao_mu_3 => tiao_mu_3.music.id != zhuang_tai.musicInfo?.id && !yi_bo_fang.has(tiao_mu_3.music.id)))
        } else if (mo_shi == 'list' || mo_shi == 'listLoop') {
          jie_guo.push(...bian_liang_following.slice(suo_yin + 1))
          if (mo_shi == 'listLoop' && suo_yin > 0) jie_guo.push(...bian_liang_following.slice(0, suo_yin))
        }
        ji_he_hang_zu(jie_guo)
      }).catch(() => { if (ji_huo) ji_he_hang_zu([]) })
    }
    geng_xin()
    global.state_event.on('playTempPlayListChanged', geng_xin)
    global.app_event.on('myListMusicUpdate', geng_xin)
    return () => { ji_huo = false; global.state_event.off('playTempPlayListChanged', geng_xin); global.app_event.off('myListMusicUpdate', geng_xin) }
  }, [ke_jian, dang_qian, xin_xi, mo_shi])
  return <Modal visible={ke_jian} transparent animationType="slide" onRequestClose={() => { ji_he_ke_jian(false) }}>
    <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: '#0008' }}>
      <TouchableOpacity accessibilityLabel="关闭播放队列" style={{ flex: 1 }} onPress={() => { ji_he_ke_jian(false) }} />
      <View style={{ maxHeight: '68%', paddingBottom: 24, backgroundColor: zhu_ti['c-content-background'], borderTopLeftRadius: 18, borderTopRightRadius: 18 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, minHeight: 60 }}>
          <View style={{ flex: 1 }}><Text size={17}>播放队列 · {hang_zu.length}</Text>
            {mo_shi == 'random' ? <Text size={11} color={zhu_ti['c-font-label']}>稍后播放优先，其余歌曲随机播放</Text> : null}</View>
          <TouchableOpacity accessibilityRole="button" style={{ minHeight: 48, justifyContent: 'center' }} onPress={() => { ji_he_ke_jian(false) }}><Text size={14}>关闭</Text></TouchableOpacity>
        </View>
        <FlatList data={hang_zu} keyExtractor={tiao_mu_2 => tiao_mu_2.key} ListEmptyComponent={<Text color={zhu_ti['c-font-label']} style={{ padding: 24 }}>暂无排队歌曲</Text>}
          renderItem={({ item: tiao_mu }) => <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 66 }}>
            <TouchableOpacity style={{ minHeight: 62, paddingLeft: 22, paddingRight: 12, justifyContent: 'center', flex: 1 }}
              onPress={() => { if (tiao_mu.kind == 'current') togglePlay(); else void playQueuedItem(tiao_mu.listId, tiao_mu.index, tiao_mu.kind == 'later'); ji_he_ke_jian(false) }}>
              <Text size={15} numberOfLines={1}>{tiao_mu.kind == 'current' ? '正在播放 · ' : tiao_mu.kind == 'later' ? '稍后播放 · ' : ''}{tiao_mu.music.name}</Text>
              <Text size={12} color={zhu_ti['c-font-label']} numberOfLines={1} style={{ marginTop: 4 }}>{tiao_mu.music.singer || '未知歌手'}</Text>
            </TouchableOpacity>
            {tiao_mu.kind == 'later' ? <TouchableOpacity accessibilityLabel={`移出队列 ${tiao_mu.music.name}`} style={{ width: 48, height: 48, justifyContent: 'center', alignItems: 'center' }} onPress={() => { removeTempPlayList(tiao_mu.index) }}><Icon name="close" size={14} /></TouchableOpacity> : null}
          </View>} />
      </View>
    </View>
  </Modal>
}

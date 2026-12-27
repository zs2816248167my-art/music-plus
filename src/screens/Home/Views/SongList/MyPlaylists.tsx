import { useEffect, useMemo, useRef, useState } from 'react'
import { Alert, DeviceEventEmitter, FlatList, TouchableOpacity, View } from 'react-native'
import Text from '@/components/common/Text'
import Image from '@/components/common/Image'
import { Icon } from '@/components/common/Icon'
import { LIST_IDS } from '@/config/constant'
import { useMyList } from '@/store/list/hook'
import { getListMusics, setActiveList } from '@/core/list'
import { setNavActiveId } from '@/core/common'
import { useTheme } from '@/store/theme/hook'
import { createStyle } from '@/utils/tools'
import ListImportExport, { type ListImportExportType } from '../Mylist/MyList/ListImportExport'
import ListNameEdit, { type ListNameEditType } from '../Mylist/MyList/ListNameEdit'
import ListMenu, { type ListMenuType } from '../Mylist/MyList/ListMenu'
import ListMusicSort, { type ListMusicSortType } from '../Mylist/MyList/ListMusicSort'
import DuplicateMusic, { type DuplicateMusicType } from '../Mylist/MyList/DuplicateMusic'
import { handleRemove, handleSync } from '../Mylist/MyList/listAction'
import ImportPlaylist from './ImportPlaylist'
import { downloader, getPlaylistCovers, LIBRARY_EVENT, OPEN_LIBRARY, setPlaylistCover } from '@/core/music/library'
import { animateLayoutChange } from '@/components/common/InlineOptions'

export default ({ filter: shai_xuan = 'all', onOpen: xiang_ying_da_kai, header: tou_bu }: { filter?: 'all' | 'created' | 'collected', onOpen?: (id: string) => void, header?: React.ReactElement }) => {
  const quan_bu = useMyList()
  const lie_biao_zu = useMemo(() => quan_bu.filter(tiao_mu_11 => tiao_mu_11.id != LIST_IDS.DEFAULT && (shai_xuan != 'collected' || ('source' in tiao_mu_11 && tiao_mu_11.source))), [quan_bu, shai_xuan])
  const zhu_ti = useTheme()
  const wen_jian_zu = useRef<ListImportExportType>(null)
  const ming_cheng_zu = useRef<ListNameEditType>(null)
  const cai_dan = useRef<ListMenuType>(null)
  const pai_xu = useRef<ListMusicSortType>(null)
  const bian_liang_duplicate = useRef<DuplicateMusicType>(null)
  const [xiang_qing, ji_he_xiang_qing] = useState<Record<string, { count: number, pic?: string }>>({})
  const [feng_mian_zu, ji_he_feng_mian_zu] = useState<Record<string, string>>({})
  const [dao_ru_zhong, ji_he_dao_ru_zhong] = useState(false)
  const [bian_ji_zhong_feng_mian, ji_he_bian_ji_zhong_feng_mian] = useState<string | null>(null)
  useEffect(() => {
    let ji_huo = true
    const geng_xin = () => {
      void Promise.all(lie_biao_zu.map(async tiao_mu_10 => {
        const ge_qu_lie_biao = await getListMusics(tiao_mu_10.id)
        return [tiao_mu_10.id, { count: ge_qu_lie_biao.length, pic: ge_qu_lie_biao[0]?.meta.picUrl ?? undefined }] as const
      })).then(tiao_mu_zu => { if (ji_huo) ji_he_xiang_qing(Object.fromEntries(tiao_mu_zu)) }).catch(() => {})
      void getPlaylistCovers().then(shu_ju => { if (ji_huo) ji_he_feng_mian_zu(shu_ju) }).catch(() => {})
    }
    geng_xin()
    global.app_event.on('myListMusicUpdate', geng_xin)
    const jian_ting_qi = DeviceEventEmitter.addListener(LIBRARY_EVENT, geng_xin)
    return () => { ji_huo = false; jian_ting_qi.remove(); global.app_event.off('myListMusicUpdate', geng_xin) }
  }, [lie_biao_zu])
  const bian_geng_feng_mian = (tiao_mu_9: LX.List.MyListInfo) => {
    animateLayoutChange(); ji_he_bian_ji_zhong_feng_mian(tiao_mu_9.id)
  }
  const dong_zuo_zu = <View style={yang_shi.actions}>
    <Text size={12} color={zhu_ti['c-font-label']} style={{ flex: 1 }}>{shai_xuan == 'collected' ? '收藏与导入的歌单' : '我的歌单'}</Text>
    <TouchableOpacity accessibilityRole="button" onPress={() => { ji_he_dao_ru_zhong(true) }} style={yang_shi.action}><Text size={13}>导入歌单</Text></TouchableOpacity>
    <TouchableOpacity accessibilityRole="button" onPress={() => ming_cheng_zu.current?.showCreate(quan_bu.length - 2)} style={yang_shi.action}><Text size={13}>新建</Text></TouchableOpacity>
  </View>
  return <View style={{ flex: 1 }}>
    <FlatList data={lie_biao_zu} keyExtractor={tiao_mu_8 => tiao_mu_8.id} ListHeaderComponent={<>{tou_bu}{dong_zuo_zu}</>} ListEmptyComponent={<Text size={13} color={zhu_ti['c-font-label']} style={{ padding: 24 }}>还没有歌单，可以新建或导入歌单链接</Text>} contentContainerStyle={{ paddingBottom: 20 }} renderItem={({ item: tiao_mu_7 }) => (
      <View><View style={yang_shi.row}>
        <TouchableOpacity style={yang_shi.list} accessibilityRole="button" accessibilityLabel={`打开歌单 ${tiao_mu_7.name}`}
          onPress={() => { setActiveList(tiao_mu_7.id); if (xiang_ying_da_kai) xiang_ying_da_kai(tiao_mu_7.id); else { setNavActiveId('nav_love'); DeviceEventEmitter.emit(OPEN_LIBRARY, tiao_mu_7.id) } }}>
          <Image url={feng_mian_zu[tiao_mu_7.id] ?? xiang_qing[tiao_mu_7.id]?.pic} style={yang_shi.cover} />
          <View style={{ flex: 1, paddingLeft: 12 }}>
            <Text size={16} numberOfLines={1}>{tiao_mu_7.name}</Text>
            <Text size={12} numberOfLines={1} color={zhu_ti['c-font-label']} style={{ marginTop: 6 }}>{xiang_qing[tiao_mu_7.id] ? `${xiang_qing[tiao_mu_7.id].count} 首` : '读取中…'}</Text>
          </View>
        </TouchableOpacity>
        <TouchableOpacity style={yang_shi.more} accessibilityRole="button" accessibilityLabel={`管理歌单 ${tiao_mu_7.name}`}
          onPress={shi_jian => cai_dan.current?.show({ listInfo: tiao_mu_7, index: quan_bu.findIndex(lie_biao => lie_biao.id == tiao_mu_7.id) }, { x: shi_jian.nativeEvent.pageX, y: shi_jian.nativeEvent.pageY, w: 0, h: 0 })}>
          <Icon name="dots-vertical" size={17} />
        </TouchableOpacity>
      </View>
      {bian_ji_zhong_feng_mian == tiao_mu_7.id ? <View style={{ flexDirection: 'row', paddingHorizontal: 18, backgroundColor: zhu_ti['c-primary-input-background'] }}>
        <TouchableOpacity style={yang_shi.action} onPress={() => { void downloader.chooseCover().then(async zi_yuan_zhi => { if (zi_yuan_zhi) { await setPlaylistCover(tiao_mu_7.id, zi_yuan_zhi); ji_he_bian_ji_zhong_feng_mian(null) } }).catch(() => { Alert.alert('无法更换封面', '请重新选择一张可读取的图片') }) }}><Text size={13}>选择图片</Text></TouchableOpacity>
        <TouchableOpacity style={yang_shi.action} onPress={() => { void setPlaylistCover(tiao_mu_7.id).then(() => { ji_he_bian_ji_zhong_feng_mian(null) }).catch(() => {}) }}><Text size={13}>恢复默认封面</Text></TouchableOpacity>
        <TouchableOpacity style={yang_shi.action} onPress={() => { animateLayoutChange(); ji_he_bian_ji_zhong_feng_mian(null) }}><Text size={13}>完成</Text></TouchableOpacity>
      </View> : null}</View>
    )} />
    <ListImportExport ref={wen_jian_zu} /><ListNameEdit ref={ming_cheng_zu} /><ListMusicSort ref={pai_xu} /><DuplicateMusic ref={bian_liang_duplicate} />
    <ImportPlaylist visible={dao_ru_zhong} onClose={() => { ji_he_dao_ru_zhong(false) }} />
    <ListMenu ref={cai_dan} onNew={wei_zhi_4 => ming_cheng_zu.current?.showCreate(wei_zhi_4)} onRename={tiao_mu_6 => ming_cheng_zu.current?.show(tiao_mu_6)}
      onCover={bian_geng_feng_mian}
      onSort={tiao_mu_5 => pai_xu.current?.show(tiao_mu_5)} onDuplicateMusic={tiao_mu_4 => bian_liang_duplicate.current?.show(tiao_mu_4)}
      onImport={(tiao_mu_3, wei_zhi_3) => wen_jian_zu.current?.import(tiao_mu_3, wei_zhi_3)} onExport={(tiao_mu_2, wei_zhi_2) => wen_jian_zu.current?.export(tiao_mu_2, wei_zhi_2)}
      onRemove={handleRemove} onSync={handleSync} onSelectLocalFile={(tiao_mu, wei_zhi) => wen_jian_zu.current?.selectFile(tiao_mu, wei_zhi)} />
  </View>
}
const yang_shi = createStyle({
  actions: { paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', minHeight: 54 },
  action: { minHeight: 48, paddingHorizontal: 10, justifyContent: 'center' },
  row: { flexDirection: 'row', minHeight: 82, paddingLeft: 18, paddingVertical: 8 },
  list: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  cover: { width: 60, height: 60, borderRadius: 4 },
  more: { width: 48, minHeight: 60, justifyContent: 'center', alignItems: 'center' },
})

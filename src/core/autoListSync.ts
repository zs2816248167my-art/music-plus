import { AppState } from 'react-native'
import listState from '@/store/list/state'
import { getListUpdateInfo, setListAutoUpdate } from '@/utils/data'
import syncSourceList from './syncSourceList'
import { confirmDialog, toast } from '@/utils/tools'

const tong_bu_jian_ge_hao_miao = 6 * 60 * 60 * 1000
const zhong_shi_jian_ge_hao_miao = 15 * 60 * 1000
const yun_xing_zhuang_tai = { yi_qi_dong: false, yun_xing_zhong: false, chang_shi_shi_jian_biao: new Map<string, number>() }

export const checkAutoListSync = async() => {
  if (yun_xing_zhuang_tai.yun_xing_zhong || AppState.currentState != 'active') return
  yun_xing_zhuang_tai.yun_xing_zhong = true
  try {
    const geng_xin_xin_xi_biao = await getListUpdateInfo()
    for (const ge_dan_xiang of [...listState.userList]) {
      if (AppState.currentState != 'active') break
      const ge_dan_zhuang_tai = geng_xin_xin_xi_biao[ge_dan_xiang.id]
      if (!ge_dan_xiang.source || !ge_dan_xiang.sourceListId || !ge_dan_zhuang_tai?.isAutoUpdate) continue
      const dang_qian_shi_jian = Date.now()
      if (
        dang_qian_shi_jian - ge_dan_zhuang_tai.updateTime < tong_bu_jian_ge_hao_miao ||
        dang_qian_shi_jian - (yun_xing_zhuang_tai.chang_shi_shi_jian_biao.get(ge_dan_xiang.id) ?? 0) < zhong_shi_jian_ge_hao_miao
      ) continue
      yun_xing_zhuang_tai.chang_shi_shi_jian_biao.set(ge_dan_xiang.id, dang_qian_shi_jian)
      try {
        await syncSourceList({ ...ge_dan_xiang }, { automatic: true, shouldApply: () => !!geng_xin_xin_xi_biao[ge_dan_xiang.id]?.isAutoUpdate })
      } catch (cuo_wu) { console.warn('Playlist auto sync failed', ge_dan_xiang.id, cuo_wu) }
    }
  } catch (cuo_wu) { console.warn('Playlist auto sync settings unavailable', cuo_wu) } finally { yun_xing_zhuang_tai.yun_xing_zhong = false }
}

export const startAutoListSync = () => {
  if (yun_xing_zhuang_tai.yi_qi_dong) return
  yun_xing_zhuang_tai.yi_qi_dong = true
  void checkAutoListSync()
  AppState.addEventListener('change', ying_yong_zhuang_tai => { if (ying_yong_zhuang_tai == 'active') void checkAutoListSync() })
  setInterval(() => { void checkAutoListSync() }, zhong_shi_jian_ge_hao_miao)
}

export const toggleAutoListSync = async(ge_dan_xiang: LX.List.UserListInfo) => {
  const geng_xin_xin_xi_biao = await getListUpdateInfo()
  const shi_fou_qi_yong = !geng_xin_xin_xi_biao[ge_dan_xiang.id]?.isAutoUpdate
  if (shi_fou_qi_yong && !await confirmDialog({
    title: '开启歌单自动同步',
    message: '应用在前台时每 6 小时从原平台刷新此歌单，会替换该歌单在本机的歌曲列表。自动同步收到空结果时保留本地歌曲，可通过手动同步确认更新。',
  })) return
  await setListAutoUpdate(ge_dan_xiang.id, shi_fou_qi_yong)
  yun_xing_zhuang_tai.chang_shi_shi_jian_biao.delete(ge_dan_xiang.id)
  toast(shi_fou_qi_yong ? '已开启此歌单的自动同步' : '已关闭此歌单的自动同步')
  if (shi_fou_qi_yong) void checkAutoListSync()
}

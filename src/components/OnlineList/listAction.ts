import { LIST_IDS } from '@/config/constant'
import { playList, playNext } from '@/core/player/player'
import { addTempPlayList } from '@/core/player/tempPlayList'
import settingState from '@/store/setting/state'
import { getListMusicSync, listMusicAdd } from '@/utils/listManage'
import { checkUpdateList } from '@/event/listEvent'
import { confirmDialog, openUrl, shareMusic, toast } from '@/utils/tools'
import { addDislikeInfo, hasDislike } from '@/core/dislikeList'
import playerState from '@/store/player/state'
import musicSdk from '@/utils/musicSdk'
import { toOldMusicInfo } from '@/utils'
import { clearMusicUrlByMusic } from '@/utils/data'

let mo_ren_lie_biao_luo_pan_dui_lie = Promise.resolve()

export const handlePlay = (yin_yue_xin_xi_5: LX.Music.MusicInfoOnline) => {
  const dang_qian_lie_biao = getListMusicSync(LIST_IDS.DEFAULT)
  const yi_cun_suo_yin = dang_qian_lie_biao.findIndex(qu_mu => qu_mu.id == yin_yue_xin_xi_5.id)
  if (yi_cun_suo_yin >= 0) {
    // 曲目已在默认列表时零写盘直接起播
    void playList(LIST_IDS.DEFAULT, yi_cun_suo_yin)
    return
  }
  const tian_jia_wei_zhi = settingState.setting['list.addMusicLocationType']
  void listMusicAdd(LIST_IDS.DEFAULT, [yin_yue_xin_xi_5], tian_jia_wei_zhi).then((yi_bian_geng_biao_shi_zu) => {
    const suo_yin = getListMusicSync(LIST_IDS.DEFAULT).findIndex(qu_mu => qu_mu.id == yin_yue_xin_xi_5.id)
    if (suo_yin >= 0) void playList(LIST_IDS.DEFAULT, suo_yin)
    // 将整张默认歌单的磁盘落盘与同步广播移到起播之后串行异步完成，绝不二次 listMusicAdd 避免“删歌复活”
    if (yi_bian_geng_biao_shi_zu.length) {
      mo_ren_lie_biao_luo_pan_dui_lie = mo_ren_lie_biao_luo_pan_dui_lie
        .catch(() => {})
        .then(async() => {
          if (typeof global.list_event?.persist_music_add_after_play == 'function') {
            await global.list_event.persist_music_add_after_play(
              yi_bian_geng_biao_shi_zu,
              LIST_IDS.DEFAULT,
              [yin_yue_xin_xi_5],
              tian_jia_wei_zhi,
              false,
            )
          } else {
            await checkUpdateList(yi_bian_geng_biao_shi_zu)
          }
        })
        .catch(() => {})
    }
  })
}
export const handlePlayLater = (yin_yue_xin_xi_4: LX.Music.MusicInfoOnline, xuan_zhong_lie_biao: LX.Music.MusicInfoOnline[], xiang_ying_qu_xiao_xuan_ze: () => void) => {
  if (xuan_zhong_lie_biao.length) {
    addTempPlayList(xuan_zhong_lie_biao.map(wen_ben => ({ listId: '', musicInfo: wen_ben })))
    xiang_ying_qu_xiao_xuan_ze()
  } else {
    addTempPlayList([{ listId: '', musicInfo: yin_yue_xin_xi_4 }])
  }
}


export const handleShare = (yin_yue_xin_xi_3: LX.Music.MusicInfoOnline) => {
  shareMusic(settingState.setting['common.shareType'], settingState.setting['download.fileName'], yin_yue_xin_xi_3)
}

export const handleShowMusicSourceDetail = async(bian_liang_minfo: LX.Music.MusicInfoOnline) => {
  const di_zhi = musicSdk[bian_liang_minfo.source as LX.OnlineSource]?.getMusicDetailPageUrl(toOldMusicInfo(bian_liang_minfo))
  if (!di_zhi) return
  void openUrl(di_zhi)
}

export const clearMusicUrl = async(yin_yue_xin_xi_2: LX.Music.MusicInfoOnline) => {
  try {
    await clearMusicUrlByMusic(yin_yue_xin_xi_2)
  } catch (cuo_wu) {
    toast(global.i18n.t('list_remove_cache_fail_tip', { msg: (cuo_wu as Error).message }))
    return
  }
  toast(global.i18n.t('list_remove_cache_success_tip'))
}

export const handleDislikeMusic = async(yin_yue_xin_xi: LX.Music.MusicInfoOnline) => {
  const que_ren = await confirmDialog({
    message: yin_yue_xin_xi.singer ? global.i18n.t('lists_dislike_music_singer_tip', { name: yin_yue_xin_xi.name, singer: yin_yue_xin_xi.singer }) : global.i18n.t('lists_dislike_music_tip', { name: yin_yue_xin_xi.name }),
    cancelButtonText: global.i18n.t('cancel_button_text_2'),
    confirmButtonText: global.i18n.t('confirm_button_text'),
    bgClose: false,
  })
  if (!que_ren) return
  await addDislikeInfo([{ name: yin_yue_xin_xi.name, singer: yin_yue_xin_xi.singer }])
  toast(global.i18n.t('lists_dislike_music_add_tip'))
  if (hasDislike(playerState.playMusicInfo.musicInfo)) {
    void playNext(true)
  }
}


import { readMetadata } from '@/utils/localMediaMetadata'
import { handleImportList } from '@/screens/Home/Views/Setting/settings/Backup/actions'
import { handleImportLocalFile } from '@/screens/Home/Views/Setting/settings/Basic/UserApiEditModal/action'
import { type FileType } from '@/utils/fs'
import { confirmDialog } from '@/utils/tools'
import playerState from '@/store/player/state'
import { addTempPlayList } from '@/core/player/tempPlayList'
import { LIST_IDS } from '@/config/constant'
import { playNext } from '@/core/player/player'
import { buildLocalMusicInfo, buildLocalMusicInfoByFilePath } from '@/screens/Home/Views/Mylist/MyList/listAction'


export const handleFileLXMCAction = async(wen_jian_3: FileType) => {
  if (!(await confirmDialog({
    message: global.i18n.t('deep_link_file_lxmc_confirm_tip', { name: wen_jian_3.name }),
  }))) return

  handleImportList(wen_jian_3.path)
}

export const handleFileMusicAction = async(wen_jian_2: FileType) => {
  const xin_xi = await readMetadata(wen_jian_2.path)
  const shi_fou_bo_fang_zhong = !!playerState.playMusicInfo.musicInfo
  const yin_yue_xin_xi = xin_xi ? buildLocalMusicInfo(wen_jian_2.path, xin_xi) : buildLocalMusicInfoByFilePath(wen_jian_2)
  console.log(yin_yue_xin_xi)
  addTempPlayList([{ listId: LIST_IDS.PLAY_LATER, musicInfo: yin_yue_xin_xi, isTop: true }])
  if (shi_fou_bo_fang_zhong) void playNext()
}

export const handleFileJSAction = async(wen_jian: FileType) => {
  if (!(await confirmDialog({
    message: global.i18n.t('deep_link_file_js_confirm_tip', { name: wen_jian.name }),
  }))) return

  handleImportLocalFile(wen_jian.path)
}

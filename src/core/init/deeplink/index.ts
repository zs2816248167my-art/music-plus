import { Linking } from 'react-native'
import { errorDialog } from './utils'
import { handleMusicAction } from './musicAction'
import { handlePlayerAction, type PlayerAction } from './playerAction'
import { handleSonglistAction } from './songlistAction'
import { extname, stat } from '@/utils/fs'
import { handleFileMusicAction, handleFileJSAction, handleFileLXMCAction } from './fileAction'


const chu_li_lian_jie_dong_zuo = async(lian_jie_3: string) => {
  // console.log(link)
  const [di_zhi_2, sou_suo] = lian_jie_3.split('?')
  const [lei_xing, dong_zuo, ...lu_jing_zu] = di_zhi_2.replace('lxmusic://', '').split('/')
  const can_shu_3: {
    paths: string[]
    data?: string
    [key: string]: any
  } = {
    paths: [],
  }
  if (sou_suo) {
    for (const can_shu_2 of sou_suo.split('&')) {
      const [jian_ming, shu_zhi] = can_shu_2.split('=')
      can_shu_3[jian_ming] = shu_zhi
    }
    if (can_shu_3.data) can_shu_3.data = JSON.parse(decodeURIComponent(can_shu_3.data))
  }
  can_shu_3.paths = lu_jing_zu.map(can_shu => decodeURIComponent(can_shu))
  console.log(can_shu_3)
  switch (lei_xing) {
    case 'music':
      await handleMusicAction(dong_zuo, can_shu_3)
      break
    case 'songlist':
      await handleSonglistAction(dong_zuo, can_shu_3)
      break
    case 'player':
      await handlePlayerAction(dong_zuo as PlayerAction)
      break
    // default: throw new Error('Unknown type: ' + type)
  }
}

const chu_li_wen_jian_dong_zuo = async(lian_jie_2: string) => {
  const wen_jian = await stat(lian_jie_2)
  // console.log(file)
  switch (extname(wen_jian.name)) {
    case 'json':
    case 'lxmc':
      await handleFileLXMCAction(wen_jian)
      break
    case 'js':
      await handleFileJSAction(wen_jian)
      break
    case 'ogg':
    case 'flac':
    case 'wav':
    case 'mp3':
      await handleFileMusicAction(wen_jian)
      break
    default:
      if (!wen_jian.mimeType?.startsWith('audio/')) throw new Error('Unknown file type')
      await handleFileMusicAction(wen_jian)
      break
  }
}

// const handleHttpAction = async(link: string) => {
// }


const zhi_xing_lian_jie_dong_zuo = async(lian_jie: string) => {
  if (lian_jie.startsWith('lxmusic://')) {
    try {
      await chu_li_lian_jie_dong_zuo(lian_jie)
    } catch (cuo_wu_2: any) {
      errorDialog(cuo_wu_2.message)
      // focusWindow()
    }
  } else if (lian_jie.startsWith('file://') || lian_jie.startsWith('content://')) {
    try {
      await chu_li_wen_jian_dong_zuo(lian_jie)
    } catch (cuo_wu: any) {
      errorDialog(cuo_wu.message)
      // focusWindow()
    }
  }
  //  else if (/^https?:\/\//.test(link)) {
  //   try {
  //     await handleHttpAction(link)
  //   } catch (err: any) {
  //     errorDialog(err.message)
  //     // focusWindow()
  //   }
  // }
}

export const initDeeplink = async() => {
  Linking.addEventListener('url', ({ url: di_zhi }) => {
    void zhi_xing_lian_jie_dong_zuo(di_zhi)
    console.log('deeplink', di_zhi)
  })
  const bian_liang_initial_di_zhi = await Linking.getInitialURL()
  if (bian_liang_initial_di_zhi == null) return
  console.log('deeplink', bian_liang_initial_di_zhi)
  void zhi_xing_lian_jie_dong_zuo(bian_liang_initial_di_zhi)
}

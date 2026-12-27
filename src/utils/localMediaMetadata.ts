import { temporaryDirectoryPath, readDir, unlink, extname } from '@/utils/fs'
import { readPic as _readPic } from 'react-native-local-media-metadata'
export {
  type MusicMetadata,
  type MusicMetadataFull,
  readMetadata,
  writeMetadata,
  writePic,
  readLyric,
  writeLyric,
} from 'react-native-local-media-metadata'

let yi_qing_kong = false
const tu_pian_huan_cun_lu_jing = temporaryDirectoryPath + '/local-media-metadata'

export const scanAudioFiles = async(mu_lu_jing_2: string) => {
  const wen_jian_zu = await readDir(mu_lu_jing_2)
  return wen_jian_zu.filter(wen_jian_2 => {
    if (wen_jian_2.mimeType?.startsWith('audio/')) return true
    if (extname(wen_jian_2?.name ?? '') === 'ogg') return true
    return false
  }).map(wen_jian => wen_jian)
}

const qing_kong_tu_pian_huan_cun = async() => {
  await unlink(tu_pian_huan_cun_lu_jing)
  yi_qing_kong = true
}

export const readPic = async(mu_lu_jing: string): Promise<string> => {
  if (!yi_qing_kong) await qing_kong_tu_pian_huan_cun()
  return _readPic(mu_lu_jing, tu_pian_huan_cun_lu_jing)
}

// export interface MusicMetadata {
//   type: 'mp3' | 'flac' | 'ogg' | 'wav'
//   bitrate: string
//   interval: number
//   size: number
//   ext: 'mp3' | 'flac' | 'ogg' | 'wav'
//   albumName: string
//   singer: string
//   name: string
// }
// export const readMetadata = async(filePath: string): Promise<MusicMetadata | null> => {
//   return LocalMediaModule.readMetadata(filePath)
// }

// export const readPic = async(filePath: string): Promise<string> => {
//   return LocalMediaModule.readPic(filePath)
// }

// export const readLyric = async(filePath: string): Promise<string> => {
//   return LocalMediaModule.readLyric(filePath)
// }



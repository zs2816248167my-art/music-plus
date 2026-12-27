import { existsFile } from './fs'


export const getLocalFilePath = async(yin_yue_xin_xi: LX.Music.MusicInfoLocal): Promise<string> => {
  if (await existsFile(yin_yue_xin_xi.meta.filePath)) return yin_yue_xin_xi.meta.filePath
  // 直接从应用外 intent 调用打开的文件，ogg等类型无法判断文件是否存在，但这类文件路径为纯数字
  return /\/\d+$/.test(yin_yue_xin_xi.meta.filePath) ? yin_yue_xin_xi.meta.filePath : ''
}

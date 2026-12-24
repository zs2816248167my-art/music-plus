import { createHash } from 'node:crypto'

// 计算输入文本的 MD5 十六进制摘要
export const stringMd5 = (shu_ru_wen_ben: string): string =>
  createHash('md5').update(String(shu_ru_wen_ben), 'utf8').digest('hex')

import { createHash } from 'node:crypto'

export const stringMd5 = (str: string): string =>
  createHash('md5').update(String(str), 'utf8').digest('hex')

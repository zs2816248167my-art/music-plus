import { httpFetch } from '@/utils/request'
import { zzcSign } from './crypto'

export const signRequest = async(shu_ju) => {
  // console.log(data)
  const qian_ming = await zzcSign(JSON.stringify(shu_ju))
  // console.log('sign', sign)
  return httpFetch(`https://u.y.qq.com/cgi-bin/musics.fcg?sign=${qian_ming}`, {
    method: 'post',
    headers: {
      'User-Agent': 'QQMusic 14090508(android 12)',
    },
    body: shu_ju,
  }).promise
}

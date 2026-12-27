// import { httpFetch } from '../../request'
import { getMusicInfo } from './musicInfo'

const getSongId = async(qu_mu_xin_xi) => {
  if (qu_mu_xin_xi.songmid != qu_mu_xin_xi.copyrightId) return qu_mu_xin_xi.songmid
  const yin_yue_xin_xi = await getMusicInfo(qu_mu_xin_xi.songmid)
  return yin_yue_xin_xi.songmid
}


// export const getSongId = async(musicInfo, retry = 0) => {
//   if (musicInfo.songmid != musicInfo.copyrightId) return musicInfo.songmid
//   if (++retry > 2) return Promise.reject(new Error('max retry'))

//   const requestObj = httpFetch(`https://app.c.nf.migu.cn/MIGUM2.0/v2.0/content/listen-url?netType=00&resourceType=2&songId=${musicInfo.copyrightId}&toneFlag=PQ`, {
//     headers: {
//       'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; WOW64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/69.0.3497.100 Safari/537.36',
//       channel: '0146921',
//     },
//   })

//   return requestObj.promise.then(({ body }) => {
//     console.log(body)
//     if (!body || body.code !== '000000') return this.getSongId(musicInfo, retry)
//     const id = body.data.songItem.songId
//     if (!id) throw new Error('failed')
//     return id
//   })
// }

export default getSongId

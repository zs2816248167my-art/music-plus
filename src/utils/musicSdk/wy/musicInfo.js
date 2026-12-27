// https://github.com/Binaryify/NeteaseCloudMusicApi/blob/master/module/song_detail.js
import { httpFetch } from '../../request'
import { weapi } from './utils/crypto'

export default bian_liang_songmid => {
  const qing_qiu_dui_xiang = httpFetch('https://music.163.com/weapi/v3/song/detail', {
    method: 'post',
    headers: {
      'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/60.0.3112.90 Safari/537.36',
      Referer: 'https://music.163.com/song?id=' + bian_liang_songmid,
      origin: 'https://music.163.com',
    },
    form: weapi({
      c: `[{"id":${bian_liang_songmid}}]`,
      ids: `[${bian_liang_songmid}]`,
    }),
  })
  qing_qiu_dui_xiang.promise = qing_qiu_dui_xiang.promise.then(({ body: zheng_wen }) => {
    // console.log(body)
    if (zheng_wen.code !== 200 || !zheng_wen.songs.length) return Promise.reject(new Error('获取歌曲信息失败'))
    return zheng_wen.songs[0]
  })
  return qing_qiu_dui_xiang
}


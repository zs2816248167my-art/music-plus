import { httpFetch } from '../../request'
import { formatPlayTime, sizeFormate } from '../../index'

const huo_qu_ge_shou = (ge_shou_lie_biao) => {
  let shu_zu = []
  ge_shou_lie_biao.forEach(ge_shou => {
    shu_zu.push(ge_shou.name)
  })
  return shu_zu.join('、')
}

export default (bian_liang_songmid) => {
  const qing_qiu_dui_xiang = httpFetch('https://u.y.qq.com/cgi-bin/musicu.fcg', {
    method: 'post',
    headers: {
      'User-Agent': 'Mozilla/5.0 (compatible; MSIE 9.0; Windows NT 6.1; WOW64; Trident/5.0)',
    },
    body: {
      comm: {
        ct: '19',
        cv: '1859',
        uin: '0',
      },
      req: {
        module: 'music.pf_song_detail_svr',
        method: 'get_song_detail_yqq',
        param: {
          song_type: 0,
          song_mid: bian_liang_songmid,
        },
      },
    },
  })
  return qing_qiu_dui_xiang.promise.then(({ body: zheng_wen }) => {
    // console.log(body)
    if (zheng_wen.code != 0 || zheng_wen.req.code != 0) return Promise.reject(new Error('获取歌曲信息失败'))
    const tiao_mu = zheng_wen.req.data.track_info
    if (!tiao_mu.file?.media_mid) return null

    let lei_xing_zu = []
    let nei_bu_lei_xing_zu = {}
    const wen_jian = tiao_mu.file
    if (wen_jian.size_128mp3 != 0) {
      let da_xiao_4 = sizeFormate(wen_jian.size_128mp3)
      lei_xing_zu.push({ type: '128k', size: da_xiao_4 })
      nei_bu_lei_xing_zu['128k'] = {
        size: da_xiao_4,
      }
    }
    if (wen_jian.size_320mp3 !== 0) {
      let da_xiao_3 = sizeFormate(wen_jian.size_320mp3)
      lei_xing_zu.push({ type: '320k', size: da_xiao_3 })
      nei_bu_lei_xing_zu['320k'] = {
        size: da_xiao_3,
      }
    }
    if (wen_jian.size_flac !== 0) {
      let da_xiao_2 = sizeFormate(wen_jian.size_flac)
      lei_xing_zu.push({ type: 'flac', size: da_xiao_2 })
      nei_bu_lei_xing_zu.flac = {
        size: da_xiao_2,
      }
    }
    if (wen_jian.size_hires !== 0) {
      let da_xiao = sizeFormate(wen_jian.size_hires)
      lei_xing_zu.push({ type: 'flac24bit', size: da_xiao })
      nei_bu_lei_xing_zu.flac24bit = {
        size: da_xiao,
      }
    }
    // types.reverse()
    let zhuan_ji_biao_shi = ''
    let zhuan_ji_ming_cheng = ''
    if (tiao_mu.album) {
      zhuan_ji_ming_cheng = tiao_mu.album.name
      zhuan_ji_biao_shi = tiao_mu.album.mid
    }
    return {
      singer: huo_qu_ge_shou(tiao_mu.singer),
      name: tiao_mu.title,
      albumName: zhuan_ji_ming_cheng,
      albumId: zhuan_ji_biao_shi,
      source: 'tx',
      interval: formatPlayTime(tiao_mu.interval),
      songId: tiao_mu.id,
      albumMid: tiao_mu.album?.mid ?? '',
      strMediaMid: tiao_mu.file.media_mid,
      songmid: tiao_mu.mid,
      img: (zhuan_ji_biao_shi === '' || zhuan_ji_biao_shi === '空')
        ? tiao_mu.singer?.length ? `https://y.gtimg.cn/music/photo_new/T001R500x500M000${tiao_mu.singer[0].mid}.jpg` : ''
        : `https://y.gtimg.cn/music/photo_new/T002R500x500M000${zhuan_ji_biao_shi}.jpg`,
      types: lei_xing_zu,
      _types: nei_bu_lei_xing_zu,
      typeUrl: {},
    }
  })
}


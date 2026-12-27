import { sizeFormate, formatPlayTime } from '../../index'
import { createHttpFetch } from './utils'
import { formatSingerName } from '../utils'

const chuang_jian_huo_qu_yin_yue_xin_xi_zu_ren_wu = (biao_shi_zu_3) => {
  let lie_biao_3 = biao_shi_zu_3
  let ren_wu_zu = []
  while (lie_biao_3.length) {
    ren_wu_zu.push(lie_biao_3.slice(0, 100))
    if (lie_biao_3.length < 100) break
    lie_biao_3 = lie_biao_3.slice(100)
  }
  let di_zhi = 'https://c.musicapp.migu.cn/MIGUM2.0/v1.0/content/resourceinfo.do?resourceType=2'
  return Promise.all(ren_wu_zu.map(ren_wu => createHttpFetch(di_zhi, {
    method: 'POST',
    form: {
      resourceId: ren_wu.join('|'),
    },
  }).then(shu_ju_3 => shu_ju_3.resource)))
}

export const filterMusicInfoList = (yuan_shi_lie_biao_2) => {
  // console.log(rawList)
  let biao_shi_zu_2 = new Set()
  const lie_biao_2 = []
  yuan_shi_lie_biao_2.forEach(tiao_mu_2 => {
    if (!tiao_mu_2.songId || biao_shi_zu_2.has(tiao_mu_2.songId)) return
    biao_shi_zu_2.add(tiao_mu_2.songId)
    const lei_xing_zu_2 = []
    const nei_bu_lei_xing_zu_2 = {}
    tiao_mu_2.newRateFormats?.forEach(lei_xing_2 => {
      let da_xiao_2
      switch (lei_xing_2.formatType) {
        case 'PQ':
          da_xiao_2 = sizeFormate(lei_xing_2.size ?? lei_xing_2.androidSize)
          lei_xing_zu_2.push({ type: '128k', size: da_xiao_2 })
          nei_bu_lei_xing_zu_2['128k'] = {
            size: da_xiao_2,
          }
          break
        case 'HQ':
          da_xiao_2 = sizeFormate(lei_xing_2.size ?? lei_xing_2.androidSize)
          lei_xing_zu_2.push({ type: '320k', size: da_xiao_2 })
          nei_bu_lei_xing_zu_2['320k'] = {
            size: da_xiao_2,
          }
          break
        case 'SQ':
          da_xiao_2 = sizeFormate(lei_xing_2.size ?? lei_xing_2.androidSize)
          lei_xing_zu_2.push({ type: 'flac', size: da_xiao_2 })
          nei_bu_lei_xing_zu_2.flac = {
            size: da_xiao_2,
          }
          break
        case 'ZQ':
          da_xiao_2 = sizeFormate(lei_xing_2.size ?? lei_xing_2.androidSize)
          lei_xing_zu_2.push({ type: 'flac24bit', size: da_xiao_2 })
          nei_bu_lei_xing_zu_2.flac24bit = {
            size: da_xiao_2,
          }
          break
      }
    })

    const shi_chang_ce_shi = /(\d\d:\d\d)$/.test(tiao_mu_2.length)

    lie_biao_2.push({
      singer: formatSingerName(tiao_mu_2.artists, 'name'),
      name: tiao_mu_2.songName,
      albumName: tiao_mu_2.album,
      albumId: tiao_mu_2.albumId,
      songmid: tiao_mu_2.songId,
      copyrightId: tiao_mu_2.copyrightId,
      source: 'mg',
      interval: shi_chang_ce_shi ? RegExp.$1 : null,
      img: tiao_mu_2.albumImgs?.length ? tiao_mu_2.albumImgs[0].img : null,
      lrc: null,
      lrcUrl: tiao_mu_2.lrcUrl,
      mrcUrl: tiao_mu_2.mrcUrl,
      trcUrl: tiao_mu_2.trcUrl,
      otherSource: null,
      types: lei_xing_zu_2,
      _types: nei_bu_lei_xing_zu_2,
      typeUrl: {},
    })
  })
  return lie_biao_2
}

export const filterMusicInfoListV5 = (yuan_shi_lie_biao) => {
  // console.log(rawList)
  let biao_shi_zu = new Set()
  const lie_biao = []
  yuan_shi_lie_biao.forEach(tiao_mu => {
    if (!tiao_mu.songId || biao_shi_zu.has(tiao_mu.songId)) return
    biao_shi_zu.add(tiao_mu.songId)
    const lei_xing_zu = []
    const nei_bu_lei_xing_zu = {}
    tiao_mu.audioFormats?.forEach(lei_xing => {
      let da_xiao
      switch (lei_xing.formatType) {
        case 'PQ':
          da_xiao = sizeFormate(lei_xing.size ?? lei_xing.androidSize)
          lei_xing_zu.push({ type: '128k', size: da_xiao })
          nei_bu_lei_xing_zu['128k'] = {
            size: da_xiao,
          }
          break
        case 'HQ':
          da_xiao = sizeFormate(lei_xing.size ?? lei_xing.androidSize)
          lei_xing_zu.push({ type: '320k', size: da_xiao })
          nei_bu_lei_xing_zu['320k'] = {
            size: da_xiao,
          }
          break
        case 'SQ':
          da_xiao = sizeFormate(lei_xing.size ?? lei_xing.androidSize)
          lei_xing_zu.push({ type: 'flac', size: da_xiao })
          nei_bu_lei_xing_zu.flac = {
            size: da_xiao,
          }
          break
        case 'ZQ':
          da_xiao = sizeFormate(lei_xing.size ?? lei_xing.androidSize)
          lei_xing_zu.push({ type: 'flac24bit', size: da_xiao })
          nei_bu_lei_xing_zu.flac24bit = {
            size: da_xiao,
          }
          break
      }
    })

    lie_biao.push({
      singer: formatSingerName(tiao_mu.singerList, 'name'),
      name: tiao_mu.songName,
      albumName: tiao_mu.album,
      albumId: tiao_mu.albumId,
      songmid: tiao_mu.songId,
      copyrightId: tiao_mu.copyrightId,
      source: 'mg',
      interval: formatPlayTime(tiao_mu.duration),
      img: tiao_mu.img3 || tiao_mu.img2 || tiao_mu.img1 || null,
      lrc: null,
      lrcUrl: tiao_mu.lrcUrl,
      mrcUrl: tiao_mu.mrcUrl,
      trcUrl: tiao_mu.trcUrl,
      otherSource: null,
      types: lei_xing_zu,
      _types: nei_bu_lei_xing_zu,
      typeUrl: {},
    })
  })
  return lie_biao
}


export const getMusicInfo = async(bian_liang_copyright_biao_shi) => {
  return getMusicInfos([bian_liang_copyright_biao_shi]).then(shu_ju_2 => shu_ju_2[0])
}

export const getMusicInfos = async(bian_liang_copyright_biao_shi_zu) => {
  return filterMusicInfoList(await Promise.all(chuang_jian_huo_qu_yin_yue_xin_xi_zu_ren_wu(bian_liang_copyright_biao_shi_zu)).then(shu_ju => shu_ju.flat()))
}

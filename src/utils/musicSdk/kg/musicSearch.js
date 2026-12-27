import { httpFetch } from '../../request'
import { decodeName, formatPlayTime, sizeFormate } from '../../index'
import { formatSingerName } from '../utils'

export default {
  limit: 30,
  total: 0,
  page: 0,
  allPage: 1,
  musicSearch(zi_fu_chuan_2, ye_ma_2, xian_zhi_2) {
    const sou_suo_qing_qiu = httpFetch(`https://songsearch.kugou.com/song_search_v2?keyword=${encodeURIComponent(zi_fu_chuan_2)}&page=${ye_ma_2}&pagesize=${xian_zhi_2}&userid=0&clientver=&platform=WebFilter&filter=2&iscorrection=1&privilege_filter=0&area_code=1`)
    return sou_suo_qing_qiu.promise.then(({ body: zheng_wen }) => zheng_wen)
  },
  filterData(yuan_shi_shu_ju_2) {
    const lei_xing_zu = []
    const nei_bu_lei_xing_zu = {}
    if (yuan_shi_shu_ju_2.FileSize !== 0) {
      let da_xiao_4 = sizeFormate(yuan_shi_shu_ju_2.FileSize)
      lei_xing_zu.push({ type: '128k', size: da_xiao_4, hash: yuan_shi_shu_ju_2.FileHash })
      nei_bu_lei_xing_zu['128k'] = {
        size: da_xiao_4,
        hash: yuan_shi_shu_ju_2.FileHash,
      }
    }
    if (yuan_shi_shu_ju_2.HQFileSize !== 0) {
      let da_xiao_3 = sizeFormate(yuan_shi_shu_ju_2.HQFileSize)
      lei_xing_zu.push({ type: '320k', size: da_xiao_3, hash: yuan_shi_shu_ju_2.HQFileHash })
      nei_bu_lei_xing_zu['320k'] = {
        size: da_xiao_3,
        hash: yuan_shi_shu_ju_2.HQFileHash,
      }
    }
    if (yuan_shi_shu_ju_2.SQFileSize !== 0) {
      let da_xiao_2 = sizeFormate(yuan_shi_shu_ju_2.SQFileSize)
      lei_xing_zu.push({ type: 'flac', size: da_xiao_2, hash: yuan_shi_shu_ju_2.SQFileHash })
      nei_bu_lei_xing_zu.flac = {
        size: da_xiao_2,
        hash: yuan_shi_shu_ju_2.SQFileHash,
      }
    }
    if (yuan_shi_shu_ju_2.ResFileSize !== 0) {
      let da_xiao = sizeFormate(yuan_shi_shu_ju_2.ResFileSize)
      lei_xing_zu.push({ type: 'flac24bit', size: da_xiao, hash: yuan_shi_shu_ju_2.ResFileHash })
      nei_bu_lei_xing_zu.flac24bit = {
        size: da_xiao,
        hash: yuan_shi_shu_ju_2.ResFileHash,
      }
    }
    return {
      singer: decodeName(formatSingerName(yuan_shi_shu_ju_2.Singers, 'name')),
      name: decodeName(`${yuan_shi_shu_ju_2.OriSongName}${yuan_shi_shu_ju_2.Suffix ? ` ${yuan_shi_shu_ju_2.Suffix}` : ''}`),
      albumName: decodeName(yuan_shi_shu_ju_2.AlbumName),
      albumId: yuan_shi_shu_ju_2.AlbumID,
      songmid: yuan_shi_shu_ju_2.Audioid,
      source: 'kg',
      interval: formatPlayTime(yuan_shi_shu_ju_2.Duration),
      _interval: yuan_shi_shu_ju_2.Duration,
      img: null,
      lrc: null,
      otherSource: null,
      hash: yuan_shi_shu_ju_2.FileHash,
      types: lei_xing_zu,
      _types: nei_bu_lei_xing_zu,
      typeUrl: {},
    }
  },
  handleResult(yuan_shi_shu_ju) {
    let biao_shi_zu = new Set()
    const lie_biao_2 = []
    yuan_shi_shu_ju.forEach(tiao_mu => {
      const jian_ming_2 = tiao_mu.Audioid + tiao_mu.FileHash
      if (biao_shi_zu.has(jian_ming_2)) return
      biao_shi_zu.add(jian_ming_2)
      lie_biao_2.push(this.filterData(tiao_mu))
      for (const zi_ji_tiao_mu of tiao_mu.Grp) {
        const jian_ming = tiao_mu.Audioid + tiao_mu.FileHash
        if (biao_shi_zu.has(jian_ming)) continue
        biao_shi_zu.add(jian_ming)
        lie_biao_2.push(this.filterData(zi_ji_tiao_mu))
      }
    })
    return lie_biao_2
  },
  search(zi_fu_chuan, ye_ma = 1, xian_zhi, chong_shi_shu_zi = 0) {
    if (++chong_shi_shu_zi > 3) return Promise.reject(new Error('try max num'))
    if (xian_zhi == null) xian_zhi = this.limit
    // http://newlyric.kuwo.cn/newlyric.lrc?62355680
    return this.musicSearch(zi_fu_chuan, ye_ma, xian_zhi).then(jie_guo => {
      if (!jie_guo || jie_guo.error_code !== 0) return this.search(zi_fu_chuan, ye_ma, xian_zhi, chong_shi_shu_zi)
      let lie_biao = this.handleResult(jie_guo.data.lists)

      if (lie_biao == null) return this.search(zi_fu_chuan, ye_ma, xian_zhi, chong_shi_shu_zi)

      this.total = jie_guo.data.total
      this.page = ye_ma
      this.allPage = Math.ceil(this.total / xian_zhi)

      return Promise.resolve({
        list: lie_biao,
        allPage: this.allPage,
        limit: xian_zhi,
        total: this.total,
        source: 'kg',
      })
    })
  },
}

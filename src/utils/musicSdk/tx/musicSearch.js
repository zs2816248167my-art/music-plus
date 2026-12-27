import { formatPlayTime, sizeFormate } from '../../index'
import { formatSingerName } from '../utils'
import { signRequest } from './utils'

export default {
  limit: 50,
  total: 0,
  page: 0,
  allPage: 1,
  successCode: 0,
  musicSearch(zi_fu_chuan_2, ye_ma_2, xian_zhi_2, chong_shi_shu_zi = 0) {
    if (chong_shi_shu_zi > 5) return Promise.reject(new Error('搜索失败'))
    const sou_suo_qing_qiu = signRequest({
      comm: {
        _channelid: '0',
        _os_version: '6.2.9200-2',
        ct: '19',
        cv: '2151',
        guid: '1F70E520B2EAA7D25E11760783C53CA9',
        patch: '118',
        psrf_access_token_expiresAt: 0,
        psrf_qqaccess_token: '',
        psrf_qqopenid: '',
        psrf_qqunionid: '',
        tmeAppID: 'qqmusic',
        tmeLoginType: 0,
        uin: '0',
        wid: '7223299733393904640',
      },
      'music.search.SearchCgiService': {
        module: 'music.search.SearchCgiService',
        method: 'DoSearchForQQMusicDesktop',
        param: {
          grp: 1,
          num_per_page: xian_zhi_2,
          page_num: ye_ma_2,
          query: zi_fu_chuan_2,
          remoteplace: 'txt.newclient.top',
          search_type: 0,
          searchid: this.getSearchId(),
        },
      },
    })
    return sou_suo_qing_qiu.then(({ body: zheng_wen_2 }) => {
      // console.log(body)
      const qing_qiu = zheng_wen_2?.['music.search.SearchCgiService'] ?? zheng_wen_2?.req
      if (!qing_qiu || zheng_wen_2.code != this.successCode || qing_qiu.code != this.successCode) {
        return this.musicSearch(zi_fu_chuan_2, ye_ma_2, xian_zhi_2, ++chong_shi_shu_zi)
      }
      return qing_qiu.data
    })
  },
  /**
   * PC 客户端版 searchid：32 位大写十六进制 GUID + 5 位补零随机数 = 37 字符。
   * 对应 QQ 音乐 PC 端 searchid 形状（服务端只需要唯一的会话 ID，形状一致即可）。
   */
  getSearchId() {
    let bian_liang_guid = ''
    for (let suo_yin = 0; suo_yin < 32; suo_yin++) bian_liang_guid += Math.floor(Math.random() * 16).toString(16)
    return bian_liang_guid.toUpperCase() + String(Math.floor(Math.random() * 100000)).padStart(5, '0')
  },
  handleResult(yuan_shi_lie_biao) {
    // console.log(rawList)
    if (!yuan_shi_lie_biao || !Array.isArray(yuan_shi_lie_biao)) return []
    const lie_biao_2 = []
    yuan_shi_lie_biao.forEach(tiao_mu => {
      if (!tiao_mu.file?.media_mid) return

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
      lie_biao_2.push({
        singer: formatSingerName(tiao_mu.singer, 'name'),
        // name: item.name + (item.title_extra ?? ''),
        name: tiao_mu.title,
        albumName: zhuan_ji_ming_cheng,
        albumId: zhuan_ji_biao_shi,
        source: 'tx',
        interval: tiao_mu.interval ? formatPlayTime(tiao_mu.interval) : null,
        songId: tiao_mu.id,
        searchMetadata: { heat: tiao_mu.play_count, publishedAt: tiao_mu.time_public },
        albumMid: tiao_mu.album?.mid ?? '',
        strMediaMid: tiao_mu.file.media_mid,
        songmid: tiao_mu.mid,
        img: (zhuan_ji_biao_shi === '' || zhuan_ji_biao_shi === '空')
          ? tiao_mu.singer?.length ? `https://y.gtimg.cn/music/photo_new/T001R500x500M000${tiao_mu.singer[0].mid}.jpg` : ''
          : `https://y.gtimg.cn/music/photo_new/T002R500x500M000${zhuan_ji_biao_shi}.jpg`,
        types: lei_xing_zu,
        _types: nei_bu_lei_xing_zu,
        typeUrl: {},
      })
    })
    // console.log(list)
    return lie_biao_2
  },
  search(zi_fu_chuan, ye_ma = 1, xian_zhi) {
    if (xian_zhi == null) xian_zhi = this.limit
    // http://newlyric.kuwo.cn/newlyric.lrc?62355680
    return this.musicSearch(zi_fu_chuan, ye_ma, xian_zhi).then(({ body: zheng_wen, meta: yuan_shu_ju }) => {
      let lie_biao = this.handleResult(zheng_wen.song.list)

      this.total = yuan_shu_ju.sum
      this.page = ye_ma
      this.allPage = Math.ceil(this.total / xian_zhi)

      return Promise.resolve({
        list: lie_biao,
        allPage: this.allPage,
        limit: xian_zhi,
        total: this.total,
        source: 'tx',
      })
    })
  },
}

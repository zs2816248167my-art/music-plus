import { httpFetch } from '../../request'
import tipSearch from './tipSearch'
import musicSearch from './musicSearch'
import { formatSinger } from './util'
import leaderboard from './leaderboard'
import lyric from './lyric'
import pic from './pic'
import { apis } from '../api-source'
import songList from './songList'
import hotSearch from './hotSearch'
import comment from './comment'

const kw = {
  _musicInfoRequestObj: null,
  _musicInfoPromiseCancelFn: null,
  _musicPicRequestObj: null,
  _musicPicPromiseCancelFn: null,
  // context: null,


  // init(context) {
  //   if (this.isInited) return
  //   this.isInited = true
  //   this.context = context

  //   // this.musicSearch.search('我又想你了').then(res => {
  //   //   console.log(res)
  //   // })

  //   // this.getMusicUrl('62355680', '320k').then(url => {
  //   //   console.log(url)
  //   // })
  // },

  tipSearch,
  musicSearch,
  leaderboard,
  songList,
  hotSearch,
  comment,
  getLyric(ge_qu_xin_xi_6, shi_fou_huo_qu_bian_liang_lyricx) {
    // let singer = songInfo.singer.indexOf('、') > -1 ? songInfo.singer.split('、')[0] : songInfo.singer
    return lyric.getLyric(ge_qu_xin_xi_6, shi_fou_huo_qu_bian_liang_lyricx)
  },
  handleMusicInfo(ge_qu_xin_xi_5) {
    return this.getMusicInfo(ge_qu_xin_xi_5).then(xin_xi_2 => {
      // console.log(JSON.stringify(info))
      ge_qu_xin_xi_5.name = xin_xi_2.name
      ge_qu_xin_xi_5.singer = formatSinger(xin_xi_2.artist)
      ge_qu_xin_xi_5.img = xin_xi_2.pic
      ge_qu_xin_xi_5.albumName = xin_xi_2.album
      return ge_qu_xin_xi_5
      // return Object.assign({}, songInfo, {
      //   name: info.name,
      //   singer: formatSinger(info.artist),
      //   img: info.pic,
      //   albumName: info.album,
      // })
    })
  },

  getMusicUrl(ge_qu_xin_xi_4, lei_xing_2) {
    return apis('kw').getMusicUrl(ge_qu_xin_xi_4, lei_xing_2)
  },

  getMusicInfo(ge_qu_xin_xi_3) {
    if (this._musicInfoRequestObj) this._musicInfoRequestObj.cancelHttp()
    this._musicInfoRequestObj = httpFetch(`http://www.kuwo.cn/api/www/music/musicInfo?mid=${ge_qu_xin_xi_3.songmid}`)
    return this._musicInfoRequestObj.promise.then(({ body: zheng_wen }) => {
      return zheng_wen.code === 200 ? zheng_wen.data : Promise.reject(new Error(zheng_wen.msg))
    })
  },

  getMusicUrls(yin_yue_xin_xi, hui_diao) {
    let ren_wu_zu = []
    let ge_qu_biao_shi = yin_yue_xin_xi.songmid
    yin_yue_xin_xi.types.forEach(lei_xing => {
      ren_wu_zu.push(kw.getMusicUrl(ge_qu_biao_shi, lei_xing.type).promise)
    })
    Promise.all(ren_wu_zu).then(di_zhi_xin_xi => {
      let lei_xing_di_zhi = {}
      di_zhi_xin_xi.forEach(xin_xi => {
        lei_xing_di_zhi[xin_xi.type] = xin_xi.url
      })
      hui_diao(lei_xing_di_zhi)
    })
  },

  getPic(ge_qu_xin_xi_2) {
    return pic.getPic(ge_qu_xin_xi_2)
  },

  getMusicDetailPageUrl(ge_qu_xin_xi) {
    return `http://www.kuwo.cn/play_detail/${ge_qu_xin_xi.songmid}`
  },

  // init() {
  //   return getToken()
  // },
}

export default kw

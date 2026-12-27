import leaderboard from './leaderboard'
import lyric from './lyric'
import songList from './songList'
import musicSearch from './musicSearch'
import { apis } from '../api-source'
import hotSearch from './hotSearch'
import comment from './comment'
import simi from './simi'
// import tipSearch from './tipSearch'

const tx = {
  // tipSearch,
  leaderboard,
  songList,
  musicSearch,
  hotSearch,
  comment,
  simi,

  getMusicUrl(ge_qu_xin_xi_4, lei_xing) {
    return apis('tx').getMusicUrl(ge_qu_xin_xi_4, lei_xing)
  },
  getLyric(ge_qu_xin_xi_3) {
    // let singer = songInfo.singer.indexOf('、') > -1 ? songInfo.singer.split('、')[0] : songInfo.singer
    return lyric.getLyric(ge_qu_xin_xi_3)
  },
  async getPic(ge_qu_xin_xi_2) {
    return `https://y.gtimg.cn/music/photo_new/T002R500x500M000${ge_qu_xin_xi_2.albumId}.jpg`
  },
  getMusicDetailPageUrl(ge_qu_xin_xi) {
    return `https://y.qq.com/n/yqq/song/${ge_qu_xin_xi.songmid}.html`
  },
}

export default tx

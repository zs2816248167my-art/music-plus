import { apis } from '../api-source'
import leaderboard from './leaderboard'
import songList from './songList'
import musicSearch from './musicSearch'
import pic from './pic'
import lyric from './lyric'
import hotSearch from './hotSearch'
import comment from './comment'
// import tipSearch from './tipSearch'

const mg = {
  // tipSearch,
  songList,
  musicSearch,
  leaderboard,
  hotSearch,
  comment,
  getMusicUrl(ge_qu_xin_xi_4, lei_xing) {
    return apis('mg').getMusicUrl(ge_qu_xin_xi_4, lei_xing)
  },
  getLyric(ge_qu_xin_xi_3) {
    return lyric.getLyric(ge_qu_xin_xi_3)
  },
  getPic(ge_qu_xin_xi_2) {
    return pic.getPic(ge_qu_xin_xi_2)
  },
  getMusicDetailPageUrl(ge_qu_xin_xi) {
    return `http://music.migu.cn/v3/music/song/${ge_qu_xin_xi.copyrightId}`
  },
}

export default mg

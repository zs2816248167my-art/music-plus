import leaderboard from './leaderboard'
import { apis } from '../api-source'
import songList from './songList'
import musicSearch from './musicSearch'
import pic from './pic'
import lyric from './lyric'
import hotSearch from './hotSearch'
import comment from './comment'
// import tipSearch from './tipSearch'

const kg = {
  // tipSearch,
  leaderboard,
  songList,
  musicSearch,
  hotSearch,
  comment,
  getMusicUrl(ge_qu_xin_xi_4, lei_xing) {
    return apis('kg').getMusicUrl(ge_qu_xin_xi_4, lei_xing)
  },
  getLyric(ge_qu_xin_xi_3) {
    return lyric.getLyric(ge_qu_xin_xi_3)
  },
  // getLyric(songInfo) {
  //   return apis('kg').getLyric(songInfo)
  // },
  getPic(ge_qu_xin_xi_2) {
    return pic.getPic(ge_qu_xin_xi_2)
  },
  getMusicDetailPageUrl(ge_qu_xin_xi) {
    return `https://www.kugou.com/song/#hash=${ge_qu_xin_xi.hash}&album_id=${ge_qu_xin_xi.albumId}`
  },
  // getPic(songInfo) {
  //   return apis('kg').getPic(songInfo)
  // },
}

export default kg

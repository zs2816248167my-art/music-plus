import leaderboard from './leaderboard'
import { apis } from '../api-source'
import getLyric from './lyric'
import getMusicInfo from './musicInfo'
import musicSearch from './musicSearch'
import songList from './songList'
import hotSearch from './hotSearch'
import comment from './comment'
import simi from './simi'
// import tipSearch from './tipSearch'

const wy = {
  // tipSearch,
  leaderboard,
  musicSearch,
  songList,
  hotSearch,
  comment,
  simi,
  getMusicUrl(ge_qu_xin_xi_4, lei_xing) {
    return apis('wy').getMusicUrl(ge_qu_xin_xi_4, lei_xing)
  },
  getLyric(ge_qu_xin_xi_3) {
    return getLyric(ge_qu_xin_xi_3.songmid)
  },
  getPic(ge_qu_xin_xi_2) {
    const qing_qiu_dui_xiang = getMusicInfo(ge_qu_xin_xi_2.songmid)
    return qing_qiu_dui_xiang.promise.then(xin_xi => xin_xi.al.picUrl)
  },
  getMusicDetailPageUrl(ge_qu_xin_xi) {
    return `https://music.163.com/#/song?id=${ge_qu_xin_xi.songmid}`
  },
}

export default wy

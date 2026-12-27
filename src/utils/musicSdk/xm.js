// import { apis } from '../api-source'
// import leaderboard from './leaderboard'
// import songList from './songList'
// import musicSearch from './musicSearch'
// import pic from './pic'
// import lyric from './lyric'
// import hotSearch from './hotSearch'
// import comment from './comment'
// import musicInfo from './musicInfo'
// import { closeVerifyModal } from './util'

const xm = {
  // songList,
  // musicSearch,
  // leaderboard,
  // hotSearch,
  // closeVerifyModal,
  comment: {
    getComment() {
      return Promise.reject(new Error('fail'))
    },
    getHotComment() {
      return Promise.reject(new Error('fail'))
    },
  },
  getMusicUrl(ge_qu_xin_xi_3, lei_xing) {
    return {
      promise: Promise.reject(new Error('fail')),
    }
    // return apis('xm').getMusicUrl(songInfo, type)
  },
  getLyric(ge_qu_xin_xi_2) {
    return {
      promise: Promise.reject(new Error('fail')),
    }
    // return lyric.getLyric(songInfo)
  },
  getPic(ge_qu_xin_xi) {
    return Promise.reject(new Error('fail'))
    // return pic.getPic(songInfo)
  },
  // getMusicDetailPageUrl(songInfo) {
  //   if (songInfo.songStringId) return `https://www.xiami.com/song/${songInfo.songStringId}`

  //   musicInfo.getMusicInfo(songInfo).then(({ data }) => {
  //     songInfo.songStringId = data.songStringId
  //   })
  //   return `https://www.xiami.com/song/${songInfo.songmid}`
  // },
  // init() {
  //   getToken()
  // },
}

export default xm

import { getMusicInfo } from './musicInfo'

export default {
  async getPic(ge_qu_xin_xi) {
    const xin_xi = await getMusicInfo(ge_qu_xin_xi.songmid)
    return xin_xi.img
  },
}

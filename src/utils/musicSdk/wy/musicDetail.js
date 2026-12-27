import { httpFetch } from '../../request'
import { weapi } from './utils/crypto'
import { formatPlayTime, sizeFormate } from '../../index'
// https://github.com/Binaryify/NeteaseCloudMusicApi/blob/master/module/song_detail.js

export default {
  getSinger(ge_shou_lie_biao) {
    let shu_zu = []
    ge_shou_lie_biao?.forEach(ge_shou => {
      shu_zu.push(ge_shou.name)
    })
    return shu_zu.join('、')
  },
  filterList({ songs: ge_qu_lie_biao, privileges: bian_liang_privileges }) {
    // console.log(songs, privileges)
    const lie_biao = []
    ge_qu_lie_biao.forEach((tiao_mu, suo_yin) => {
      const lei_xing_zu = []
      const nei_bu_lei_xing_zu = {}
      let da_xiao
      let bian_liang_privilege = bian_liang_privileges[suo_yin]
      if (bian_liang_privilege.id !== tiao_mu.id) bian_liang_privilege = bian_liang_privileges.find(can_shu => can_shu.id === tiao_mu.id)
      if (!bian_liang_privilege) return

      if (bian_liang_privilege.maxBrLevel == 'hires') {
        da_xiao = tiao_mu.hr ? sizeFormate(tiao_mu.hr.size) : null
        lei_xing_zu.push({ type: 'flac24bit', size: da_xiao })
        nei_bu_lei_xing_zu.flac24bit = {
          size: da_xiao,
        }
      }
      switch (bian_liang_privilege.maxbr) {
        case 999000:
          da_xiao = tiao_mu.sq ? sizeFormate(tiao_mu.sq.size) : null
          lei_xing_zu.push({ type: 'flac', size: da_xiao })
          nei_bu_lei_xing_zu.flac = {
            size: da_xiao,
          }
        case 320000:
          da_xiao = tiao_mu.h ? sizeFormate(tiao_mu.h.size) : null
          lei_xing_zu.push({ type: '320k', size: da_xiao })
          nei_bu_lei_xing_zu['320k'] = {
            size: da_xiao,
          }
        case 192000:
        case 128000:
          da_xiao = tiao_mu.l ? sizeFormate(tiao_mu.l.size) : null
          lei_xing_zu.push({ type: '128k', size: da_xiao })
          nei_bu_lei_xing_zu['128k'] = {
            size: da_xiao,
          }
      }

      lei_xing_zu.reverse()

      if (tiao_mu.pc) {
        lie_biao.push({
          singer: tiao_mu.pc.ar ?? '',
          name: tiao_mu.pc.sn ?? '',
          albumName: tiao_mu.pc.alb ?? '',
          albumId: tiao_mu.al?.id,
          source: 'wy',
          interval: formatPlayTime(tiao_mu.dt / 1000),
          songmid: tiao_mu.id,
          searchMetadata: { heat: tiao_mu.pop, publishedAt: tiao_mu.publishTime },
          img: tiao_mu.al?.picUrl ?? '',
          lrc: null,
          otherSource: null,
          types: lei_xing_zu,
          _types: nei_bu_lei_xing_zu,
          typeUrl: {},
        })
      } else {
        lie_biao.push({
          singer: this.getSinger(tiao_mu.ar),
          name: tiao_mu.name ?? '',
          albumName: tiao_mu.al?.name,
          albumId: tiao_mu.al?.id,
          source: 'wy',
          interval: formatPlayTime(tiao_mu.dt / 1000),
          songmid: tiao_mu.id,
          searchMetadata: { heat: tiao_mu.pop, publishedAt: tiao_mu.publishTime },
          img: tiao_mu.al?.picUrl,
          lrc: null,
          otherSource: null,
          types: lei_xing_zu,
          _types: nei_bu_lei_xing_zu,
          typeUrl: {},
        })
      }
    })
    // console.log(list)
    return lie_biao
  },
  async getList(biao_shi_zu = [], chong_shi_shu_zi = 0) {
    if (chong_shi_shu_zi > 2) return Promise.reject(new Error('try max num'))

    const qing_qiu_dui_xiang = httpFetch('https://music.163.com/weapi/v3/song/detail', {
      method: 'post',
      headers: {
        'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/60.0.3112.90 Safari/537.36',
        origin: 'https://music.163.com',
      },
      form: weapi({
        c: '[' + biao_shi_zu.map(biao_shi => ('{"id":' + biao_shi + '}')).join(',') + ']',
        ids: '[' + biao_shi_zu.join(',') + ']',
      }),
    })
    const { body: zheng_wen, statusCode: zhuang_tai_dai_ma } = await qing_qiu_dui_xiang.promise
    if (zhuang_tai_dai_ma != 200 || zheng_wen.code !== 200) throw new Error('获取歌曲详情失败')
    // console.log(body)
    return { source: 'wy', list: this.filterList(zheng_wen) }
  },
}

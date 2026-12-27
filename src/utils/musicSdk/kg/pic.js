import { httpFetch } from '../../request'

export default {
  getPic(ge_qu_xin_xi) {
    const qing_qiu_dui_xiang = httpFetch(
      'http://media.store.kugou.com/v1/get_res_privilege',
      {
        method: 'POST',
        headers: {
          'KG-RC': 1,
          'KG-THash': 'expand_search_manager.cpp:852736169:451',
          'User-Agent': 'KuGou2012-9020-ExpandSearchManager',
        },
        body: {
          appid: 1001,
          area_code: '1',
          behavior: 'play',
          clientver: '9020',
          need_hash_offset: 1,
          relate: 1,
          resource: [
            {
              album_audio_id:
                ge_qu_xin_xi.songmid.length == 32 // 修复歌曲ID存储变更导致图片获取失败的问题
                  ? ge_qu_xin_xi.audioId.split('_')[0]
                  : ge_qu_xin_xi.songmid,
              album_id: ge_qu_xin_xi.albumId,
              hash: ge_qu_xin_xi.hash,
              id: 0,
              name: `${ge_qu_xin_xi.singer} - ${ge_qu_xin_xi.name}.mp3`,
              type: 'audio',
            },
          ],
          token: '',
          userid: 2626431536,
          vip: 1,
        },
      },
    )
    return qing_qiu_dui_xiang.promise.then(({ body: zheng_wen }) => {
      if (zheng_wen.error_code !== 0) return Promise.reject(new Error('图片获取失败'))
      let xin_xi = zheng_wen.data[0].info
      const tu_pian = xin_xi.imgsize ? xin_xi.image.replace('{size}', xin_xi.imgsize[0]) : xin_xi.image
      if (!tu_pian) return Promise.reject(new Error('Pic get failed'))
      return tu_pian
    })
  },
}

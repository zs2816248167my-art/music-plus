import { decodeName, toNewMusicInfo } from '@/utils'
import { dataVerify, qualityFilter } from './utils'
import playerState from '@/store/player/state'
import { LIST_IDS } from '@/config/constant'
import { playNext } from '@/core/player/player'
import { getOtherSource } from '@/core/music/utils'
import { addTempPlayList } from '@/core/player/tempPlayList'

// const handleSearchMusic = ({ paths, data: params }) => {
//   let text
//   let source
//   if (params) {
//     text = dataVerify([
//       { key: 'keywords', types: ['string', 'number'], max: 128, required: true },
//     ], params).keywords
//     source = params.source
//   } else {
//     if (!paths.length) throw new Error('Keyword missing')

//     if (paths.length > 1) {
//       text = paths[1]
//       source = paths[0]
//     } else {
//       text = paths[0]
//     }

//     if (text.length > 128) text = text.substring(0, 128)
//   }

//   if (isShowPlayerDetail.value) setShowPlayerDetail(false)
//   const sourceList = [...sources, 'all']
//   source = sourceList.includes(source) ? source : null
//   setTimeout(() => {
//     router.replace({
//       path: '/search',
//       query: {
//         text,
//         source,
//       },
//     })
//   }, 500)
// }

const shai_xuan_xin_xi_bian_liang_by_bo_fang_yin_yue = yin_yue_xin_xi_3 => {
  switch (yin_yue_xin_xi_3.source) {
    case 'kw':
      yin_yue_xin_xi_3 = dataVerify([
        { key: 'name', types: ['string'], required: true, max: 200 },
        { key: 'singer', types: ['string'], required: true, max: 200 },
        { key: 'source', types: ['string'], required: true },
        { key: 'songmid', types: ['string', 'number'], max: 64, required: true },
        { key: 'img', types: ['string'], max: 1024 },
        { key: 'albumId', types: ['string', 'number'], max: 64 },
        { key: 'interval', types: ['string'], max: 64 },
        { key: 'albumName', types: ['string'], max: 64 },
        { key: 'types', types: ['object'], required: true },
      ], yin_yue_xin_xi_3)
      break
    case 'kg':
      yin_yue_xin_xi_3 = dataVerify([
        { key: 'name', types: ['string'], required: true, max: 200 },
        { key: 'singer', types: ['string'], required: true, max: 200 },
        { key: 'source', types: ['string'], required: true },
        { key: 'songmid', types: ['string', 'number'], max: 64, required: true },
        { key: 'img', types: ['string'], max: 1024 },
        { key: 'albumId', types: ['string', 'number'], max: 64 },
        { key: 'interval', types: ['string'], max: 64 },
        { key: '_interval', types: ['number'], max: 64 },
        { key: 'albumName', types: ['string'], max: 64 },
        { key: 'types', types: ['object'], required: true },

        { key: 'hash', types: ['string'], required: true, max: 64 },
      ], yin_yue_xin_xi_3)
      break
    case 'tx':
      yin_yue_xin_xi_3 = dataVerify([
        { key: 'name', types: ['string'], required: true, max: 200 },
        { key: 'singer', types: ['string'], required: true, max: 200 },
        { key: 'source', types: ['string'], required: true },
        { key: 'songmid', types: ['string', 'number'], max: 64, required: true },
        { key: 'img', types: ['string'], max: 1024 },
        { key: 'albumId', types: ['string', 'number'], max: 64 },
        { key: 'interval', types: ['string'], max: 64 },
        { key: 'albumName', types: ['string'], max: 64 },
        { key: 'types', types: ['object'], required: true },

        { key: 'strMediaMid', types: ['string'], required: true, max: 64 },
        { key: 'albumMid', types: ['string'], max: 64 },
      ], yin_yue_xin_xi_3)
      break
    case 'wy':
      yin_yue_xin_xi_3 = dataVerify([
        { key: 'name', types: ['string'], required: true, max: 200 },
        { key: 'singer', types: ['string'], required: true, max: 200 },
        { key: 'source', types: ['string'], required: true },
        { key: 'songmid', types: ['string', 'number'], max: 64, required: true },
        { key: 'img', types: ['string'], max: 1024 },
        { key: 'albumId', types: ['string', 'number'], max: 64 },
        { key: 'interval', types: ['string'], max: 64 },
        { key: 'albumName', types: ['string'], max: 64 },
        { key: 'types', types: ['object'], required: true },
      ], yin_yue_xin_xi_3)
      break
    case 'mg':
      yin_yue_xin_xi_3 = dataVerify([
        { key: 'name', types: ['string'], required: true, max: 200 },
        { key: 'singer', types: ['string'], required: true, max: 200 },
        { key: 'source', types: ['string'], required: true },
        { key: 'songmid', types: ['string', 'number'], max: 64, required: true },
        { key: 'img', types: ['string'], max: 1024 },
        { key: 'albumId', types: ['string', 'number'], max: 64 },
        { key: 'interval', types: ['string'], max: 64 },
        { key: 'albumName', types: ['string'], max: 64 },
        { key: 'types', types: ['object'], required: true },

        { key: 'copyrightId', types: ['string', 'number'], required: true, max: 64 },
        { key: 'lrcUrl', types: ['string'], max: 1024 },
        { key: 'trcUrl', types: ['string'], max: 1024 },
        { key: 'mrcUrl', types: ['string'], max: 1024 },
      ], yin_yue_xin_xi_3)
      break
    default: throw new Error('Unknown source: ' + yin_yue_xin_xi_3.source)
  }
  yin_yue_xin_xi_3.types = qualityFilter(yin_yue_xin_xi_3.source, yin_yue_xin_xi_3.types)
  return yin_yue_xin_xi_3
}
const chu_li_bo_fang_yin_yue = ({ data: nei_bu_yin_yue_xin_xi }) => {
  nei_bu_yin_yue_xin_xi = shai_xuan_xin_xi_bian_liang_by_bo_fang_yin_yue(nei_bu_yin_yue_xin_xi)

  let yin_yue_xin_xi_2 = {
    ...nei_bu_yin_yue_xin_xi,
    singer: decodeName(nei_bu_yin_yue_xin_xi.singer),
    name: decodeName(nei_bu_yin_yue_xin_xi.name),
    albumName: decodeName(nei_bu_yin_yue_xin_xi.albumName),
    otherSource: null,
    _types: {},
    typeUrl: {},
  }
  for (const lei_xing of yin_yue_xin_xi_2.types) {
    yin_yue_xin_xi_2._types[lei_xing.type] = { size: lei_xing.size }
  }
  yin_yue_xin_xi_2 = toNewMusicInfo(yin_yue_xin_xi_2)
  const shi_fou_bo_fang_zhong_2 = !!playerState.playMusicInfo.musicInfo
  addTempPlayList([{ listId: LIST_IDS.PLAY_LATER, musicInfo: yin_yue_xin_xi_2, isTop: true }])
  if (shi_fou_bo_fang_zhong_2) playNext()
}


const xiao_yan_xin_xi = (xin_xi_3) => {
  return dataVerify([
    { key: 'name', types: ['string'], required: true, max: 200 },
    { key: 'singer', types: ['string'], max: 200 },
    { key: 'albumName', types: ['string'], max: 64 },
    { key: 'interval', types: ['string'], max: 64 },
    { key: 'playLater', types: ['boolean'] },
  ], xin_xi_3)
}

const sou_suo_yin_yue = async(ming_cheng_2, ge_shou_2, zhuan_ji_ming_cheng, shi_chang) => {
  return getOtherSource({
    name: ming_cheng_2,
    singer: ge_shou_2,
    interval: shi_chang,
    meta: {
      albumName: zhuan_ji_ming_cheng,
    },
    source: 'local',
    id: `sp_${ming_cheng_2}_s${ge_shou_2}_a${zhuan_ji_ming_cheng}_i${shi_chang ?? ''}`,
  })
}
const chu_li_sou_suo_bo_fang_yin_yue = async({ paths: lu_jing_zu, data: shu_ju }) => {
  // console.log(paths, data)
  let xin_xi_2
  if (lu_jing_zu.length) {
    let ming_cheng = lu_jing_zu[0].trim()
    let ge_shou = ''
    if (ming_cheng.includes('-')) [ming_cheng, ge_shou] = ming_cheng.split('-').map(shu_zhi => shu_zhi.trim())
    xin_xi_2 = {
      name: ming_cheng,
      singer: ge_shou,
    }
  } else xin_xi_2 = shu_ju
  xin_xi_2 = xiao_yan_xin_xi(xin_xi_2)
  if (!xin_xi_2.name) return
  const yin_yue_lie_biao = await sou_suo_yin_yue(xin_xi_2.name, xin_xi_2.singer || '', xin_xi_2.albumName || '', xin_xi_2.interval || null)
  if (yin_yue_lie_biao.length) {
    console.log('find music:', yin_yue_lie_biao)
    const yin_yue_xin_xi = yin_yue_lie_biao[0]
    const shi_fou_bo_fang_zhong = !!playerState.playMusicInfo.musicInfo
    if (xin_xi_2.playLater) {
      addTempPlayList([{ listId: LIST_IDS.PLAY_LATER, musicInfo: yin_yue_xin_xi }])
    } else {
      addTempPlayList([{ listId: LIST_IDS.PLAY_LATER, musicInfo: yin_yue_xin_xi, isTop: true }])
      if (shi_fou_bo_fang_zhong) playNext()
    }
  } else {
    console.log('msuic not found:', xin_xi_2)
  }
}

export const handleMusicAction = async(dong_zuo, xin_xi) => {
  switch (dong_zuo) {
    // case 'search':
    //   handleSearchMusic(info)
    //   break
    case 'play':
      chu_li_bo_fang_yin_yue(xin_xi)
      break
    case 'searchPlay':
      await chu_li_sou_suo_bo_fang_yin_yue(xin_xi)
      break
    // default: throw new Error('Unknown action: ' + action)
  }
}

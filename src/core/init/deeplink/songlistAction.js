import { playSonglist } from './playSonglist'
import { dataVerify, sourceVerify } from './utils'

// const handleOpenSonglist = params => {
//   if (params.id) {
//     router[route.path == '/songList/detail' ? 'replace' : 'push']({
//       path: '/songList/detail',
//       query: {
//         source: params.source,
//         id: params.id,
//       },
//     })
//   } else if (params.url) {
//     router[route.path == '/songList/detail' ? 'replace' : 'push']({
//       path: '/songList/detail',
//       query: {
//         source: params.source,
//         id: params.url,
//       },
//     })
//   }
// }
// const openSonglist = () => {
//   return ({ paths, data }) => {
//     let songlistInfo = {
//       source: null,
//       id: null,
//       url: null,
//     }
//     if (data) {
//       songlistInfo = data
//     } else {
//       songlistInfo.source = paths[0]
//       songlistInfo.url = paths[1]
//     }

//     sourceVerify(songlistInfo.source)

//     songlistInfo = dataVerify([
//       { key: 'source', types: ['string'] },
//       { key: 'id', types: ['string', 'number'], max: 64 },
//       { key: 'url', types: ['string'], max: 500 },
//     ], songlistInfo)

//     if (!songlistInfo.id && !songlistInfo.url) throw new Error('id or url missing')
//     if (isShowPlayerDetail.value) setShowPlayerDetail(false)
//     handleOpenSonglist(songlistInfo)
//     focusWindow()
//   }
// }

const chu_li_bo_fang_ge_dan = async({ paths: lu_jing_zu, data: shu_ju }) => {
  let ge_dan_xin_xi = {
    source: null,
    id: null,
    url: null,
    index: null,
  }
  if (shu_ju) {
    ge_dan_xin_xi = shu_ju
  } else {
    ge_dan_xin_xi.source = lu_jing_zu[0]
    ge_dan_xin_xi.url = lu_jing_zu[1]
    ge_dan_xin_xi.index = lu_jing_zu[2]
    if (ge_dan_xin_xi.index != null) {
      ge_dan_xin_xi.index = parseInt(ge_dan_xin_xi.index)
      if (Number.isNaN(ge_dan_xin_xi.index)) delete ge_dan_xin_xi.index
    }
  }

  sourceVerify(ge_dan_xin_xi.source)

  ge_dan_xin_xi = dataVerify([
    { key: 'source', types: ['string'] },
    { key: 'id', types: ['string', 'number'], max: 64 },
    { key: 'url', types: ['string'], max: 500 },
    { key: 'index', types: ['number'], max: 1000000 },
  ], ge_dan_xin_xi)

  if (!ge_dan_xin_xi.id && !ge_dan_xin_xi.url) throw new Error('id or url missing')

  await playSonglist(ge_dan_xin_xi.source, ge_dan_xin_xi.id ?? ge_dan_xin_xi.url, ge_dan_xin_xi.index)
}

export const handleSonglistAction = async(dong_zuo, xin_xi) => {
  switch (dong_zuo) {
    // case 'open':
    //   handleOpenSonglist(info)
    //   break
    case 'play':
      await chu_li_bo_fang_ge_dan(xin_xi)
      break
    // default: throw new Error('Unknown action: ' + action)
  }
}

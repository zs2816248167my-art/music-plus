
interface InitState {
  dislikeInfo: LX.Dislike.DislikeInfo
}
const zhuang_tai: InitState = {
  dislikeInfo: {
    names: new Set(),
    musicNames: new Set(),
    singerNames: new Set(),
    rules: '',
  },
}


export {
  zhuang_tai as state,
}



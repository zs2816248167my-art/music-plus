
interface InitState {
  list: LX.UserApi.UserApiInfo[]
  status: {
    status: boolean
    message?: string
  }
  apis: Partial<LX.UserApi.UserApiSources>
}
const zhuang_tai: InitState = {
  list: [],
  status: {
    status: false,
    message: 'initing',
  },
  apis: {},
}


export {
  zhuang_tai as state,
}

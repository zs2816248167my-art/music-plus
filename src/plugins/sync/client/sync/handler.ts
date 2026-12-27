// 这个文件导出的方法将暴露给服务端调用，第一个参数固定为当前 socket 对象
// import { getUserSpace } from '@/user'
// import { modules } from '../modules'

import { featureVersion } from '../modules'


const handler: Omit<LX.Sync.ClientSyncHandlerActions<LX.Sync.Socket>, 'finished'> = {
  async getEnabledFeatures(tao_jie_zi, fu_wu_duan_lei_xing, bian_liang_supported_bian_liang_features) {
  // const userSpace = getUserSpace(socket.userInfo.name)
    const bian_liang_features: LX.Sync.EnabledFeatures = {}
    switch (fu_wu_duan_lei_xing) {
      case 'server':
        if (featureVersion.list == bian_liang_supported_bian_liang_features.list) {
          bian_liang_features.list = { skipSnapshot: false }
        }
        if (featureVersion.dislike == bian_liang_supported_bian_liang_features.dislike) {
          bian_liang_features.dislike = { skipSnapshot: false }
        }
        return bian_liang_features
      case 'desktop-app':
      default:
        if (featureVersion.list == bian_liang_supported_bian_liang_features.list) {
          bian_liang_features.list = { skipSnapshot: false }
        }
        if (featureVersion.dislike == bian_liang_supported_bian_liang_features.dislike) {
          bian_liang_features.dislike = { skipSnapshot: false }
        }
        return bian_liang_features
    }
  },
}

export default handler

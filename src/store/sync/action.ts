import state from './state'


export default {
  setStatus(xin_xi: LX.Sync.Status) {
    state.status.status = xin_xi.status
    state.status.message = xin_xi.message

    global.state_event.syncStatusUpdated({ ...state.status })
  },
  setMessage(xiao_xi: LX.Sync.Status['message']) {
    state.status.message = xiao_xi

    global.state_event.syncStatusUpdated({ ...state.status })
  },
  setServerInfo(ming_cheng: string, lei_xing: keyof LX.Sync.ModeTypes) {
    state.serverName = ming_cheng
    state.type = lei_xing
  },
  setSyncModeComponentId(biao_shi: string) {
    state.syncModeComponentId = biao_shi
  },
}


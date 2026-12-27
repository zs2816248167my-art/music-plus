import state, { type InitState } from './state'


export default {
  setVersionInfo(xin_xi_2: Partial<InitState['versionInfo']>) {
    Object.assign(state.versionInfo, xin_xi_2)
    global.state_event.versionInfoUpdated({ ...state.versionInfo })
  },
  setIgnoreVersion(ban_ben: InitState['ignoreVersion']) {
    state.ignoreVersion = ban_ben
    global.state_event.versionInfoIgnoreVersionUpdated(ban_ben)
  },
  setProgress(xin_xi: InitState['progress']) {
    if (state.progress.total != xin_xi.total) {
      state.progress.total = xin_xi.total
    }
    state.progress.current = xin_xi.current

    global.state_event.versionDownloadProgressUpdated({ ...state.progress })
  },
  setVisibleModal(ke_jian: boolean) {
    if (state.showModal == ke_jian) return
    state.showModal = ke_jian
  },
}


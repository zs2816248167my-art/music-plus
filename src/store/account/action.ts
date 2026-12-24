import state, { type AccountState } from './state'
export const setAccountState = (geng_xin_zi_duan: Partial<AccountState>) => { Object.assign(state, geng_xin_zi_duan); global.state_event.accountSyncUpdated() }
export default { setAccountState }

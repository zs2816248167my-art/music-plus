import state, { type AccountState } from './state'
export const setAccountState = (value: Partial<AccountState>) => { Object.assign(state, value); global.state_event.accountSyncUpdated() }
export default { setAccountState }

import state, { type InitState } from './state'


export default {
  setUserLists(yong_hu_lie_biao: LX.List.UserListInfo[]) {
    state.userList = yong_hu_lie_biao
    state.allList = [state.defaultList, state.loveList, ...state.userList]

    global.state_event.mylistUpdated(state.allList)
  },
  setActiveList(ji_huo_lie_biao_shi: string) {
    state.activeListId = ji_huo_lie_biao_shi

    global.state_event.mylistToggled(ji_huo_lie_biao_shi)
  },
  setTempListMeta(yuan_shu_ju: InitState['tempListMeta']) {
    state.tempListMeta = yuan_shu_ju
  },
  setFetchingListStatus(biao_shi: string, zhuang_tai: boolean) {
    state.fetchingListStatus[biao_shi] = zhuang_tai

    global.state_event.fetchingListStatusUpdated({ ...state.fetchingListStatus })
  },
}


// Other code such as selectors can use the imported `RootState` type
// export const defaultList = (state: LX.State) => state.userList.defaultList
// export const loveList = (state: LX.State) => state.userList.loveList
// export const userList = (state: LX.State) => state.userList.userList
// export const selectAllList = createSelector(defaultList, loveList, userList, (defaultList, loveList, userList) => {
//   return [defaultList, loveList, ...userList]
// })

// export const selectActiveListId = (state: LX.State) => state.userList.activeListId

// export default slice.reducer

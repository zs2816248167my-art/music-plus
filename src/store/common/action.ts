import state, { type InitState } from './state'
import { type COMPONENT_IDS } from '@/config/constant'


export default {
  setFontSize(da_xiao_2: number) {
    state.fontSize = da_xiao_2
    global.state_event.fontSizeUpdated(da_xiao_2)
  },
  setStatusbarHeight(da_xiao: number) {
    if (state.statusbarHeight == da_xiao) return
    state.statusbarHeight = da_xiao
    global.state_event.statusbarHeightUpdated(da_xiao)
  },
  setComponentId(ming_cheng_2: COMPONENT_IDS, biao_shi_4: string) {
    state.componentIds[ming_cheng_2] = biao_shi_4
    global.state_event.componentIdsUpdated({ ...state.componentIds })
  },
  removeComponentId(biao_shi_3: string) {
    const ming_cheng = (Object.entries(state.componentIds) as Array<[COMPONENT_IDS, string]>).find(bian_liang_kv => bian_liang_kv[1] == biao_shi_3)?.[0]
    if (!ming_cheng) return
    delete state.componentIds[ming_cheng]
    global.state_event.componentIdsUpdated({ ...state.componentIds })
  },
  setNavActiveId(biao_shi_2: InitState['navActiveId']) {
    state.navActiveId = biao_shi_2
    if (biao_shi_2 != 'nav_setting') state.lastNavActiveId = biao_shi_2
    global.state_event.navActiveIdUpdated(biao_shi_2)
  },
  setLastNavActiveId(biao_shi: InitState['navActiveId']) {
    state.lastNavActiveId = biao_shi
  },
  setBgPic(tu_pian: string | null) {
    state.bgPic = tu_pian
    global.state_event.bgPicUpdated(tu_pian)
  },
  setSourceNames(ming_cheng_zu: InitState['sourceNames']) {
    state.sourceNames = ming_cheng_zu
    global.state_event.sourceNamesUpdated(ming_cheng_zu)
  },
}


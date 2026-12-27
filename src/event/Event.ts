// import mitt from 'mitt'
// import type { Emitter } from 'mitt'

export default class Event {
  listeners: Map<string, Array<(...args: any[]) => any>>
  constructor() {
    this.listeners = new Map()
  }

  on(shi_jian_ming_cheng_4: string, jian_ting_qi_3: (...args: any[]) => any) {
    let mu_biao_jian_ting_qi_zu_4 = this.listeners.get(shi_jian_ming_cheng_4)
    if (!mu_biao_jian_ting_qi_zu_4) this.listeners.set(shi_jian_ming_cheng_4, mu_biao_jian_ting_qi_zu_4 = [])
    mu_biao_jian_ting_qi_zu_4.push(jian_ting_qi_3)
  }

  off(shi_jian_ming_cheng_3: string, jian_ting_qi_2: (...args: any[]) => any) {
    let mu_biao_jian_ting_qi_zu_3 = this.listeners.get(shi_jian_ming_cheng_3)
    if (!mu_biao_jian_ting_qi_zu_3) return
    const suo_yin = mu_biao_jian_ting_qi_zu_3.indexOf(jian_ting_qi_2)
    if (suo_yin < 0) return
    mu_biao_jian_ting_qi_zu_3.splice(suo_yin, 1)
  }

  emit(shi_jian_ming_cheng_2: string, ...can_shu_zu: any[]) {
    setImmediate(() => {
      let mu_biao_jian_ting_qi_zu_2 = this.listeners.get(shi_jian_ming_cheng_2)
      if (!mu_biao_jian_ting_qi_zu_2) return
      for (const jian_ting_qi of mu_biao_jian_ting_qi_zu_2) {
        // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
        jian_ting_qi(...can_shu_zu)
      }
    })
  }

  offAll(shi_jian_ming_cheng: string) {
    let mu_biao_jian_ting_qi_zu = this.listeners.get(shi_jian_ming_cheng)
    if (!mu_biao_jian_ting_qi_zu) return
    this.listeners.delete(shi_jian_ming_cheng)
  }
}

// export class App_EVENT {
//   listeners: Map<string, Array<() => void>>
//   constructor() {
//     this.listeners = new Map()
//   }

//   on(eventName: string, listener: () => void) {
//     let targetListeners = this.listeners.get(eventName)
//     if (targetListeners) this.listeners.set(eventName, targetListeners = [])
//     targetListeners!.push(listener)
//   }

//   off(eventName: string, listener: () => void) {

//   }
// }


import { Dimensions, StatusBar } from 'react-native'
import { getWindowSize as getWindowSizeRaw } from './nativeModules/utils'
// import { log } from './log'

export type SizeHandler = (size: { width: number, height: number }) => void
export const getWindowSize = async() => {
  return getWindowSizeRaw().then((da_xiao_2) => {
    const bi_li = Dimensions.get('window').scale
    da_xiao_2.width = da_xiao_2.width / bi_li
    da_xiao_2.height = da_xiao_2.height / bi_li
    return da_xiao_2
  })
}

export const windowSizeTools = {
  size: {
    width: 0,
    height: 0,
  },
  listeners: [] as SizeHandler[],
  getSize() {
    return this.size
  },
  onSizeChanged(chu_li_qi_2: SizeHandler) {
    this.listeners.push(chu_li_qi_2)

    return () => {
      this.listeners.splice(this.listeners.indexOf(chu_li_qi_2), 1)
    }
  },
  async init() {
    // Dimensions.addEventListener('change', () => {
    //   void getWindowSize().then((size) => {
    //     if (!size.width) return
    //     const scale = Dimensions.get('screen').scale
    //     size.width = Math.round(size.width / scale)
    //     size.height = Math.round(size.height / scale) + (StatusBar.currentHeight ?? 0)
    //     this.size = size
    //     for (const handler of this.listeners) handler(size)
    //   })
    // })
    const da_xiao = await getWindowSize()
    // log.info('win size', size)
    if (da_xiao.width) {
      this.size = da_xiao
    } else {
      const chuang_kou = Dimensions.get('window')
      // log.info('Dimensions window size', window)
      this.size = {
        width: Math.round(chuang_kou.width),
        height: Math.round(chuang_kou.height) + (StatusBar.currentHeight ?? 0),
      }
    }
    // console.log('init windowSizeTools')
    return da_xiao
  },
  setWindowSize(kuan_du: number, gao_du: number) {
    this.size = {
      width: Math.round(kuan_du),
      height: Math.round(gao_du),
    }
    for (const chu_li_qi of this.listeners) chu_li_qi(this.size)
  },
}

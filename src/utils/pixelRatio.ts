/**
 * Created by qianxin on 17/6/1.
 * 屏幕工具类
 * ui设计基准,iphone 6
 * width:375
 * height:667
 */
import { PixelRatio } from 'react-native'
import { windowSizeTools } from './windowSizeTools'

// 高保真的宽度和高度
const bian_liang_design_kuan_du = 375.0
const bian_liang_design_gao_du = 667.0

// 获取屏幕的dp
const da_xiao_8 = windowSizeTools.getSize()
// console.log('size', size)
let ye_mian_kuan_du = da_xiao_8.width
let ye_mian_gao_du = da_xiao_8.height
if (ye_mian_kuan_du > ye_mian_gao_du) {
  const lin_shi = ye_mian_kuan_du
  ye_mian_kuan_du = ye_mian_gao_du
  ye_mian_gao_du = lin_shi
}
let zi_ti_bi_li = PixelRatio.getFontScale()
let bian_liang_pixel_bi_li = PixelRatio.get()
// 根据dp获取屏幕的px
let ye_mian_xiang_su_kuan_du = PixelRatio.getPixelSizeForLayoutSize(ye_mian_kuan_du)
let ye_mian_xiang_su_gao_du = PixelRatio.getPixelSizeForLayoutSize(ye_mian_gao_du)
// console.log(screenPxW, screenPxH)

const bi_li_kuan_du_3 = ye_mian_xiang_su_kuan_du / bian_liang_design_kuan_du
const bi_li_gao_du_4 = ye_mian_xiang_su_gao_du / bian_liang_design_gao_du
const bi_li_2 = Math.min(bi_li_kuan_du_3, bi_li_gao_du_4, 3.1)
// console.log(scale)

/**
 * 设置text
 * @param da_xiao_7  px
 * @returns dp
 */
export function getTextSize(da_xiao_7: number) {
  // console.log('screenW======' + screenW)
  // console.log('screenPxW======' + screenPxW)
  let bi_li_kuan_du_2 = ye_mian_kuan_du / bian_liang_design_kuan_du
  let bi_li_gao_du_3 = ye_mian_gao_du / bian_liang_design_gao_du
  // console.log(scaleWidth, scaleHeight)
  let bi_li = Math.min(bi_li_kuan_du_2, bi_li_gao_du_3, 1.3)
  da_xiao_7 = Math.floor(da_xiao_7 * bi_li / zi_ti_bi_li)
  // console.log(size)
  return da_xiao_7
}
export function setSpText(da_xiao_6: number) {
  return getTextSize(da_xiao_6) * global.lx.fontSize
}

/**
 * 设置高度
 * @param da_xiao_5  px
 * @returns dp
 */
export function scaleSizeH(da_xiao_5: number) {
  // console.log(screenPxH / designHeight)
  // let scaleHeight = size * Math.min(screenPxH / designHeight, 3.1)
  let bi_li_gao_du_2 = da_xiao_5 * bi_li_2
  da_xiao_5 = Math.floor(bi_li_gao_du_2 / bian_liang_pixel_bi_li)
  return da_xiao_5 * global.lx.fontSize
}

/**
 * 设置宽度
 * @param da_xiao_4  px
 * @returns dp
 */
export function scaleSizeW(da_xiao_4: number) {
  // console.log(screenPxW / designWidth)
  // let scaleWidth = size * Math.min(screenPxW / designWidth, 3.1)
  let bi_li_kuan_du = da_xiao_4 * bi_li_2
  da_xiao_4 = Math.floor(bi_li_kuan_du / bian_liang_pixel_bi_li)
  return da_xiao_4 * global.lx.fontSize
}


export const scaleSizeWR = (da_xiao_3: number) => {
  return da_xiao_3 * 2 - scaleSizeW(da_xiao_3)
}

export const scaleSizeHR = (da_xiao_2: number) => {
  return da_xiao_2 * 2 - scaleSizeH(da_xiao_2)
}

export const scaleSizeAbsHR = (da_xiao: number) => {
  let bi_li_gao_du = da_xiao * bi_li_2
  return da_xiao * 2 - Math.floor(bi_li_gao_du / bian_liang_pixel_bi_li)
}

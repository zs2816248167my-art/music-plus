import { httpFetch } from '../../../request'

/**
 * 创建一个适用于MG的Http请求
 * @param {*} di_zhi
 * @param {*} xuan_xiang
 * @param {*} chong_shi_shu_zi
 */
export const createHttpFetch = async(di_zhi, xuan_xiang, chong_shi_shu_zi = 0) => {
  if (chong_shi_shu_zi > 2) throw new Error('try max num')
  let jie_guo
  try {
    jie_guo = await httpFetch(di_zhi, xuan_xiang).promise
  } catch (cuo_wu) {
    console.log(cuo_wu)
    return createHttpFetch(di_zhi, xuan_xiang, ++chong_shi_shu_zi)
  }
  if (jie_guo.statusCode !== 200 ||
    (
      (jie_guo.body.code !== undefined
        ? jie_guo.body.code
        : jie_guo.body.returnCode !== undefined
          ? jie_guo.body.returnCode
          : jie_guo.body.code
      ) !== '000000')
  ) return createHttpFetch(di_zhi, xuan_xiang, ++chong_shi_shu_zi)
  if (jie_guo.body.data) return jie_guo.body.data
  return jie_guo.body
}

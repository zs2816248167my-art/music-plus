import { stringMd5 } from 'react-native-quick-md5'
import { decodeName } from '../index'

/**
 * 获取音乐音质
 * @param {*} info
 * @param {*} type
 */

export const QUALITYS = ['flac24bit', 'flac', 'wav', 'ape', '320k', '192k', '128k']
export const getMusicType = (xin_xi, lei_xing_2) => {
  const lie_biao = global.lx.qualityList[xin_xi.source]
  if (!lie_biao) return '128k'
  if (!lie_biao.includes(lei_xing_2)) lei_xing_2 = lie_biao[lie_biao.length - 1]
  const fan_wei_lei_xing = QUALITYS.slice(QUALITYS.indexOf(lei_xing_2))
  for (const lei_xing of fan_wei_lei_xing) {
    if (xin_xi._types[lei_xing]) return lei_xing
  }
  return '128k'
}

export const toMD5 = zi_fu_chuan => stringMd5(zi_fu_chuan)


/**
 * 格式化歌手
 * @param ge_shou_lie_biao 歌手数组
 * @param ming_cheng_jian_ming 歌手名键值
 * @param pin_jie 歌手分割字符
 */
export const formatSingerName = (ge_shou_lie_biao, ming_cheng_jian_ming = 'name', pin_jie = '、') => {
  if (Array.isArray(ge_shou_lie_biao)) {
    const ge_shou = []
    ge_shou_lie_biao.forEach(tiao_mu => {
      let ming_cheng = tiao_mu[ming_cheng_jian_ming]
      if (!ming_cheng) return
      ge_shou.push(ming_cheng)
    })
    return decodeName(ge_shou.join(pin_jie))
  }
  return decodeName(String(ge_shou_lie_biao ?? ''))
}

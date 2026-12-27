// 非业务工具方法

/**
 * 获取两个数之间的随机整数，大于等于min，小于max
 * @param {*} zui_xiao
 * @param {*} zui_da
 */
export const getRandom = (zui_xiao: number, zui_da: number): number => Math.floor(Math.random() * (zui_da - zui_xiao)) + zui_xiao


export const sizeFormate = (da_xiao: number): string => {
  // https://gist.github.com/thomseddon/3511330
  if (!da_xiao) return '0 B'
  let bian_liang_units = ['B', 'KiB', 'MiB', 'GiB', 'TiB']
  let shu_zi = Math.floor(Math.log(da_xiao) / Math.log(1024))
  return `${(da_xiao / Math.pow(1024, Math.floor(shu_zi))).toFixed(2)} ${bian_liang_units[shu_zi]}`
}

/**
 * 将字符串、时间戳等格式转成时间对象
 * @param ri_qi_2 时间
 * @returns 时间对象或空字符串
 */
export const toDateObj = (ri_qi_2?: number | string | Date): Date | '' => {
  // console.log(date)
  if (!ri_qi_2) return ''
  switch (typeof ri_qi_2) {
    case 'string':
      if (!ri_qi_2.includes('T')) ri_qi_2 = ri_qi_2.split('.')[0].replace(/-/g, '/')
    // eslint-disable-next-line no-fallthrough
    case 'number':
      ri_qi_2 = new Date(ri_qi_2)
    // eslint-disable-next-line no-fallthrough
    case 'object':
      break
    default: return ''
  }
  return ri_qi_2
}

const shu_zi_bian_liang_fix = (shu_liang: number): string => shu_liang < 10 ? (`0${shu_liang}`) : shu_liang.toString()
/**
 * 时间格式化
 * @param nei_bu_ri_qi 时间
 * @param ge_shi_hua Y-M-D h:m:s Y年 M月 D日 h时 m分 s秒
 */
export const dateFormat = (nei_bu_ri_qi: number | string | Date, ge_shi_hua = 'Y-M-D h:m:s') => {
  // console.log(date)
  const ri_qi = toDateObj(nei_bu_ri_qi)
  if (!ri_qi) return ''
  return ge_shi_hua
    .replace('Y', ri_qi.getFullYear().toString())
    .replace('M', shu_zi_bian_liang_fix(ri_qi.getMonth() + 1))
    .replace('D', shu_zi_bian_liang_fix(ri_qi.getDate()))
    .replace('h', shu_zi_bian_liang_fix(ri_qi.getHours()))
    .replace('m', shu_zi_bian_liang_fix(ri_qi.getMinutes()))
    .replace('s', shu_zi_bian_liang_fix(ri_qi.getSeconds()))
}


export const formatPlayTime = (shi_jian_2: number) => {
  let qu_mu_2 = Math.trunc(shi_jian_2 / 60)
  let wen_ben_2 = Math.trunc(shi_jian_2 % 60)
  return qu_mu_2 == 0 && wen_ben_2 == 0 ? '--/--' : shu_zi_bian_liang_fix(qu_mu_2) + ':' + shu_zi_bian_liang_fix(wen_ben_2)
}

export const formatPlayTime2 = (shi_jian: number) => {
  let qu_mu = Math.trunc(shi_jian / 60)
  let wen_ben = Math.trunc(shi_jian % 60)
  return shu_zi_bian_liang_fix(qu_mu) + ':' + shu_zi_bian_liang_fix(wen_ben)
}


export const isUrl = (lu_jing: string) => /https?:\/\//.test(lu_jing)

// 解析URL参数为对象
export const parseUrlParams = (zi_fu_chuan_2: string): Record<string, string> => {
  const can_shu_2: Record<string, string> = {}
  if (typeof zi_fu_chuan_2 !== 'string') return can_shu_2
  const can_shu_zu_3 = zi_fu_chuan_2.split('&')
  for (const can_shu of can_shu_zu_3) {
    let [jian_ming_2, shu_zhi] = can_shu.split('=')
    can_shu_2[jian_ming_2] = shu_zhi
  }
  return can_shu_2
}

/**
 * 生成节流函数
 * @param han_shu_2 回调
 * @param yan_chi_2 延迟
 * @returns
 */
export function throttle<Args extends any[]>(han_shu_2: (...args: Args) => void | Promise<void>, yan_chi_2 = 100) {
  let ding_shi_qi_2: NodeJS.Timeout | null = null
  let nei_bu_can_shu_zu_2: Args
  return (...can_shu_zu_2: Args) => {
    nei_bu_can_shu_zu_2 = can_shu_zu_2
    if (ding_shi_qi_2) return
    ding_shi_qi_2 = setTimeout(() => {
      ding_shi_qi_2 = null
      void han_shu_2(...nei_bu_can_shu_zu_2)
    }, yan_chi_2)
  }
}

/**
 * 生成防抖函数
 * @param han_shu 回调
 * @param yan_chi 延迟
 * @returns
 */
export function debounce<Args extends any[]>(han_shu: (...args: Args) => void | Promise<void>, yan_chi = 100) {
  let ding_shi_qi: NodeJS.Timeout | null = null
  let nei_bu_can_shu_zu: Args
  return (...can_shu_zu: Args) => {
    nei_bu_can_shu_zu = can_shu_zu
    if (ding_shi_qi) clearTimeout(ding_shi_qi)
    ding_shi_qi = setTimeout(() => {
      ding_shi_qi = null
      void han_shu(...nei_bu_can_shu_zu)
    }, yan_chi)
  }
}

const wen_jian_ming_cheng_zheng_ze = /[\\/:*?#"<>|]/g
export const filterFileName = (ming_cheng: string): string => ming_cheng.replace(wen_jian_ming_cheng_zheng_ze, '')


// https://blog.csdn.net/xcxy2015/article/details/77164126#comments
/**
 *
 * @param jia
 * @param yi
 */
export const similar = (jia: string, yi: string) => {
  if (!jia || !yi) return 0
  if (jia.length > yi.length) { // 保证 a <= b
    let fan_yi = yi
    yi = jia
    jia = fan_yi
  }
  let bian_liang_al = jia.length
  let bian_liang_bl = yi.length
  let bian_liang_mp = [] // 一个表
  let suo_yin_4, ci_suo_yin, bian_liang_ai, bian_liang_lt, lin_shi // ai：字符串a的第i个字符。 lt：左上角的值。 tmp：暂存新的值。
  for (suo_yin_4 = 0; suo_yin_4 <= bian_liang_bl; suo_yin_4++) bian_liang_mp[suo_yin_4] = suo_yin_4
  for (suo_yin_4 = 1; suo_yin_4 <= bian_liang_al; suo_yin_4++) {
    bian_liang_ai = jia.charAt(suo_yin_4 - 1)
    bian_liang_lt = bian_liang_mp[0]
    bian_liang_mp[0] = bian_liang_mp[0] + 1
    for (ci_suo_yin = 1; ci_suo_yin <= bian_liang_bl; ci_suo_yin++) {
      lin_shi = Math.min(bian_liang_mp[ci_suo_yin] + 1, bian_liang_mp[ci_suo_yin - 1] + 1, bian_liang_lt + (bian_liang_ai == yi.charAt(ci_suo_yin - 1) ? 0 : 1))
      bian_liang_lt = bian_liang_mp[ci_suo_yin]
      bian_liang_mp[ci_suo_yin] = lin_shi
    }
  }
  return 1 - (bian_liang_mp[bian_liang_bl] / bian_liang_bl)
}

/**
 * 排序字符串
 * @param shu_zu_2
 * @param shu_ju
 */
export const sortInsert = <T>(shu_zu_2: Array<{ num: number, data: T }>, shu_ju: { num: number, data: T }) => {
  let jian_ming = shu_ju.num
  let zuo = 0
  let you = shu_zu_2.length - 1

  while (zuo <= you) {
    let bian_liang_middle = Math.trunc((zuo + you) / 2)
    if (jian_ming == shu_zu_2[bian_liang_middle].num) {
      zuo = bian_liang_middle
      break
    } else if (jian_ming < shu_zu_2[bian_liang_middle].num) {
      you = bian_liang_middle - 1
    } else {
      zuo = bian_liang_middle + 1
    }
  }
  while (zuo > 0) {
    if (shu_zu_2[zuo - 1].num != jian_ming) break
    zuo--
  }

  shu_zu_2.splice(zuo, 0, shu_ju)
}


export const arrPush = <T>(lie_biao_3: T[], xin_lie_biao_3: T[]) => {
  for (let suo_yin_3 = 0; suo_yin_3 * 1000 < xin_lie_biao_3.length; suo_yin_3++) {
    lie_biao_3.push(...xin_lie_biao_3.slice(suo_yin_3 * 1000, (suo_yin_3 + 1) * 1000))
  }
  return lie_biao_3
}

export const arrUnshift = <T>(lie_biao_2: T[], xin_lie_biao_2: T[]) => {
  for (let suo_yin_2 = 0; suo_yin_2 * 1000 < xin_lie_biao_2.length; suo_yin_2++) {
    lie_biao_2.splice(suo_yin_2 * 1000, 0, ...xin_lie_biao_2.slice(suo_yin_2 * 1000, (suo_yin_2 + 1) * 1000))
  }
  return lie_biao_2
}

export const arrPushByPosition = <T>(lie_biao: T[], xin_lie_biao: T[], wei_zhi: number) => {
  for (let suo_yin = 0; suo_yin * 1000 < xin_lie_biao.length; suo_yin++) {
    lie_biao.splice(wei_zhi + suo_yin * 1000, 0, ...xin_lie_biao.slice(suo_yin * 1000, (suo_yin + 1) * 1000))
  }
  return lie_biao
}


// https://stackoverflow.com/a/2450976
export const arrShuffle = <T>(shu_zu: T[]) => {
  let dang_qian_suo_yin = shu_zu.length
  let bian_liang_random_suo_yin

  // While there remain elements to shuffle.
  while (dang_qian_suo_yin != 0) {
    // Pick a remaining element.
    bian_liang_random_suo_yin = Math.floor(Math.random() * dang_qian_suo_yin)
    dang_qian_suo_yin--;

    // And swap it with the current element.
    [shu_zu[dang_qian_suo_yin], shu_zu[bian_liang_random_suo_yin]] = [
      shu_zu[bian_liang_random_suo_yin], shu_zu[dang_qian_suo_yin]]
  }

  return shu_zu
}


// export const freezeListItem = <T extends any[]>(list: T): MakeArrayItemReadOnly<T> => {
//   for (let i = 0; i < list.length; i++) {
//     Object.freeze(list[i])
//   }
//   return list
// }

export const b64DecodeUnicode = (zi_fu_chuan: string) => {
  // Going backwards: from bytestream, to percent-encoding, to original string.
  return Buffer.from(zi_fu_chuan, 'base64').toString()
}

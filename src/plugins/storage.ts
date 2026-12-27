import AsyncStorage from '@react-native-async-storage/async-storage'
import { log } from '@/utils/log'

const bu_fen_jian_ming_qian_zhui = '@___PART___'
const bu_fen_jian_ming_shu_zu_qian_zhui = '@___PART_A___'
const bu_fen_jian_ming_qian_zhui_zheng_ze = /^@___PART___/
const bu_fen_jian_ming_shu_zu_qian_zhui_zheng_ze = /^@___PART_A___/
const jian_ming_chai_fen = ','
const xian_zhi = 500000
const huan_yuan_bian_liang_journal_jian_ming = '@musicplus_restore_journal'
const xie_ru_zu = { pending: Promise.resolve() as Promise<unknown>, frozen: false }
const dui_lie_xie_ru = async <T>(dong_zuo: () => Promise<T>): Promise<T> => {
  const jie_guo = xie_ru_zu.pending.then(async() => {
    // A successful restore must restart before old in-memory state can write again.
    if (xie_ru_zu.frozen) return new Promise<T>(() => {})
    return dong_zuo()
  })
  xie_ru_zu.pending = jie_guo.catch(() => {})
  return jie_guo
}

const gou_jian_shu_ju = (jian_ming_19: string, shu_zhi_11: any, shu_ju_zu_8: Array<[string, string]>) => {
  let shu_zhi_zi_fu_chuan = JSON.stringify(shu_zhi_11)
  if (shu_zhi_zi_fu_chuan.length <= xian_zhi) {
    shu_ju_zu_8.push([jian_ming_19, shu_zhi_zi_fu_chuan])
    return
  }

  const bu_fen_jian_ming_zu_5 = []
  for (let suo_yin_3 = 0, chang_du = Math.floor(shu_zhi_zi_fu_chuan.length / xian_zhi); suo_yin_3 <= chang_du; suo_yin_3++) {
    let bu_fen_jian_ming = `${bu_fen_jian_ming_shu_zu_qian_zhui}${jian_ming_19}${suo_yin_3}`
    bu_fen_jian_ming_zu_5.push(bu_fen_jian_ming)
    shu_ju_zu_8.push([bu_fen_jian_ming, shu_zhi_zi_fu_chuan.substring(suo_yin_3 * xian_zhi, (suo_yin_3 + 1) * xian_zhi)])
  }
  shu_ju_zu_8.push([jian_ming_19, bu_fen_jian_ming_shu_zu_qian_zhui + JSON.stringify(bu_fen_jian_ming_zu_5)])
}

// 1.4.0 之前的数据分片存储方式，存在key的内容与分隔符冲突的问题
// 1.4.0 开始改用数组存储，不再使用分隔符的方式
const chu_li_huo_qu_shu_ju_jiu = async<T>(bu_fen_jian_ming_zu_4: string): Promise<T> => {
  const jian_ming_zu_7 = bu_fen_jian_ming_zu_4.replace(bu_fen_jian_ming_qian_zhui_zheng_ze, '').split(jian_ming_chai_fen)

  return AsyncStorage.multiGet(jian_ming_zu_7).then(shu_ju_zu_7 => {
    return JSON.parse(shu_ju_zu_7.map(shu_ju_2 => shu_ju_2[1]).join(''))
  })
}

const chu_li_huo_qu_shu_ju = async<T>(bu_fen_jian_ming_zu_3: string): Promise<T> => {
  if (bu_fen_jian_ming_zu_3.startsWith(bu_fen_jian_ming_qian_zhui)) return chu_li_huo_qu_shu_ju_jiu<T>(bu_fen_jian_ming_zu_3)

  const jian_ming_zu_6 = JSON.parse(bu_fen_jian_ming_zu_3.replace(bu_fen_jian_ming_shu_zu_qian_zhui_zheng_ze, '')) as string[]
  return AsyncStorage.multiGet(jian_ming_zu_6).then(shu_ju_zu_6 => {
    return JSON.parse(shu_ju_zu_6.map(shu_ju => shu_ju[1]).join(''))
  })
}

const xie_ru_shu_ju = async(jian_ming_18: string, shu_zhi_10: any) => {
  const shu_ju_zu_5: Array<[string, string]> = []
  gou_jian_shu_ju(jian_ming_18, shu_zhi_10, shu_ju_zu_5)

  try {
    await yi_chu_shu_ju_bian_liang_now(jian_ming_18)
    await AsyncStorage.multiSet(shu_ju_zu_5)
  } catch (shi_jian_11: any) {
    // saving error
    log.error('storage error[saveData]:', jian_ming_18, shi_jian_11.message)
    throw shi_jian_11
  }
}

export const getData = async<T = unknown>(jian_ming_17: string): Promise<T | null> => {
  let shu_zhi_9: string | null
  try {
    shu_zhi_9 = await AsyncStorage.getItem(jian_ming_17)
  } catch (shi_jian_10: any) {
    // error reading value
    log.error('storage error[getData]:', jian_ming_17, shi_jian_10.message)
    throw shi_jian_10
  }
  if (shu_zhi_9 && (bu_fen_jian_ming_qian_zhui_zheng_ze.test(shu_zhi_9) || bu_fen_jian_ming_shu_zu_qian_zhui_zheng_ze.test(shu_zhi_9))) {
    return chu_li_huo_qu_shu_ju<T>(shu_zhi_9)
  } else if (shu_zhi_9 == null) return shu_zhi_9
  return JSON.parse(shu_zhi_9)
}

const yi_chu_shu_ju_bian_liang_now = async(jian_ming_16: string) => {
  let shu_zhi_8: string | null
  try {
    shu_zhi_8 = await AsyncStorage.getItem(jian_ming_16)
  } catch (shi_jian_9: any) {
    // error reading value
    log.error('storage error[removeData]:', jian_ming_16, shi_jian_9.message)
    throw shi_jian_9
  }
  if (shu_zhi_8) {
    if (bu_fen_jian_ming_qian_zhui_zheng_ze.test(shu_zhi_8)) {
      let bu_fen_jian_ming_zu_2 = shu_zhi_8.replace(bu_fen_jian_ming_qian_zhui_zheng_ze, '').split(jian_ming_chai_fen)
      bu_fen_jian_ming_zu_2.push(jian_ming_16)
      try {
        await AsyncStorage.multiRemove(bu_fen_jian_ming_zu_2)
      } catch (shi_jian_8: any) {
        // remove error
        log.error('storage error[removeData]:', jian_ming_16, shi_jian_8.message)
        throw shi_jian_8
      }
      return
    } else if (bu_fen_jian_ming_shu_zu_qian_zhui_zheng_ze.test(shu_zhi_8)) {
      let bu_fen_jian_ming_zu = JSON.parse(shu_zhi_8.replace(bu_fen_jian_ming_shu_zu_qian_zhui_zheng_ze, '')) as string[]
      bu_fen_jian_ming_zu.push(jian_ming_16)
      try {
        await AsyncStorage.multiRemove(bu_fen_jian_ming_zu)
      } catch (shi_jian_7: any) {
        // remove error
        log.error('storage error[removeData]:', jian_ming_16, shi_jian_7.message)
        throw shi_jian_7
      }
      return
    }
  }

  try {
    await AsyncStorage.removeItem(jian_ming_16)
  } catch (shi_jian_6: any) {
    // remove error
    log.error('storage error[removeData]:', jian_ming_16, shi_jian_6.message)
    throw shi_jian_6
  }
}

export const getAllKeys = async() => {
  let jian_ming_zu_5
  try {
    jian_ming_zu_5 = await AsyncStorage.getAllKeys()
  } catch (shi_jian_5: any) {
    // read key error
    log.error('storage error[getAllKeys]:', shi_jian_5.message)
    throw shi_jian_5
  }

  return jian_ming_zu_5
}


export const getDataMultiple = async<T extends readonly string[]>(jian_ming_zu_4: T) => {
  type RawData = { [K in keyof T]: [T[K], string | null] }
  let shu_ju_zu_4: RawData
  try {
    shu_ju_zu_4 = await AsyncStorage.multiGet(jian_ming_zu_4) as RawData
  } catch (shi_jian_4: any) {
    // read error
    log.error('storage error[getDataMultiple]:', shi_jian_4.message)
    throw shi_jian_4
  }
  const cheng_nuo_zu: Array<Promise<ReadonlyArray<[unknown | null]>>> = []
  for (const [, shu_zhi_7] of shu_ju_zu_4) {
    if (shu_zhi_7 && (bu_fen_jian_ming_qian_zhui_zheng_ze.test(shu_zhi_7) || bu_fen_jian_ming_shu_zu_qian_zhui_zheng_ze.test(shu_zhi_7))) {
      cheng_nuo_zu.push(chu_li_huo_qu_shu_ju(shu_zhi_7))
    } else {
      // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
      cheng_nuo_zu.push(Promise.resolve(shu_zhi_7 ? JSON.parse(shu_zhi_7) : shu_zhi_7))
    }
  }
  return Promise.all(cheng_nuo_zu).then(shu_zhi_zu => {
    return shu_ju_zu_4.map(([jian_ming_15], suo_yin_2) => ([jian_ming_15, shu_zhi_zu[suo_yin_2]])) as { [K in keyof T]: [T[K], unknown] }
  })
}

const xie_ru_shu_ju_bian_liang_multiple = async(shu_ju_zu_3: Array<[string, any]>) => {
  const quan_bu_shu_ju: Array<[string, string]> = []
  for (const [jian_ming_14, shu_zhi_6] of shu_ju_zu_3) {
    gou_jian_shu_ju(jian_ming_14, shu_zhi_6, quan_bu_shu_ju)
  }
  try {
    await yi_chu_shu_ju_bian_liang_multiple_bian_liang_now(shu_ju_zu_3.map(jian_ming_13 => jian_ming_13[0]))
    await AsyncStorage.multiSet(quan_bu_shu_ju)
  } catch (shi_jian_3: any) {
    // save error
    log.error('storage error[saveDataMultiple]:', shi_jian_3.message)
    throw shi_jian_3
  }
}


const yi_chu_shu_ju_bian_liang_multiple_bian_liang_now = async(jian_ming_zu_3: string[]) => {
  if (!jian_ming_zu_3.length) return
  const shu_ju_zu_2 = await AsyncStorage.multiGet(jian_ming_zu_3)
  let quan_bu_jian_ming_zu = []
  for (const [jian_ming_12, shu_zhi_5] of shu_ju_zu_2) {
    quan_bu_jian_ming_zu.push(jian_ming_12)
    if (shu_zhi_5) {
      if (bu_fen_jian_ming_qian_zhui_zheng_ze.test(shu_zhi_5)) {
        quan_bu_jian_ming_zu.push(...shu_zhi_5.replace(bu_fen_jian_ming_qian_zhui_zheng_ze, '').split(jian_ming_chai_fen))
      } else if (bu_fen_jian_ming_shu_zu_qian_zhui_zheng_ze.test(shu_zhi_5)) {
        quan_bu_jian_ming_zu.push(...JSON.parse(shu_zhi_5.replace(bu_fen_jian_ming_shu_zu_qian_zhui_zheng_ze, '')) as string[])
      }
    }
  }
  try {
    await AsyncStorage.multiRemove(quan_bu_jian_ming_zu)
  } catch (shi_jian_2: any) {
    // remove error
    log.error('storage error[removeDataMultiple]:', shi_jian_2.message)
    throw shi_jian_2
  }
}

const qing_kong_quan_bu_bian_liang_now = async() => {
  try {
    await AsyncStorage.clear()
  } catch (shi_jian: any) {
    // clear error
    log.error('storage error[clearAll]:', shi_jian.message)
    throw shi_jian
  }
}

export const saveData = async(jian_ming_11: string, shu_zhi_4: any) => dui_lie_xie_ru(async() => xie_ru_shu_ju(jian_ming_11, shu_zhi_4))
export const removeData = async(jian_ming_10: string) => dui_lie_xie_ru(async() => yi_chu_shu_ju_bian_liang_now(jian_ming_10))
export const saveDataMultiple = async(shu_ju_zu: Array<[string, any]>) => dui_lie_xie_ru(async() => xie_ru_shu_ju_bian_liang_multiple(shu_ju_zu))
export const removeDataMultiple = async(jian_ming_zu_2: string[]) => dui_lie_xie_ru(async() => yi_chu_shu_ju_bian_liang_multiple_bian_liang_now(jian_ming_zu_2))
export const clearAll = async() => dui_lie_xie_ru(qing_kong_quan_bu_bian_liang_now)

export const getLogicalStorageSnapshot = async(bian_liang_include_2: (key: string) => boolean) => dui_lie_xie_ru(async() => {
  const jian_ming_zu = (await getAllKeys()).filter(jian_ming_9 => !jian_ming_9.startsWith(bu_fen_jian_ming_qian_zhui) && !jian_ming_9.startsWith(bu_fen_jian_ming_shu_zu_qian_zhui) && bian_liang_include_2(jian_ming_9)).sort()
  return getDataMultiple(jian_ming_zu)
})

interface RestoreJournal { before: Array<[string, string]>, replacementKeys: string[] }
const bian_liang_rollback_huan_yuan = async(bian_liang_journal_3: RestoreJournal) => {
  if (!Array.isArray(bian_liang_journal_3.before) || !Array.isArray(bian_liang_journal_3.replacementKeys)) throw new Error('恢复日志损坏')
  if (bian_liang_journal_3.replacementKeys.length) await AsyncStorage.multiRemove(bian_liang_journal_3.replacementKeys)
  if (bian_liang_journal_3.before.length) await AsyncStorage.multiSet(bian_liang_journal_3.before)
  await yi_chu_shu_ju_bian_liang_now(huan_yuan_bian_liang_journal_jian_ming)
}

// Run before any startup reads. An interrupted restore returns to the previous snapshot.
export const recoverPendingStorageRestore = async() => dui_lie_xie_ru(async() => {
  const bian_liang_journal_2 = await getData<RestoreJournal>(huan_yuan_bian_liang_journal_jian_ming)
  if (bian_liang_journal_2) await bian_liang_rollback_huan_yuan(bian_liang_journal_2)
})

export const replaceStorageSnapshot = async(ji_lu_zu: Array<[string, unknown]>, bian_liang_include: (key: string) => boolean) => dui_lie_xie_ru(async() => {
  const dang_qian_jian_ming_zu = (await getAllKeys()).filter(jian_ming_8 => !jian_ming_8.startsWith(bu_fen_jian_ming_qian_zhui) && !jian_ming_8.startsWith(bu_fen_jian_ming_shu_zu_qian_zhui) && bian_liang_include(jian_ming_8))
  if (new Set(ji_lu_zu.map(([jian_ming_7]) => jian_ming_7)).size != ji_lu_zu.length || ji_lu_zu.some(([jian_ming_6]) => !bian_liang_include(jian_ming_6))) throw new Error('备份包含无效或重复的数据键')
  const bian_liang_encoded: Array<[string, string]> = []
  for (const [jian_ming_5, shu_zhi_3] of ji_lu_zu) gou_jian_shu_ju(jian_ming_5, shu_zhi_3, bian_liang_encoded)
  const jiu_yuan_shi = await AsyncStorage.multiGet(await getAllKeys())
  const bian_liang_affected = new Set(dang_qian_jian_ming_zu)
  for (const [jian_ming_4, shu_zhi_2] of jiu_yuan_shi) {
    if (!bian_liang_affected.has(jian_ming_4) || !shu_zhi_2) continue
    if (shu_zhi_2.startsWith(bu_fen_jian_ming_shu_zu_qian_zhui)) for (const bu_fen_2 of JSON.parse(shu_zhi_2.slice(bu_fen_jian_ming_shu_zu_qian_zhui.length)) as string[]) bian_liang_affected.add(bu_fen_2)
    else if (shu_zhi_2.startsWith(bu_fen_jian_ming_qian_zhui)) for (const bu_fen of shu_zhi_2.slice(bu_fen_jian_ming_qian_zhui.length).split(jian_ming_chai_fen)) bian_liang_affected.add(bu_fen)
  }
  const bian_liang_journal: RestoreJournal = {
    before: jiu_yuan_shi.filter((bian_liang_pair): bian_liang_pair is [string, string] => bian_liang_affected.has(bian_liang_pair[0]) && bian_liang_pair[1] != null),
    replacementKeys: bian_liang_encoded.map(([jian_ming_3]) => jian_ming_3),
  }
  await xie_ru_shu_ju(huan_yuan_bian_liang_journal_jian_ming, bian_liang_journal)
  try {
    if (bian_liang_affected.size) await AsyncStorage.multiRemove([...bian_liang_affected])
    if (bian_liang_encoded.length) await AsyncStorage.multiSet(bian_liang_encoded)
    const bian_liang_verified = await AsyncStorage.multiGet(bian_liang_encoded.map(([jian_ming_2]) => jian_ming_2))
    if (bian_liang_verified.some(([jian_ming, shu_zhi], suo_yin) => jian_ming != bian_liang_encoded[suo_yin][0] || shu_zhi != bian_liang_encoded[suo_yin][1])) throw new Error('恢复数据校验失败')
    await yi_chu_shu_ju_bian_liang_now(huan_yuan_bian_liang_journal_jian_ming)
    xie_ru_zu.frozen = true
  } catch (cuo_wu) {
    try { await bian_liang_rollback_huan_yuan(bian_liang_journal) } catch {
      xie_ru_zu.frozen = true
      const bian_liang_recovery_cuo_wu = new Error('恢复失败，旧数据恢复尚未完成；重新打开软件会再次尝试恢复旧数据')
      bian_liang_recovery_cuo_wu.name = 'StorageRestoreRecoveryError'
      throw bian_liang_recovery_cuo_wu
    }
    throw cuo_wu
  }
})

import { request, generateRsaKey } from './utils'
import { getSyncAuthKey, setSyncAuthKey } from '../data'
import log from '../log'
import { aesDecrypt, aesEncrypt, rsaDecrypt } from '../utils'
import { getDeviceName } from '@/utils/nativeModules/utils'
import { toMD5 } from '@/utils/tools'
import { SYNC_CODE } from '../constants'

const bian_liang_hello = async(di_zhi_xin_xi_6: LX.Sync.UrlInfo) => request(`${di_zhi_xin_xi_6.httpProtocol}//${di_zhi_xin_xi_6.hostPath}/hello`)
  .then(({ text: wen_ben_4 }) => {
    if (wen_ben_4 == SYNC_CODE.helloMsg) return true
    if (wen_ben_4.startsWith('Hello~::^-^::')) {
      const ban_ben_zheng_ze = /v(\d+)/
      let jie_guo = ban_ben_zheng_ze.exec(wen_ben_4)?.[1]
      if (jie_guo != null) {
        const bian_liang_serv_ban_ben = parseInt(jie_guo)
        const ben_di_ban_ben = parseInt(ban_ben_zheng_ze.exec(SYNC_CODE.helloMsg)![1])
        if (bian_liang_serv_ban_ben > ben_di_ban_ben) throw new Error(SYNC_CODE.highServiceVersion)
        else if (bian_liang_serv_ban_ben < ben_di_ban_ben) throw new Error(SYNC_CODE.lowServiceVersion)
      }
    }
    return false
  })
  .catch((cuo_wu_4: any) => {
    log.error('[auth] hello', cuo_wu_4.message)
    console.log(cuo_wu_4)
    return false
  })

const huo_qu_fu_wu_duan_biao_shi = async(di_zhi_xin_xi_5: LX.Sync.UrlInfo) => request(`${di_zhi_xin_xi_5.httpProtocol}//${di_zhi_xin_xi_5.hostPath}/id`)
  .then(({ text: wen_ben_3 }) => {
    if (!wen_ben_3.startsWith(SYNC_CODE.idPrefix)) return ''
    return wen_ben_3.replace(SYNC_CODE.idPrefix, '')
  })
  .catch((cuo_wu_3: any) => {
    log.error('[auth] getServerId', cuo_wu_3.message)
    console.log(cuo_wu_3)
    throw cuo_wu_3
  })

const dai_ma_ren_zheng = async(di_zhi_xin_xi_4: LX.Sync.UrlInfo, fu_wu_duan_biao_shi_3: string, ren_zheng_dai_ma_3: string) => {
  let jian_ming = toMD5(ren_zheng_dai_ma_3).substring(0, 16)
  // const iv = Buffer.from(key.split('').reverse().join('')).toString('base64')
  jian_ming = Buffer.from(jian_ming).toString('base64')
  let { publicKey: bian_liang_public_jian_ming, privateKey: bian_liang_private_jian_ming } = await generateRsaKey()
  bian_liang_public_jian_ming = bian_liang_public_jian_ming.replace(/\n/g, '')
    .replace('-----BEGIN PUBLIC KEY-----', '')
    .replace('-----END PUBLIC KEY-----', '')
  const xiao_xi_4 = aesEncrypt(`${SYNC_CODE.authMsg}\n${bian_liang_public_jian_ming}\n${await getDeviceName()}\nlx_music_mobile`, jian_ming)
  // console.log(msg, key)
  return request(`${di_zhi_xin_xi_4.httpProtocol}//${di_zhi_xin_xi_4.hostPath}/ah`, { headers: { m: xiao_xi_4 } }).then(async({ text: wen_ben_2, code: dai_ma_2 }) => {
    // console.log(text)
    switch (wen_ben_2) {
      case SYNC_CODE.msgBlockedIp:
        throw new Error(SYNC_CODE.msgBlockedIp)
      case SYNC_CODE.authFailed:
        throw new Error(SYNC_CODE.authFailed)
      default:
        if (dai_ma_2 != 200) throw new Error(SYNC_CODE.authFailed)
    }
    let xiao_xi_3
    try {
      xiao_xi_3 = rsaDecrypt(Buffer.from(wen_ben_2, 'base64'), bian_liang_private_jian_ming).toString()
    } catch (cuo_wu_2: any) {
      log.error('[auth] codeAuth decryptMsg error', cuo_wu_2.message)
      throw new Error(SYNC_CODE.authFailed)
    }
    // console.log(msg)
    if (!xiao_xi_3) return Promise.reject(new Error(SYNC_CODE.authFailed))
    const xin_xi = JSON.parse(xiao_xi_3) as LX.Sync.KeyInfo
    void setSyncAuthKey(fu_wu_duan_biao_shi_3, xin_xi)
    return xin_xi
  })
}

const jian_ming_ren_zheng = async(di_zhi_xin_xi_3: LX.Sync.UrlInfo, jian_ming_xin_xi_2: LX.Sync.KeyInfo) => {
  const xiao_xi_2 = aesEncrypt(SYNC_CODE.authMsg + await getDeviceName(), jian_ming_xin_xi_2.key)
  return request(`${di_zhi_xin_xi_3.httpProtocol}//${di_zhi_xin_xi_3.hostPath}/ah`, { headers: { i: jian_ming_xin_xi_2.clientId, m: xiao_xi_2 } }).then(async({ text: wen_ben, code: dai_ma }) => {
    if (dai_ma != 200) throw new Error(SYNC_CODE.authFailed)

    let xiao_xi
    try {
      xiao_xi = aesDecrypt(wen_ben, jian_ming_xin_xi_2.key)
    } catch (cuo_wu: any) {
      log.error('[auth] keyAuth decryptMsg error', cuo_wu.message)
      throw new Error(SYNC_CODE.authFailed)
    }
    if (xiao_xi != SYNC_CODE.helloMsg) return Promise.reject(new Error(SYNC_CODE.authFailed))
  })
}

const ren_zheng = async(di_zhi_xin_xi_2: LX.Sync.UrlInfo, fu_wu_duan_biao_shi_2: string, ren_zheng_dai_ma_2?: string) => {
  if (ren_zheng_dai_ma_2) return dai_ma_ren_zheng(di_zhi_xin_xi_2, fu_wu_duan_biao_shi_2, ren_zheng_dai_ma_2)
  const jian_ming_xin_xi = await getSyncAuthKey(fu_wu_duan_biao_shi_2)
  if (!jian_ming_xin_xi) throw new Error(SYNC_CODE.missingAuthCode)
  await jian_ming_ren_zheng(di_zhi_xin_xi_2, jian_ming_xin_xi)
  return jian_ming_xin_xi
}

export default async(di_zhi_xin_xi: LX.Sync.UrlInfo, ren_zheng_dai_ma?: string) => {
  console.log('connect: ', di_zhi_xin_xi.href, ren_zheng_dai_ma)
  console.log(`${di_zhi_xin_xi.httpProtocol}//${di_zhi_xin_xi.hostPath}/hello`)
  if (!await bian_liang_hello(di_zhi_xin_xi)) throw new Error(SYNC_CODE.connectServiceFailed)
  const fu_wu_duan_biao_shi = await huo_qu_fu_wu_duan_biao_shi(di_zhi_xin_xi)
  if (!fu_wu_duan_biao_shi) throw new Error(SYNC_CODE.getServiceIdFailed)
  return ren_zheng(di_zhi_xin_xi, fu_wu_duan_biao_shi, ren_zheng_dai_ma)
}

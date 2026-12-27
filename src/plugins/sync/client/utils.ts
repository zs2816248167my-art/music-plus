// import { generateKeyPair } from 'crypto'
import { gzipString, unGzipString } from '@/utils/fs'
import BackgroundTimer from 'react-native-background-timer'

export const request = async(di_zhi: string, { timeout: chao_shi = 10000, ...xuan_xiang }: RequestInit & { timeout?: number } = {}) => {
  const bian_liang_controller = new AbortController()
  let biao_shi: number | null = BackgroundTimer.setTimeout(() => {
    biao_shi = null
    bian_liang_controller.abort()
  }, chao_shi)
  return fetch(di_zhi, {
    ...xuan_xiang,
    signal: bian_liang_controller.signal,
  // eslint-disable-next-line @typescript-eslint/promise-function-async
  }).then(async(xiang_ying) => {
    const wen_ben = await xiang_ying.text()
    return {
      text: wen_ben,
      code: xiang_ying.status,
    }
  }).catch(cuo_wu => {
    // console.log(err, err.code, err.message)
    throw cuo_wu
  }).finally(() => {
    if (biao_shi == null) return
    BackgroundTimer.clearTimeout(biao_shi)
  })
}


// export const aesEncrypt = (text: string, key: string, iv: string) => {
//   const cipher = createCipheriv('aes-128-cbc', Buffer.from(key, 'base64'), Buffer.from(iv, 'base64'))
//   return Buffer.concat([cipher.update(Buffer.from(text)), cipher.final()]).toString('base64')
// }

// export const aesDecrypt = (text: string, key: string, iv: string) => {
//   const decipher = createDecipheriv('aes-128-cbc', Buffer.from(key, 'base64'), Buffer.from(iv, 'base64'))
//   return Buffer.concat([decipher.update(Buffer.from(text, 'base64')), decipher.final()]).toString()
// }

export { generateRsaKey } from '@/utils/nativeModules/crypto'
// export const generateRsaKey = async() => new Promise<{ publicKey: string, privateKey: string }>((resolve, reject) => {
//   generateKeyPair(
//     'rsa',
//     {
//       modulusLength: 2048, // It holds a number. It is the key size in bits and is applicable for RSA, and DSA algorithm only.
//       publicKeyEncoding: {
//         type: 'spki', // Note the type is pkcs1 not spki
//         format: 'pem',
//       },
//       privateKeyEncoding: {
//         type: 'pkcs8', // Note again the type is set to pkcs1
//         format: 'pem',
//         // cipher: "aes-256-cbc", //Optional
//         // passphrase: "", //Optional
//       },
//     },
//     (err, publicKey, privateKey) => {
//       if (err) {
//         reject(err)
//         return
//       }
//       resolve({
//         publicKey,
//         privateKey,
//       })
//     },
//   )
// })


export const encryptMsg = async(jian_ming_xin_xi_2: LX.Sync.KeyInfo, xiao_xi: string): Promise<string> => {
  return xiao_xi.length > 1024
    ? 'cg_' + await gzipString(xiao_xi)
    : xiao_xi
  // if (!keyInfo) return ''
  // return aesEncrypt(msg, keyInfo.key, keyInfo.iv)
}

export const decryptMsg = async(jian_ming_xin_xi: LX.Sync.KeyInfo, bian_liang_en_xiao_xi: string): Promise<string> => {
  return bian_liang_en_xiao_xi.substring(0, 3) == 'cg_'
    ? unGzipString(bian_liang_en_xiao_xi.replace('cg_', ''))
    : bian_liang_en_xiao_xi
  // if (!keyInfo) return ''
  // let msg = ''
  // try {
  //   msg = aesDecrypt(enMsg, keyInfo.key, keyInfo.iv)
  // } catch (err) {
  //   console.log(err)
  // }
  // return msg
}


export const parseUrl = (lian_jie: string): LX.Sync.UrlInfo => {
  // const url = new URL(host)
  // console.log(host)
  // let hostPath = url.host + url.pathname
  // let href = url.href
  if (lian_jie.endsWith('/')) lian_jie = lian_jie.replace(/\/$/, '')
  // if (href.endsWith('/')) href = href.replace(/\/$/, '')
  const bian_liang_http_bian_liang_protocol = /^https:/.test(lian_jie) ? 'https:' : 'http:'

  console.log({
    wsProtocol: bian_liang_http_bian_liang_protocol == 'https:' ? 'wss:' : 'ws:',
    httpProtocol: bian_liang_http_bian_liang_protocol,
    hostPath: lian_jie.replace(bian_liang_http_bian_liang_protocol + '//', ''),
    href: lian_jie,
  })

  return {
    wsProtocol: bian_liang_http_bian_liang_protocol == 'https:' ? 'wss:' : 'ws:',
    httpProtocol: bian_liang_http_bian_liang_protocol,
    hostPath: lian_jie.replace(bian_liang_http_bian_liang_protocol + '//', ''),
    href: lian_jie,
  }
}


export const sendStatus = (zhuang_tai: LX.Sync.Status) => {
  // syncLog.log(JSON.stringify(status))
}

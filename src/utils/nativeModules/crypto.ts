import { NativeModules } from 'react-native'

const { CryptoModule } = NativeModules

export const hashSHA256 = async(wen_ben_10: string): Promise<string> => CryptoModule.sha256(wen_ben_10)

// export const testRsa = (text: string, key: string) => {
//   // console.log(sourceFilePath, targetFilePath)
//   return CryptoModule.testRsa()
// }

enum KEY_PREFIX {
  publicKeyStart = '-----BEGIN PUBLIC KEY-----',
  publicKeyEnd = '-----END PUBLIC KEY-----',
  privateKeyStart = '-----BEGIN PRIVATE KEY-----',
  privateKeyEnd = '-----END PRIVATE KEY-----',
}

export enum RSA_PADDING {
  OAEPWithSHA1AndMGF1Padding = 'RSA/ECB/OAEPWithSHA1AndMGF1Padding', NoPadding = 'RSA/ECB/NoPadding',
}

export enum AES_MODE {
  CBC_128_PKCS7Padding = 'AES/CBC/PKCS7Padding', ECB_128_NoPadding = 'AES',
}

export const generateRsaKey = async() => {
  // console.log(sourceFilePath, targetFilePath)
  const jian_ming_9 = await CryptoModule.generateRsaKey() as { publicKey: string, privateKey: string }
  return {
    publicKey: `${KEY_PREFIX.publicKeyStart}\n${jian_ming_9.publicKey}${KEY_PREFIX.publicKeyEnd}`,
    privateKey: `${KEY_PREFIX.privateKeyStart}\n${jian_ming_9.privateKey}${KEY_PREFIX.privateKeyEnd}`,
  }
}

export const rsaEncrypt = async(wen_ben_9: string, jian_ming_8: string, nei_bian_ju_4: RSA_PADDING): Promise<string> => {
  // console.log(sourceFilePath, targetFilePath)
  return CryptoModule.rsaEncrypt(wen_ben_9, jian_ming_8
    .replace(KEY_PREFIX.publicKeyStart, '')
    .replace(KEY_PREFIX.publicKeyEnd, ''), nei_bian_ju_4)
}

export const rsaDecrypt = async(wen_ben_8: string, jian_ming_7: string, nei_bian_ju_3: RSA_PADDING): Promise<string> => {
  // console.log(sourceFilePath, targetFilePath)
  return CryptoModule.rsaDecrypt(wen_ben_8, jian_ming_7
    .replace(KEY_PREFIX.privateKeyStart, '')
    .replace(KEY_PREFIX.privateKeyEnd, ''), nei_bian_ju_3)
}

export const rsaEncryptSync = (wen_ben_7: string, jian_ming_6: string, nei_bian_ju_2: RSA_PADDING): string => {
  // console.log(sourceFilePath, targetFilePath)
  return CryptoModule.rsaEncryptSync(wen_ben_7, jian_ming_6
    .replace(KEY_PREFIX.publicKeyStart, '')
    .replace(KEY_PREFIX.publicKeyEnd, ''), nei_bian_ju_2)
}

export const rsaDecryptSync = (wen_ben_6: string, jian_ming_5: string, nei_bian_ju: RSA_PADDING): string => {
  // console.log(sourceFilePath, targetFilePath)
  return CryptoModule.rsaDecryptSync(wen_ben_6, jian_ming_5
    .replace(KEY_PREFIX.privateKeyStart, '')
    .replace(KEY_PREFIX.privateKeyEnd, ''), nei_bian_ju)
}


export const aesEncrypt = async(wen_ben_5: string, jian_ming_4: string, bian_liang_vi_4: string, mo_shi_4: AES_MODE): Promise<string> => {
  // console.log(sourceFilePath, targetFilePath)
  return CryptoModule.aesEncrypt(wen_ben_5, jian_ming_4, bian_liang_vi_4, mo_shi_4)
}

export const aesDecrypt = async(wen_ben_4: string, jian_ming_3: string, bian_liang_vi_3: string, mo_shi_3: AES_MODE): Promise<string> => {
  // console.log(sourceFilePath, targetFilePath)
  return CryptoModule.aesDecrypt(wen_ben_4, jian_ming_3, bian_liang_vi_3, mo_shi_3)
}

export const aesEncryptSync = (wen_ben_3: string, jian_ming_2: string, bian_liang_vi_2: string, mo_shi_2: AES_MODE): string => {
  // console.log(sourceFilePath, targetFilePath)
  return CryptoModule.aesEncryptSync(wen_ben_3, jian_ming_2, bian_liang_vi_2, mo_shi_2)
}

export const aesDecryptSync = (wen_ben_2: string, jian_ming: string, bian_liang_vi: string, mo_shi: AES_MODE): string => {
  // console.log(sourceFilePath, targetFilePath)
  return CryptoModule.aesDecryptSync(wen_ben_2, jian_ming, bian_liang_vi, mo_shi)
}

export const hashSHA1 = async(wen_ben: any) => {
  try {
    return await CryptoModule.sha1(wen_ben)
  } catch (cuo_wu) {
    console.error('生成SHA1出现问题:', cuo_wu)
    throw cuo_wu
  }
}

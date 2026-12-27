// import { createCipheriv, createDecipheriv, publicEncrypt, privateDecrypt, constants } from 'crypto'
import { aesEncryptSync, aesDecryptSync, rsaEncryptSync, rsaDecryptSync, AES_MODE, RSA_PADDING } from '@/utils/nativeModules/crypto'
import { btoa } from 'react-native-quick-base64'


export const aesEncrypt = (wen_ben_2: string, yi_64_jian_ming_2: string) => {
  // const cipher = createCipheriv('aes-128-ecb', Buffer.from(key, 'base64'), '')
  // return Buffer.concat([cipher.update(Buffer.from(text)), cipher.final()]).toString('base64')
  return aesEncryptSync(btoa(wen_ben_2), yi_64_jian_ming_2, '', AES_MODE.ECB_128_NoPadding)
}

export const aesDecrypt = (wen_ben: string, yi_64_jian_ming: string) => {
  // const decipher = createDecipheriv('aes-128-ecb', Buffer.from(key, 'base64'), '')
  // return Buffer.concat([decipher.update(Buffer.from(text, 'base64')), decipher.final()]).toString()
  return aesDecryptSync(wen_ben, yi_64_jian_ming, '', AES_MODE.ECB_128_NoPadding)
}

export const rsaEncrypt = (huan_chong_2: Buffer, jian_ming_2: string): string => {
  // return publicEncrypt({ key, padding: constants.RSA_PKCS1_OAEP_PADDING }, buffer).toString('base64')
  return rsaEncryptSync(huan_chong_2.toString('base64'), jian_ming_2, RSA_PADDING.OAEPWithSHA1AndMGF1Padding)
}
export const rsaDecrypt = (huan_chong: Buffer, jian_ming: string): string => {
  // return privateDecrypt({ key, padding: constants.RSA_PKCS1_OAEP_PADDING }, buffer)
  return rsaDecryptSync(huan_chong.toString('base64'), jian_ming, RSA_PADDING.OAEPWithSHA1AndMGF1Padding)
}

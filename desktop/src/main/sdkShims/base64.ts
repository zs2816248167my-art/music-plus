// Base64 编解码垫片，供桌面端主进程音乐 SDK 使用
export const btoa = (yuan_shi_wen_ben: string): string =>
  Buffer.from(String(yuan_shi_wen_ben), 'utf8').toString('base64')

export const atob = (bian_ma_wen_ben: string): string =>
  Buffer.from(String(bian_ma_wen_ben), 'base64').toString('utf8')

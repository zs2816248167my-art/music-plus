const { inflate: bian_liang_inflate } = require('pako')

const chu_li_bian_liang_inflate = shu_ju => new Promise((resolve, reject) => {
  resolve(Buffer.from(bian_liang_inflate(shu_ju)))
})

const huan_chong_jian_ming = Buffer.from('yeelion')
const huan_chong_jian_ming_chang_du = huan_chong_jian_ming.length

const jie_ma_ge_ci = async(yuan_shi_shu_ju, shi_fou_huo_qu_bian_liang_lyricx_2) => {
  const huan_chong = Buffer.isBuffer(yuan_shi_shu_ju) ? yuan_shi_shu_ju : Buffer.from(yuan_shi_shu_ju)
  if (huan_chong.toString('utf8', 0, 10).toLowerCase() !== 'tp=content') return ''
  const ge_ci_shu_ju = await chu_li_bian_liang_inflate(huan_chong.subarray(huan_chong.indexOf('\r\n\r\n') + 4))
  if (!shi_fou_huo_qu_bian_liang_lyricx_2) return ge_ci_shu_ju.toString('utf8')
  const buf_str = Buffer.from(ge_ci_shu_ju.toString(), 'base64')
  const buf_str_len = buf_str.length
  const shu_chu = new Uint8Array(buf_str_len)
  let suo_yin = 0
  while (suo_yin < buf_str_len) {
    let ci_suo_yin = 0
    while (ci_suo_yin < huan_chong_jian_ming_chang_du && suo_yin < buf_str_len) {
      shu_chu[suo_yin] = buf_str[suo_yin] ^ huan_chong_jian_ming[ci_suo_yin]
      suo_yin++
      ci_suo_yin++
    }
  }

  return Buffer.from(shu_chu).toString('utf8')
}
export default async({ lrcBuffer: ge_ci_huan_chong, isGetLyricx: shi_fou_huo_qu_bian_liang_lyricx }) => {
  const ge_ci = await jie_ma_ge_ci(ge_ci_huan_chong, shi_fou_huo_qu_bian_liang_lyricx)
  return ge_ci
}


// const key = 'karakal@123Qcomyidongtiantianhaoting'
const bian_liang_delta = 2654435769n
const zui_xiao_chang_du = 32
// const SPECIAL_CHAR = '0'
const jian_ming_shu_zu = [
  27303562373562475n,
  18014862372307051n,
  22799692160172081n,
  34058940340699235n,
  30962724186095721n,
  27303523720101991n,
  27303523720101998n,
  31244139033526382n,
  28992395054481524n,
]


const bian_liang_tea_jie_mi = (shu_ju_4, jian_ming) => {
  const chang_du_3 = shu_ju_4.length
  const chang_du_bian_liang_bitint = BigInt(chang_du_3)
  if (chang_du_3 >= 1) {
    // let j = data[data.length - 1];
    let ci_suo_yin_2 = shu_ju_4[0]
    let ci_suo_yin_3 = mu_biao_chang((6n + (52n / chang_du_bian_liang_bitint)) * bian_liang_delta)
    while (true) {
      let ci_suo_yin_4 = ci_suo_yin_3
      if (ci_suo_yin_4 == 0n) break
      let ci_suo_yin_5 = mu_biao_chang(3n & mu_biao_chang(ci_suo_yin_4 >> 2n))
      let ci_suo_yin_6 = chang_du_bian_liang_bitint
      while (true) {
        ci_suo_yin_6--
        if (ci_suo_yin_6 > 0n) {
          let ci_suo_yin_7 = shu_ju_4[(ci_suo_yin_6 - 1n)]
          let suo_yin_3 = ci_suo_yin_6
          ci_suo_yin_2 = mu_biao_chang(shu_ju_4[suo_yin_3] - (mu_biao_chang(mu_biao_chang(ci_suo_yin_2 ^ ci_suo_yin_4) + mu_biao_chang(ci_suo_yin_7 ^ jian_ming[mu_biao_chang(mu_biao_chang(3n & ci_suo_yin_6) ^ ci_suo_yin_5)])) ^ mu_biao_chang(mu_biao_chang(mu_biao_chang(ci_suo_yin_7 >> 5n) ^ mu_biao_chang(ci_suo_yin_2 << 2n)) + mu_biao_chang(mu_biao_chang(ci_suo_yin_2 >> 3n) ^ mu_biao_chang(ci_suo_yin_7 << 4n)))))
          shu_ju_4[suo_yin_3] = ci_suo_yin_2
        } else break
      }
      let ci_suo_yin_8 = shu_ju_4[chang_du_bian_liang_bitint - 1n]
      ci_suo_yin_2 = mu_biao_chang(shu_ju_4[0n] - mu_biao_chang(mu_biao_chang(mu_biao_chang(jian_ming[mu_biao_chang(mu_biao_chang(ci_suo_yin_6 & 3n) ^ ci_suo_yin_5)] ^ ci_suo_yin_8) + mu_biao_chang(ci_suo_yin_2 ^ ci_suo_yin_4)) ^ mu_biao_chang(mu_biao_chang(mu_biao_chang(ci_suo_yin_8 >> 5n) ^ mu_biao_chang(ci_suo_yin_2 << 2n)) + mu_biao_chang(mu_biao_chang(ci_suo_yin_2 >> 3n) ^ mu_biao_chang(ci_suo_yin_8 << 4n)))))
      shu_ju_4[0] = ci_suo_yin_2
      ci_suo_yin_3 = mu_biao_chang(ci_suo_yin_4 - bian_liang_delta)
    }
  }
  return shu_ju_4
}

const chang_shu_zu_mu_biao_zi_fu_chuan = (shu_ju_3) => {
  const shu_zu_lie_biao = []
  for (const ci_suo_yin of shu_ju_3) shu_zu_lie_biao.push(chang_mu_biao_zi_jie(ci_suo_yin).toString('utf16le'))
  return shu_zu_lie_biao.join('')
}

// https://stackoverflow.com/a/29132118
const chang_mu_biao_zi_jie = (chang_du_2) => {
  const jie_guo = Buffer.alloc(8)
  for (let suo_yin_2 = 0; suo_yin_2 < 8; suo_yin_2++) {
    jie_guo[suo_yin_2] = parseInt(chang_du_2 & 0xFFn)
    chang_du_2 >>= 8n
  }
  return jie_guo
}


const mu_biao_bian_liang_bigint_shu_zu = (shu_ju_2) => {
  const chang_du = Math.floor(shu_ju_2.length / 16)
  const ci_suo_yin_shu_zu = Array(chang_du)
  for (let suo_yin = 0; suo_yin < chang_du; suo_yin++) {
    ci_suo_yin_shu_zu[suo_yin] = mu_biao_chang(shu_ju_2.substring(suo_yin * 16, (suo_yin * 16) + 16))
  }
  return ci_suo_yin_shu_zu
}

// https://github.com/lyswhut/lx-music-desktop/issues/445#issuecomment-1139338682
const zui_da = 9223372036854775807n
const zui_xiao = -9223372036854775808n
const mu_biao_chang = zi_fu_chuan => {
  const shu_zi = typeof zi_fu_chuan == 'string' ? BigInt('0x' + zi_fu_chuan) : zi_fu_chuan
  if (shu_zi > zui_da) return mu_biao_chang(shu_zi - (1n << 64n))
  else if (shu_zi < zui_xiao) return mu_biao_chang(shu_zi + (1n << 64n))
  return shu_zi
}

export const decrypt = (shu_ju) => {
  // console.log(data.length)
  // -3551594764563790630
  // console.log(toLongArrayFromArr(Buffer.from(key)))
  // console.log(teaDecrypt(toBigintArray(data), keyArr))
  // console.log(longArrToString(teaDecrypt(toBigintArray(data), keyArr)))
  // console.log(toByteArray(teaDecrypt(toBigintArray(data), keyArr)))
  return (shu_ju == null || shu_ju.length < zui_xiao_chang_du)
    ? shu_ju
    : chang_shu_zu_mu_biao_zi_fu_chuan(bian_liang_tea_jie_mi(mu_biao_bian_liang_bigint_shu_zu(shu_ju), jian_ming_shu_zu))
}

// console.log(14895149309145760986n - )
// console.log(toLong('14895149309145760986'))
// console.log(decrypt(str))
// console.log(decrypt(str))
// console.log(toByteArray([6048138644744000495n]))
// console.log(toByteArray([16325999628386395n]))
// console.log(toLong(90994076459972177136n))


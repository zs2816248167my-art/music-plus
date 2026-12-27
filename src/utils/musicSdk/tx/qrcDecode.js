import { inflate, constants } from 'pako'

/**
 * QRC 歌词解密（3DES-ECB + zlib inflate）
 *
 * 由原 C++ native 插件（qrc_decode.node）1:1 移植为纯 JS 实现。
 * 加密算法为标准 3DES（DES-EDE3，ECB 模式、无填充），密钥固定。
 * 数据流程：hex 字符串 -> 字节 -> 3DES 解密 -> zlib inflate -> UTF-8 文本。
 */

const bian_liang_des_jia_mi = 1
const bian_liang_des_jie_mi = 0

// DES S-box。注意：QRC 使用的是非标准 DES 变体，
// 其中 S2[23]=15、S4[53]=10 两处与标准 DES 不同（标准为 14、1）。
// 这两个值与原 native 插件（qrc_decode.node）二进制完全一致，不可改为标准值，
// 否则解密结果错误。下表逐字节对应原 C++ 实现。
const bian_liang_sbox = [
  [
    14, 4, 13, 1, 2, 15, 11, 8, 3, 10, 6, 12, 5, 9, 0, 7, 0, 15, 7, 4, 14, 2, 13, 1, 10, 6, 12, 11, 9, 5, 3, 8,
    4, 1, 14, 8, 13, 6, 2, 11, 15, 12, 9, 7, 3, 10, 5, 0, 15, 12, 8, 2, 4, 9, 1, 7, 5, 11, 3, 14, 10, 0, 6, 13,
  ],
  [
    15, 1, 8, 14, 6, 11, 3, 4, 9, 7, 2, 13, 12, 0, 5, 10, 3, 13, 4, 7, 15, 2, 8, 15, 12, 0, 1, 10, 6, 9, 11, 5,
    0, 14, 7, 11, 10, 4, 13, 1, 5, 8, 12, 6, 9, 3, 2, 15, 13, 8, 10, 1, 3, 15, 4, 2, 11, 6, 7, 12, 0, 5, 14, 9,
  ],
  [
    10, 0, 9, 14, 6, 3, 15, 5, 1, 13, 12, 7, 11, 4, 2, 8, 13, 7, 0, 9, 3, 4, 6, 10, 2, 8, 5, 14, 12, 11, 15, 1,
    13, 6, 4, 9, 8, 15, 3, 0, 11, 1, 2, 12, 5, 10, 14, 7, 1, 10, 13, 0, 6, 9, 8, 7, 4, 15, 14, 3, 11, 5, 2, 12,
  ],
  [
    7, 13, 14, 3, 0, 6, 9, 10, 1, 2, 8, 5, 11, 12, 4, 15, 13, 8, 11, 5, 6, 15, 0, 3, 4, 7, 2, 12, 1, 10, 14, 9,
    10, 6, 9, 0, 12, 11, 7, 13, 15, 1, 3, 14, 5, 2, 8, 4, 3, 15, 0, 6, 10, 10, 13, 8, 9, 4, 5, 11, 12, 7, 2, 14,
  ],
  [
    2, 12, 4, 1, 7, 10, 11, 6, 8, 5, 3, 15, 13, 0, 14, 9, 14, 11, 2, 12, 4, 7, 13, 1, 5, 0, 15, 10, 3, 9, 8, 6,
    4, 2, 1, 11, 10, 13, 7, 8, 15, 9, 12, 5, 6, 3, 0, 14, 11, 8, 12, 7, 1, 14, 2, 13, 6, 15, 0, 9, 10, 4, 5, 3,
  ],
  [
    12, 1, 10, 15, 9, 2, 6, 8, 0, 13, 3, 4, 14, 7, 5, 11, 10, 15, 4, 2, 7, 12, 9, 5, 6, 1, 13, 14, 0, 11, 3, 8,
    9, 14, 15, 5, 2, 8, 12, 3, 7, 0, 4, 10, 1, 13, 11, 6, 4, 3, 2, 12, 9, 5, 15, 10, 11, 14, 1, 7, 6, 0, 8, 13,
  ],
  [
    4, 11, 2, 14, 15, 0, 8, 13, 3, 12, 9, 7, 5, 10, 6, 1, 13, 0, 11, 7, 4, 9, 1, 10, 14, 3, 5, 12, 2, 15, 8, 6,
    1, 4, 11, 13, 12, 3, 7, 14, 10, 15, 6, 8, 0, 5, 9, 2, 6, 11, 13, 8, 1, 4, 10, 7, 9, 5, 0, 15, 14, 2, 3, 12,
  ],
  [
    13, 2, 8, 4, 6, 15, 11, 1, 10, 9, 3, 14, 5, 0, 12, 7, 1, 15, 13, 8, 10, 3, 7, 4, 12, 5, 6, 11, 0, 14, 9, 2,
    7, 11, 4, 1, 9, 12, 14, 2, 0, 6, 10, 13, 15, 3, 5, 8, 2, 1, 14, 7, 4, 10, 8, 13, 15, 12, 9, 0, 3, 5, 6, 11,
  ],
]

const jian_ming_bian_liang_rnd_yi_chu = [1, 1, 2, 2, 2, 2, 2, 2, 1, 2, 2, 2, 2, 2, 2, 1]
const jian_ming_bian_liang_perm_xiang = [
  56, 48, 40, 32, 24, 16, 8, 0, 57, 49, 41, 33, 25, 17, 9, 1, 58, 50, 42, 34, 26, 18, 10, 2, 59, 51, 43, 35,
]
const jian_ming_bian_liang_perm_shu_ju = [
  62, 54, 46, 38, 30, 22, 14, 6, 61, 53, 45, 37, 29, 21, 13, 5, 60, 52, 44, 36, 28, 20, 12, 4, 27, 19, 11, 3,
]
const jian_ming_bian_liang_compression = [
  13, 16, 10, 23, 0, 4, 2, 27, 14, 5, 20, 9, 22, 18, 11, 3, 25, 7, 15, 6, 26, 19, 12, 1, 40, 51, 30, 36, 46,
  54, 29, 39, 50, 44, 32, 47, 43, 48, 38, 55, 33, 52, 45, 41, 49, 35, 28, 31,
]

// 全部以无符号 32 位处理，>>> 0 保证溢出行为与 C++ uint32_t 一致
const bian_liang_bitnum = (jia_4, yi_3, xiang_4) => (((jia_4[((yi_3 / 32) | 0) * 4 + 3 - (((yi_3 % 32) / 8) | 0)] >>> (7 - (yi_3 % 8))) & 1) << xiang_4) >>> 0

const bitnum_intr = (jia_3, yi_2, xiang_3) => (((jia_3 >>> (31 - yi_2)) & 1) << xiang_3) >>> 0

const bitnum_intl = (jia_2, yi, xiang_2) => (((((jia_2 << yi) >>> 0) & 0x80000000) >>> 0) >>> xiang_2) >>> 0

const sbox_bit = jia => (jia & 32) | ((jia & 31) >>> 1) | ((jia & 1) << 4)

// 初始置换：返回 [s0, s1]
const initial_permutation = (shu_ru_3) => {
  const wen_ben_0_3 = (
    bian_liang_bitnum(shu_ru_3, 57, 31) | bian_liang_bitnum(shu_ru_3, 49, 30) | bian_liang_bitnum(shu_ru_3, 41, 29) | bian_liang_bitnum(shu_ru_3, 33, 28) |
    bian_liang_bitnum(shu_ru_3, 25, 27) | bian_liang_bitnum(shu_ru_3, 17, 26) | bian_liang_bitnum(shu_ru_3, 9, 25) | bian_liang_bitnum(shu_ru_3, 1, 24) |
    bian_liang_bitnum(shu_ru_3, 59, 23) | bian_liang_bitnum(shu_ru_3, 51, 22) | bian_liang_bitnum(shu_ru_3, 43, 21) | bian_liang_bitnum(shu_ru_3, 35, 20) |
    bian_liang_bitnum(shu_ru_3, 27, 19) | bian_liang_bitnum(shu_ru_3, 19, 18) | bian_liang_bitnum(shu_ru_3, 11, 17) | bian_liang_bitnum(shu_ru_3, 3, 16) |
    bian_liang_bitnum(shu_ru_3, 61, 15) | bian_liang_bitnum(shu_ru_3, 53, 14) | bian_liang_bitnum(shu_ru_3, 45, 13) | bian_liang_bitnum(shu_ru_3, 37, 12) |
    bian_liang_bitnum(shu_ru_3, 29, 11) | bian_liang_bitnum(shu_ru_3, 21, 10) | bian_liang_bitnum(shu_ru_3, 13, 9) | bian_liang_bitnum(shu_ru_3, 5, 8) |
    bian_liang_bitnum(shu_ru_3, 63, 7) | bian_liang_bitnum(shu_ru_3, 55, 6) | bian_liang_bitnum(shu_ru_3, 47, 5) | bian_liang_bitnum(shu_ru_3, 39, 4) |
    bian_liang_bitnum(shu_ru_3, 31, 3) | bian_liang_bitnum(shu_ru_3, 23, 2) | bian_liang_bitnum(shu_ru_3, 15, 1) | bian_liang_bitnum(shu_ru_3, 7, 0)
  ) >>> 0
  const wen_ben_1_3 = (
    bian_liang_bitnum(shu_ru_3, 56, 31) | bian_liang_bitnum(shu_ru_3, 48, 30) | bian_liang_bitnum(shu_ru_3, 40, 29) | bian_liang_bitnum(shu_ru_3, 32, 28) |
    bian_liang_bitnum(shu_ru_3, 24, 27) | bian_liang_bitnum(shu_ru_3, 16, 26) | bian_liang_bitnum(shu_ru_3, 8, 25) | bian_liang_bitnum(shu_ru_3, 0, 24) |
    bian_liang_bitnum(shu_ru_3, 58, 23) | bian_liang_bitnum(shu_ru_3, 50, 22) | bian_liang_bitnum(shu_ru_3, 42, 21) | bian_liang_bitnum(shu_ru_3, 34, 20) |
    bian_liang_bitnum(shu_ru_3, 26, 19) | bian_liang_bitnum(shu_ru_3, 18, 18) | bian_liang_bitnum(shu_ru_3, 10, 17) | bian_liang_bitnum(shu_ru_3, 2, 16) |
    bian_liang_bitnum(shu_ru_3, 60, 15) | bian_liang_bitnum(shu_ru_3, 52, 14) | bian_liang_bitnum(shu_ru_3, 44, 13) | bian_liang_bitnum(shu_ru_3, 36, 12) |
    bian_liang_bitnum(shu_ru_3, 28, 11) | bian_liang_bitnum(shu_ru_3, 20, 10) | bian_liang_bitnum(shu_ru_3, 12, 9) | bian_liang_bitnum(shu_ru_3, 4, 8) |
    bian_liang_bitnum(shu_ru_3, 62, 7) | bian_liang_bitnum(shu_ru_3, 54, 6) | bian_liang_bitnum(shu_ru_3, 46, 5) | bian_liang_bitnum(shu_ru_3, 38, 4) |
    bian_liang_bitnum(shu_ru_3, 30, 3) | bian_liang_bitnum(shu_ru_3, 22, 2) | bian_liang_bitnum(shu_ru_3, 14, 1) | bian_liang_bitnum(shu_ru_3, 6, 0)
  ) >>> 0
  return [wen_ben_0_3, wen_ben_1_3]
}

// 逆置换：将 s0/s1 写回 8 字节 out
const inverse_permutation = (wen_ben_0_2, wen_ben_1_2, wai) => {
  wai[3] = (bitnum_intr(wen_ben_1_2, 7, 7) | bitnum_intr(wen_ben_0_2, 7, 6) | bitnum_intr(wen_ben_1_2, 15, 5) | bitnum_intr(wen_ben_0_2, 15, 4) | bitnum_intr(wen_ben_1_2, 23, 3) | bitnum_intr(wen_ben_0_2, 23, 2) | bitnum_intr(wen_ben_1_2, 31, 1) | bitnum_intr(wen_ben_0_2, 31, 0)) & 0xff
  wai[2] = (bitnum_intr(wen_ben_1_2, 6, 7) | bitnum_intr(wen_ben_0_2, 6, 6) | bitnum_intr(wen_ben_1_2, 14, 5) | bitnum_intr(wen_ben_0_2, 14, 4) | bitnum_intr(wen_ben_1_2, 22, 3) | bitnum_intr(wen_ben_0_2, 22, 2) | bitnum_intr(wen_ben_1_2, 30, 1) | bitnum_intr(wen_ben_0_2, 30, 0)) & 0xff
  wai[1] = (bitnum_intr(wen_ben_1_2, 5, 7) | bitnum_intr(wen_ben_0_2, 5, 6) | bitnum_intr(wen_ben_1_2, 13, 5) | bitnum_intr(wen_ben_0_2, 13, 4) | bitnum_intr(wen_ben_1_2, 21, 3) | bitnum_intr(wen_ben_0_2, 21, 2) | bitnum_intr(wen_ben_1_2, 29, 1) | bitnum_intr(wen_ben_0_2, 29, 0)) & 0xff
  wai[0] = (bitnum_intr(wen_ben_1_2, 4, 7) | bitnum_intr(wen_ben_0_2, 4, 6) | bitnum_intr(wen_ben_1_2, 12, 5) | bitnum_intr(wen_ben_0_2, 12, 4) | bitnum_intr(wen_ben_1_2, 20, 3) | bitnum_intr(wen_ben_0_2, 20, 2) | bitnum_intr(wen_ben_1_2, 28, 1) | bitnum_intr(wen_ben_0_2, 28, 0)) & 0xff
  wai[7] = (bitnum_intr(wen_ben_1_2, 3, 7) | bitnum_intr(wen_ben_0_2, 3, 6) | bitnum_intr(wen_ben_1_2, 11, 5) | bitnum_intr(wen_ben_0_2, 11, 4) | bitnum_intr(wen_ben_1_2, 19, 3) | bitnum_intr(wen_ben_0_2, 19, 2) | bitnum_intr(wen_ben_1_2, 27, 1) | bitnum_intr(wen_ben_0_2, 27, 0)) & 0xff
  wai[6] = (bitnum_intr(wen_ben_1_2, 2, 7) | bitnum_intr(wen_ben_0_2, 2, 6) | bitnum_intr(wen_ben_1_2, 10, 5) | bitnum_intr(wen_ben_0_2, 10, 4) | bitnum_intr(wen_ben_1_2, 18, 3) | bitnum_intr(wen_ben_0_2, 18, 2) | bitnum_intr(wen_ben_1_2, 26, 1) | bitnum_intr(wen_ben_0_2, 26, 0)) & 0xff
  wai[5] = (bitnum_intr(wen_ben_1_2, 1, 7) | bitnum_intr(wen_ben_0_2, 1, 6) | bitnum_intr(wen_ben_1_2, 9, 5) | bitnum_intr(wen_ben_0_2, 9, 4) | bitnum_intr(wen_ben_1_2, 17, 3) | bitnum_intr(wen_ben_0_2, 17, 2) | bitnum_intr(wen_ben_1_2, 25, 1) | bitnum_intr(wen_ben_0_2, 25, 0)) & 0xff
  wai[4] = (bitnum_intr(wen_ben_1_2, 0, 7) | bitnum_intr(wen_ben_0_2, 0, 6) | bitnum_intr(wen_ben_1_2, 8, 5) | bitnum_intr(wen_ben_0_2, 8, 4) | bitnum_intr(wen_ben_1_2, 16, 3) | bitnum_intr(wen_ben_0_2, 16, 2) | bitnum_intr(wen_ben_1_2, 24, 1) | bitnum_intr(wen_ben_0_2, 24, 0)) & 0xff
}

// Feistel 轮函数 f(state, key)
const des_f = (zhuang_tai, jian_ming_3) => {
  const fan_yi_1 = (
    bitnum_intl(zhuang_tai, 31, 0) | (((zhuang_tai & 0xF0000000) >>> 0) >>> 1) | bitnum_intl(zhuang_tai, 4, 5) |
    bitnum_intl(zhuang_tai, 3, 6) | (((zhuang_tai & 0x0F000000) >>> 0) >>> 3) | bitnum_intl(zhuang_tai, 8, 11) |
    bitnum_intl(zhuang_tai, 7, 12) | (((zhuang_tai & 0x00F00000) >>> 0) >>> 5) | bitnum_intl(zhuang_tai, 12, 17) |
    bitnum_intl(zhuang_tai, 11, 18) | (((zhuang_tai & 0x000F0000) >>> 0) >>> 7) | bitnum_intl(zhuang_tai, 16, 23)
  ) >>> 0
  const fan_yi_2 = (
    bitnum_intl(zhuang_tai, 15, 0) | (((zhuang_tai & 0x0000F000) << 15) >>> 0) | bitnum_intl(zhuang_tai, 20, 5) |
    bitnum_intl(zhuang_tai, 19, 6) | (((zhuang_tai & 0x00000F00) << 13) >>> 0) | bitnum_intl(zhuang_tai, 24, 11) |
    bitnum_intl(zhuang_tai, 23, 12) | (((zhuang_tai & 0x000000F0) << 11) >>> 0) | bitnum_intl(zhuang_tai, 28, 17) |
    bitnum_intl(zhuang_tai, 27, 18) | (((zhuang_tai & 0x0000000F) << 9) >>> 0) | bitnum_intl(zhuang_tai, 0, 23)
  ) >>> 0

  const bian_liang_lrgstate = [
    (fan_yi_1 >>> 24) & 0xFF, (fan_yi_1 >>> 16) & 0xFF, (fan_yi_1 >>> 8) & 0xFF,
    (fan_yi_2 >>> 24) & 0xFF, (fan_yi_2 >>> 16) & 0xFF, (fan_yi_2 >>> 8) & 0xFF,
  ]
  for (let suo_yin_5 = 0; suo_yin_5 < 6; suo_yin_5++) bian_liang_lrgstate[suo_yin_5] ^= jian_ming_3[suo_yin_5]

  let wen_ben = (
    (bian_liang_sbox[0][sbox_bit(bian_liang_lrgstate[0] >>> 2)] << 28) |
    (bian_liang_sbox[1][sbox_bit(((bian_liang_lrgstate[0] & 0x03) << 4) | (bian_liang_lrgstate[1] >>> 4))] << 24) |
    (bian_liang_sbox[2][sbox_bit(((bian_liang_lrgstate[1] & 0x0F) << 2) | (bian_liang_lrgstate[2] >>> 6))] << 20) |
    (bian_liang_sbox[3][sbox_bit(bian_liang_lrgstate[2] & 0x3F)] << 16) |
    (bian_liang_sbox[4][sbox_bit(bian_liang_lrgstate[3] >>> 2)] << 12) |
    (bian_liang_sbox[5][sbox_bit(((bian_liang_lrgstate[3] & 0x03) << 4) | (bian_liang_lrgstate[4] >>> 4))] << 8) |
    (bian_liang_sbox[6][sbox_bit(((bian_liang_lrgstate[4] & 0x0F) << 2) | (bian_liang_lrgstate[5] >>> 6))] << 4) |
    bian_liang_sbox[7][sbox_bit(bian_liang_lrgstate[5] & 0x3F)]
  ) >>> 0

  return (
    bitnum_intl(wen_ben, 15, 0) | bitnum_intl(wen_ben, 6, 1) | bitnum_intl(wen_ben, 19, 2) | bitnum_intl(wen_ben, 20, 3) |
    bitnum_intl(wen_ben, 28, 4) | bitnum_intl(wen_ben, 11, 5) | bitnum_intl(wen_ben, 27, 6) | bitnum_intl(wen_ben, 16, 7) |
    bitnum_intl(wen_ben, 0, 8) | bitnum_intl(wen_ben, 14, 9) | bitnum_intl(wen_ben, 22, 10) | bitnum_intl(wen_ben, 25, 11) |
    bitnum_intl(wen_ben, 4, 12) | bitnum_intl(wen_ben, 17, 13) | bitnum_intl(wen_ben, 30, 14) | bitnum_intl(wen_ben, 9, 15) |
    bitnum_intl(wen_ben, 1, 16) | bitnum_intl(wen_ben, 7, 17) | bitnum_intl(wen_ben, 23, 18) | bitnum_intl(wen_ben, 13, 19) |
    bitnum_intl(wen_ben, 31, 20) | bitnum_intl(wen_ben, 26, 21) | bitnum_intl(wen_ben, 2, 22) | bitnum_intl(wen_ben, 8, 23) |
    bitnum_intl(wen_ben, 18, 24) | bitnum_intl(wen_ben, 12, 25) | bitnum_intl(wen_ben, 29, 26) | bitnum_intl(wen_ben, 5, 27) |
    bitnum_intl(wen_ben, 21, 28) | bitnum_intl(wen_ben, 10, 29) | bitnum_intl(wen_ben, 3, 30) | bitnum_intl(wen_ben, 24, 31)
  ) >>> 0
}

// 单次 DES 加/解密一个 8 字节分组（轮密钥 schedule 为 16x6）
const des_crypt = (shu_ru_2, diao_du_4, shu_chu_2) => {
  let [wen_ben_0, wen_ben_1] = initial_permutation(shu_ru_2)
  for (let suo_yin_4 = 0; suo_yin_4 < 15; suo_yin_4++) {
    const shang_yi = wen_ben_1
    wen_ben_1 = (des_f(wen_ben_1, diao_du_4[suo_yin_4]) ^ wen_ben_0) >>> 0
    wen_ben_0 = shang_yi
  }
  wen_ben_0 = (des_f(wen_ben_1, diao_du_4[15]) ^ wen_ben_0) >>> 0
  inverse_permutation(wen_ben_0, wen_ben_1, shu_chu_2)
}

// 生成 16 轮子密钥
const jian_ming_diao_du = (jian_ming_2, mo_shi_2) => {
  const diao_du_3 = Array.from({ length: 16 }, () => new Uint8Array(6))
  let xiang = 0
  let shu_ju_2 = 0
  for (let suo_yin_3 = 0; suo_yin_3 < 28; suo_yin_3++) {
    xiang = (xiang | bian_liang_bitnum(jian_ming_2, jian_ming_bian_liang_perm_xiang[suo_yin_3], 31 - suo_yin_3)) >>> 0
    shu_ju_2 = (shu_ju_2 | bian_liang_bitnum(jian_ming_2, jian_ming_bian_liang_perm_shu_ju[suo_yin_3], 31 - suo_yin_3)) >>> 0
  }
  for (let suo_yin_2 = 0; suo_yin_2 < 16; suo_yin_2++) {
    xiang = ((((xiang << jian_ming_bian_liang_rnd_yi_chu[suo_yin_2]) >>> 0) | (xiang >>> (28 - jian_ming_bian_liang_rnd_yi_chu[suo_yin_2]))) & 0xFFFFFFF0) >>> 0
    shu_ju_2 = ((((shu_ju_2 << jian_ming_bian_liang_rnd_yi_chu[suo_yin_2]) >>> 0) | (shu_ju_2 >>> (28 - jian_ming_bian_liang_rnd_yi_chu[suo_yin_2]))) & 0xFFFFFFF0) >>> 0
    const bian_liang_togen = mo_shi_2 === bian_liang_des_jie_mi ? 15 - suo_yin_2 : suo_yin_2
    for (let ci_suo_yin_2 = 0; ci_suo_yin_2 < 24; ci_suo_yin_2++) {
      diao_du_3[bian_liang_togen][(ci_suo_yin_2 / 8) | 0] |= bitnum_intr(xiang, jian_ming_bian_liang_compression[ci_suo_yin_2], 7 - (ci_suo_yin_2 % 8))
    }
    for (let ci_suo_yin = 24; ci_suo_yin < 48; ci_suo_yin++) {
      diao_du_3[bian_liang_togen][(ci_suo_yin / 8) | 0] |= bitnum_intr(shu_ju_2, jian_ming_bian_liang_compression[ci_suo_yin] - 27, 7 - (ci_suo_yin % 8))
    }
  }
  return diao_du_3
}

// 3DES（EDE3）密钥编排，返回 3 组 schedule
const bian_liang_tripledes_jian_ming_pei_zhi = (jian_ming, mo_shi) => {
  if (mo_shi === bian_liang_des_jia_mi) {
    return [
      jian_ming_diao_du(jian_ming.subarray(0, 8), bian_liang_des_jia_mi),
      jian_ming_diao_du(jian_ming.subarray(8, 16), bian_liang_des_jie_mi),
      jian_ming_diao_du(jian_ming.subarray(16, 24), bian_liang_des_jia_mi),
    ]
  }
  return [
    jian_ming_diao_du(jian_ming.subarray(16, 24), bian_liang_des_jie_mi),
    jian_ming_diao_du(jian_ming.subarray(8, 16), bian_liang_des_jia_mi),
    jian_ming_diao_du(jian_ming.subarray(0, 8), bian_liang_des_jie_mi),
  ]
}

// 3DES 加/解密一个 8 字节分组
const tripledes_crypt = (shu_ru, diao_du_2, shu_chu) => {
  const huan_chong = new Uint8Array(8)
  des_crypt(shu_ru, diao_du_2[0], huan_chong)
  des_crypt(huan_chong, diao_du_2[1], shu_chu)
  des_crypt(shu_chu, diao_du_2[2], huan_chong)
  shu_chu.set(huan_chong)
}

// QRC 固定密钥：!@#)(*$%123ZXC!@!@#)(NHL
const bian_liang_qrc_jian_ming = Buffer.from([
  0x21, 0x40, 0x23, 0x29, 0x28, 0x2a, 0x24, 0x25, 0x31, 0x32, 0x33, 0x5a,
  0x58, 0x43, 0x21, 0x40, 0x21, 0x40, 0x23, 0x29, 0x28, 0x4e, 0x48, 0x4c,
])

const chu_li_bian_liang_inflate = (shu_ju) => new Promise((resolve, reject) => {
  // Z_SYNC_FLUSH：容忍尾部不完整的 zlib 流（对应原实现忽略 Z_BUF_ERROR 的行为）
  resolve(inflate(shu_ju, { finishFlush: constants.Z_SYNC_FLUSH }))
})
/**
 * 解密腾讯 QRC 歌词。
 * @param {string} shi_liu_jin_zhi_shu_ju 服务端返回的十六进制字符串
 * @returns {Promise<string>} 解密并解压后的歌词文本（解析失败时返回空字符串）
 */
export const decodeQrc = async(shi_liu_jin_zhi_shu_ju) => {
  if (!shi_liu_jin_zhi_shu_ju || shi_liu_jin_zhi_shu_ju.length % 2 !== 0) return ''
  const yi_jia_mi = Buffer.from(shi_liu_jin_zhi_shu_ju, 'hex')
  if (yi_jia_mi.length === 0) return ''

  const diao_du = bian_liang_tripledes_jian_ming_pei_zhi(bian_liang_qrc_jian_ming, bian_liang_des_jie_mi)

  const bian_liang_block = new Uint8Array(8)
  for (let suo_yin = 0; suo_yin + 8 <= yi_jia_mi.length; suo_yin += 8) {
    tripledes_crypt(yi_jia_mi.subarray(suo_yin, suo_yin + 8), diao_du, bian_liang_block)
    yi_jia_mi.set(bian_liang_block, suo_yin)
  }

  try {
    const jie_guo = await chu_li_bian_liang_inflate(yi_jia_mi)
    return Buffer.from(jie_guo).toString('utf-8')
  } catch {
    return ''
  }
}

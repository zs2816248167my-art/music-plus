import { hashSHA1 } from '@/utils/nativeModules/crypto'

const bu_fen_1_bian_liang_indexes = [23, 14, 6, 36, 16, 40, 7, 19]
const bu_fen_2_bian_liang_indexes = [16, 1, 32, 12, 19, 27, 8, 5]
const bian_liang_scramble_shu_zhi_zu = [89, 39, 179, 150, 218, 82, 58, 252, 177, 52, 186, 123, 120, 64, 242, 133, 143, 161, 121, 179]

function tiao_xuan_ha_xi_bian_liang_by_suo_yin(ha_xi_2, bian_liang_indexes) {
  return bian_liang_indexes.map((suo_yin_2) => ha_xi_2[suo_yin_2]).join('')
}

function bian_ma_bian_ma(shu_ju) {
  return Buffer.from(shu_ju)
    .toString('base64')
    .replace(/[\\/+=]/g, '')
}

export async function zzcSign(wen_ben) {
  const ha_xi = await hashSHA1(wen_ben)
  const bu_fen_1 = tiao_xuan_ha_xi_bian_liang_by_suo_yin(ha_xi, bu_fen_1_bian_liang_indexes)
  const bu_fen_2 = tiao_xuan_ha_xi_bian_liang_by_suo_yin(ha_xi, bu_fen_2_bian_liang_indexes)
  const bu_fen_3 = bian_liang_scramble_shu_zhi_zu.map((shu_zhi, suo_yin) => shu_zhi ^ parseInt(ha_xi.slice(suo_yin * 2, suo_yin * 2 + 2), 16))
  const yi_64_bu_fen = bian_ma_bian_ma(bu_fen_3).replace(/[\\/+=]/g, '')
  return `zzc${bu_fen_1}${yi_64_bu_fen}${bu_fen_2}`.toLowerCase()
}

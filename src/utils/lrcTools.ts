const shi_jian_zi_duan_bian_liang_exp = /^(?:\[[\d:.]+\])+/g
const shi_jian_bian_liang_exp = /\d{1,3}(:\d{1,3}){0,2}(?:\.\d{1,3})/g

const t_rxp_1 = /^0+(\d+)/
const t_rxp_2 = /:0+(\d+)/g
const t_rxp_3 = /\.0+(\d+)/
const ge_shi_hua_shi_jian_biao_qian = (biao_qian: string) => {
  return biao_qian.replace(t_rxp_1, '$1')
    .replace(t_rxp_2, ':$1')
    .replace(t_rxp_3, '.$1')
}

const shai_xuan_bian_liang_extended_ge_ci_biao_qian = (ge_ci_shi_jian_biao_qian_zu_2: Set<string>, bian_liang_extended_ge_ci: string) => {
  const bian_liang_extended_hang_lie_biao = bian_liang_extended_ge_ci.split(/\r\n|\n|\r/)
  const hang_lie_biao_2: string[] = []
  for (let suo_yin_2 = 0; suo_yin_2 < bian_liang_extended_hang_lie_biao.length; suo_yin_2++) {
    let hang_2 = bian_liang_extended_hang_lie_biao[suo_yin_2].trim()
    let jie_guo_2 = shi_jian_zi_duan_bian_liang_exp.exec(hang_2)
    if (!jie_guo_2) continue

    const shi_jian_zi_duan_2 = jie_guo_2[0]
    const wen_ben_2 = hang_2.replace(shi_jian_zi_duan_bian_liang_exp, '').trim()
    if (!wen_ben_2) continue
    let shi_jian_zu_2 = shi_jian_zi_duan_2.match(shi_jian_bian_liang_exp)
    if (shi_jian_zu_2 == null) continue

    const xin_shi_jian_zu = shi_jian_zu_2.filter(shi_jian_2 => {
      const shi_jian_zi_fu_chuan = ge_shi_hua_shi_jian_biao_qian(shi_jian_2)
      return ge_ci_shi_jian_biao_qian_zu_2.has(shi_jian_zi_fu_chuan)
    })
    if (xin_shi_jian_zu.length != shi_jian_zu_2.length) {
      if (!xin_shi_jian_zu.length) continue
      hang_2 = `[${xin_shi_jian_zu.join('][')}]${wen_ben_2}`
    }
    hang_lie_biao_2.push(hang_2)
  }

  return hang_lie_biao_2.join('\n')
}

const jie_xi_ge_ci_shi_jian_biao_qian = (ge_ci_3: string) => {
  const hang_lie_biao = ge_ci_3.split(/\r\n|\n|\r/)
  const hang_lie_biao_ji_he = new Set<string>()
  const chang_du = hang_lie_biao.length
  for (let suo_yin = 0; suo_yin < chang_du; suo_yin++) {
    const hang = hang_lie_biao[suo_yin].trim()
    let jie_guo = shi_jian_zi_duan_bian_liang_exp.exec(hang)
    if (jie_guo) {
      const shi_jian_zi_duan = jie_guo[0]
      const wen_ben = hang.replace(shi_jian_zi_duan_bian_liang_exp, '').trim()
      if (wen_ben) {
        const shi_jian_zu = shi_jian_zi_duan.match(shi_jian_bian_liang_exp)
        if (shi_jian_zu == null) continue
        for (let shi_jian of shi_jian_zu) {
          hang_lie_biao_ji_he.add(ge_shi_hua_shi_jian_biao_qian(shi_jian))
        }
      }
    }
  }

  return hang_lie_biao_ji_he
}

const gou_jian_bian_liang_awlyric = (ge_ci_shu_ju_2: LX.Music.LyricInfo) => {
  let ge_ci_2: string[] = []
  if (ge_ci_shu_ju_2.lyric) {
    ge_ci_2.push(`lrc:${Buffer.from(ge_ci_shu_ju_2.lyric.trim(), 'utf-8').toString('base64')}`)
  }
  if (ge_ci_shu_ju_2.tlyric) {
    ge_ci_2.push(`tlrc:${Buffer.from(ge_ci_shu_ju_2.tlyric.trim(), 'utf-8').toString('base64')}`)
  }
  if (ge_ci_shu_ju_2.rlyric) {
    ge_ci_2.push(`rlrc:${Buffer.from(ge_ci_shu_ju_2.rlyric.trim(), 'utf-8').toString('base64')}`)
  }
  if (ge_ci_shu_ju_2.lxlyric) {
    ge_ci_2.push(`awlrc:${Buffer.from(ge_ci_shu_ju_2.lxlyric.trim(), 'utf-8').toString('base64')}`)
  }
  return ge_ci_2.length ? `[awlrc:${ge_ci_2.join(',')}]` : ''
}

export const buildLyrics = (ge_ci_shu_ju: LX.Music.LyricInfo, xia_zai_bian_liang_awlrc: boolean, xia_zai_yi_wen_ge_ci: boolean, xia_zai_luo_ma_ge_ci: boolean) => {
  if (!ge_ci_shu_ju.tlyric && !ge_ci_shu_ju.rlyric && !ge_ci_shu_ju.lxlyric) return ge_ci_shu_ju.lyric

  const ge_ci_shi_jian_biao_qian_zu = jie_xi_ge_ci_shi_jian_biao_qian(ge_ci_shu_ju.lyric)

  let ge_ci = ge_ci_shu_ju.lyric
  if (xia_zai_yi_wen_ge_ci && ge_ci_shu_ju.tlyric) {
    ge_ci = ge_ci.trim() + `\n\n${shai_xuan_bian_liang_extended_ge_ci_biao_qian(ge_ci_shi_jian_biao_qian_zu, ge_ci_shu_ju.tlyric)}\n`
  }
  if (xia_zai_luo_ma_ge_ci && ge_ci_shu_ju.rlyric) {
    ge_ci = ge_ci.trim() + `\n\n${shai_xuan_bian_liang_extended_ge_ci_biao_qian(ge_ci_shi_jian_biao_qian_zu, ge_ci_shu_ju.rlyric)}\n`
  }
  if (xia_zai_bian_liang_awlrc) {
    const bian_liang_awlrc = gou_jian_bian_liang_awlyric(ge_ci_shu_ju)
    if (bian_liang_awlrc) ge_ci = ge_ci.trim() + `\n\n${bian_liang_awlrc}\n`
  }
  return ge_ci
}

const { RGB_Linear_Shade, RGB_Alpha_Shade } = require('./colorUtils')

exports.createThemeColors = (bian_liang_rgba_yan_se_3, zi_ti_bian_liang_rgba_yan_se, shi_fou_shen_se_2) => {
  const yan_se_zu_3 = {
    'c-primary': bian_liang_rgba_yan_se_3,
  }

  let bian_liang_pre_yan_se_2 = bian_liang_rgba_yan_se_3
  for (let suo_yin_4 = 1; suo_yin_4 < 11; suo_yin_4 += 1) {
    bian_liang_pre_yan_se_2 = RGB_Linear_Shade(shi_fou_shen_se_2 ? 0.2 : -0.1, bian_liang_pre_yan_se_2)
    yan_se_zu_3[`c-primary-dark-${suo_yin_4 * 100}`] = bian_liang_pre_yan_se_2
    for (let ci_suo_yin_3 = 1; ci_suo_yin_3 < 10; ci_suo_yin_3 += 1) {
      yan_se_zu_3[`c-primary-dark-${suo_yin_4 * 100}-alpha-${ci_suo_yin_3 * 100}`] = RGB_Alpha_Shade(0.1 * ci_suo_yin_3, bian_liang_pre_yan_se_2)
      yan_se_zu_3[`c-primary-alpha-${ci_suo_yin_3 * 100}`] = RGB_Alpha_Shade(0.1 * ci_suo_yin_3, bian_liang_rgba_yan_se_3)
    }
  }
  bian_liang_pre_yan_se_2 = bian_liang_rgba_yan_se_3
  for (let suo_yin_3 = 1; suo_yin_3 < 10; suo_yin_3 += 1) {
    bian_liang_pre_yan_se_2 = RGB_Linear_Shade(shi_fou_shen_se_2 ? -0.1 : 0.2, bian_liang_pre_yan_se_2)
    yan_se_zu_3[`c-primary-light-${suo_yin_3 * 100}`] = bian_liang_pre_yan_se_2
    for (let ci_suo_yin_2 = 1; ci_suo_yin_2 < 10; ci_suo_yin_2 += 1) {
      yan_se_zu_3[`c-primary-light-${suo_yin_3 * 100}-alpha-${ci_suo_yin_2 * 100}`] = RGB_Alpha_Shade(0.1 * ci_suo_yin_2, bian_liang_pre_yan_se_2)
    }
  }
  bian_liang_pre_yan_se_2 = RGB_Linear_Shade(shi_fou_shen_se_2 ? -0.35 : 1, bian_liang_pre_yan_se_2)
  yan_se_zu_3[`c-primary-light-${1000}`] = bian_liang_pre_yan_se_2
  for (let ci_suo_yin = 1; ci_suo_yin < 10; ci_suo_yin += 1) {
    yan_se_zu_3[`c-primary-light-${1000}-alpha-${ci_suo_yin * 100}`] = RGB_Alpha_Shade(0.1 * ci_suo_yin, bian_liang_pre_yan_se_2)
  }

  yan_se_zu_3['c-theme'] = shi_fou_shen_se_2 ? yan_se_zu_3['c-primary-light-900'] : bian_liang_rgba_yan_se_3

  return { ...yan_se_zu_3, ...chuang_jian_zi_ti_yan_se_zu(zi_ti_bian_liang_rgba_yan_se, shi_fou_shen_se_2) }
}

const chuang_jian_zi_ti_yan_se_zu = (bian_liang_rgba_yan_se_2, shi_fou_shen_se) => {
  // rgb(238, 238, 238)
  // let prec = 'rgb(255, 255, 255)'
  if (bian_liang_rgba_yan_se_2 == null) bian_liang_rgba_yan_se_2 = shi_fou_shen_se ? 'rgb(229, 229, 229)' : 'rgb(33, 33, 33)'
  if (shi_fou_shen_se) return chuang_jian_zi_ti_shen_se_yan_se_zu(bian_liang_rgba_yan_se_2)

  let yan_se_zu_2 = {
    'c-1000': bian_liang_rgba_yan_se_2,
  }
  let bu_zhou_2 = shi_fou_shen_se ? -0.05 : 0.05
  for (let suo_yin_2 = 1; suo_yin_2 < 21; suo_yin_2 += 1) {
    yan_se_zu_2[`c-${String(1000 - 50 * suo_yin_2).padStart(3, '0')}`] = RGB_Linear_Shade(bu_zhou_2 * suo_yin_2, bian_liang_rgba_yan_se_2)
  }
  // console.log(colors)
  return yan_se_zu_2
}

const chuang_jian_zi_ti_shen_se_yan_se_zu = (bian_liang_rgba_yan_se) => {
  // rgb(238, 238, 238)
  // let prec = 'rgb(255, 255, 255)'

  let yan_se_zu = {
    'c-1000': bian_liang_rgba_yan_se,
  }
  const bu_zhou = -0.05
  let bian_liang_pre_yan_se = bian_liang_rgba_yan_se
  for (let suo_yin = 1; suo_yin < 21; suo_yin += 1) {
    bian_liang_pre_yan_se = RGB_Linear_Shade(bu_zhou, bian_liang_pre_yan_se)
    yan_se_zu[`c-${String(1000 - 50 * suo_yin).padStart(3, '0')}`] = bian_liang_pre_yan_se
  }

  // console.log(colors)
  return yan_se_zu
}

// console.log(createFontColors('rgb(33, 33, 33)', false))
// console.log(createFontColors('rgb(255, 255, 255)', true))

// console.log(createFontDarkColors('rgb(255, 255, 255)'))


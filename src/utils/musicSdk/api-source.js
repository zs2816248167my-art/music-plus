import apiSourceInfo from './api-source-info'

// import temp_api_kw from './kw/api-temp'
// import test_api_kg from './kg/api-test'
// import test_api_kw from './kw/api-test'
// import test_api_tx from './tx/api-test'
// import test_api_wy from './wy/api-test'
// import test_api_mg from './mg/api-test'

// import direct_api_kg from './kg/api-direct'
// import direct_api_kw from './kw/api-direct'
// import direct_api_tx from './tx/api-direct'
// import direct_api_wy from './wy/api-direct'
// import direct_api_mg from './mg/api-direct'

import settingState from '@/store/setting/state'


const jie_kou_lie_biao = {
  // temp_api_kw,
  // // test_api_bd: require('./bd/api-test'),
  // test_api_kg,
  // test_api_kw,
  // test_api_tx,
  // test_api_wy,
  // test_api_mg,
  // direct_api_kg,
  // direct_api_kw,
  // direct_api_tx,
  // direct_api_wy,
  // direct_api_mg,
  // test_api_tx: require('./tx/api-test'),
  // test_api_wy: require('./wy/api-test'),
  // test_api_xm: require('./xm/api-test'),
}
const bian_liang_support_yin_zhi = {}

for (const jie_kou_2 of apiSourceInfo) {
  bian_liang_support_yin_zhi[jie_kou_2.id] = jie_kou_2.supportQualitys
  // for (const source of Object.keys(api.supportQualitys)) {
  //   const path = `./${source}/api-${api.id}`
  //   console.log(path)
  //   apiList[`${api.id}_api_${source}`] = path
  // }
}

const huo_qu_jie_kou = lai_yuan_2 => jie_kou_lie_biao[`${settingState.setting['common.apiSource']}_api_${lai_yuan_2}`]

const jie_kou_zu = lai_yuan => {
  if (/^user_api/.test(settingState.setting['common.apiSource'])) return global.lx.apis[lai_yuan]
  const jie_kou = huo_qu_jie_kou(lai_yuan)
  if (jie_kou) return jie_kou
  throw new Error('Api is not found')
}

export { jie_kou_zu as apis, bian_liang_support_yin_zhi as supportQuality }
